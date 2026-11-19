import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const { listForwardSessions, readSessionMessages, extractDecisions, isEvalSession, syncCloudDecisions } = await import('../server/cloudsync.mjs');

const args = process.argv.slice(2);
const param = (name, fallback) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;

const intervalMs = Number(param('interval', '30')) * 1000;
const sync = param('sync', 'true') !== 'false';
const since = new Date(param('since', new Date().toISOString()));
const TERMINAL = new Set(['idle', 'completed', 'failed', 'error']);
const HEARTBEAT_MS = 10 * 60 * 1000;

const stamp = () => new Date().toISOString().slice(11, 19);
const say = (line) => console.log(`${stamp()} ${line}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const seen = new Map();
let lastHeartbeat = Date.now();
let lastError = 0;

async function finish(session) {
  const { messages } = await readSessionMessages(session.id);
  const decisions = extractDecisions(messages.join('\n'));
  const byStatus = decisions.reduce((acc, d) => ({ ...acc, [d.status]: (acc[d.status] ?? 0) + 1 }), {});
  const summary = Object.entries(byStatus).map(([k, v]) => `${k}:${v}`).join(' ') || 'none';
  say(`run finished ${session.id} status=${session.status} credits=${session.credits ?? 'n/a'} decisions[${summary}]`);
  for (const d of decisions) {
    const leg = [d.side, d.qty, d.symbol].filter((v) => v !== undefined && v !== null && v !== '').join(' ');
    say(`  ${String(d.status).padEnd(9)} ${leg}${d.price ? ` @ ${d.price}` : ''} - ${String(d.reason ?? '').replace(/\s+/g, ' ').slice(0, 100)}`);
  }
  if (!decisions.length) say('  (no decision lines in the final message)');
  if (sync) {
    const r = await syncCloudDecisions({ sessions: 12 });
    say(`  sync: appended=${r.appended} dupes=${r.duplicates}${r.error ? ` error=${r.error}` : ''}`);
  }
}

say(`watching sessions created after ${since.toISOString()} (poll ${intervalMs / 1000}s, sync=${sync})`);

for (;;) {
  const list = await listForwardSessions(12);
  if (list.error) {
    if (Date.now() - lastError > 5 * 60 * 1000) {
      say(`list error: ${list.error}`);
      lastError = Date.now();
    }
  } else {
    for (const s of list.sessions) {
      if (!s.createdAt || new Date(s.createdAt) < since) continue;
      if (isEvalSession({ title: s.title })) continue;
      const prev = seen.get(s.id);
      if (!prev) {
        const entry = { status: s.status, done: false };
        seen.set(s.id, entry);
        say(`run appeared ${s.id} "${s.title}" status=${s.status} created=${s.createdAt}`);
        if (TERMINAL.has(s.status)) {
          entry.done = true;
          await finish(s);
        }
      } else if (s.status !== prev.status) {
        prev.status = s.status;
        say(`run ${s.id} status ${s.status}`);
        if (TERMINAL.has(s.status) && !prev.done) {
          prev.done = true;
          await finish(s);
        }
      }
    }
  }
  if (Date.now() - lastHeartbeat >= HEARTBEAT_MS) {
    const newest = list.sessions?.[0];
    say(`heartbeat: ${seen.size} run(s) seen; newest ${newest?.id ?? 'none'} status=${newest?.status ?? 'n/a'}`);
    lastHeartbeat = Date.now();
  }
  await sleep(intervalMs);
}
