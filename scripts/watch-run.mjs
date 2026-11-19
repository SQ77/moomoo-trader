import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const { forwardGet, listForwardSessions, readSessionMessages, isEvalSession } = await import('../server/cloudsync.mjs');

const args = process.argv.slice(2);
const param = (name, fallback) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;

const minutes = Number(param('wait-minutes', '30'));
const intervalMs = Number(param('interval', '20')) * 1000;
const since = new Date(param('since', new Date().toISOString()));
const deadline = Date.now() + minutes * 60 * 1000;

const stamp = () => new Date().toISOString().slice(11, 19);
const say = (line) => console.log(`${stamp()} ${line}`);

const statusOf = async (id) => {
  const body = await forwardGet(`/sessions/${id}`);
  const item = body?.data ?? body?.item ?? body;
  return String(item?.status ?? '');
};

const TERMINAL = new Set(['idle', 'completed', 'failed', 'error']);

const only = param('session', '');
if (only) {
  const status = await statusOf(only);
  const list = await listForwardSessions(10);
  const meta = list.sessions.find((s) => s.id === only);
  const { messages } = await readSessionMessages(only);
  console.log(`session ${only} status=${status} credits=${meta?.credits ?? 'n/a'} title="${meta?.title ?? '?'}" messages=${messages.length}`);
  for (const [i, text] of messages.entries()) {
    console.log(`\n===== agent.message ${i + 1} =====\n${text}`);
  }
  if (param('instruction', '') === 'true') {
    const events = [];
    let after = null;
    for (let page = 0; page < 20; page += 1) {
      const body = await forwardGet(`/sessions/${only}/events?limit=100${after ? `&after_id=${after}` : ''}`);
      events.push(...(body?.data ?? []));
      if (!body?.has_more || !body.last_id) break;
      after = body.last_id;
    }
    const text = events
      .filter((e) => e?.type === 'user.message')
      .map((e) => (Array.isArray(e.content) ? e.content.map((p) => p?.text ?? '').join('\n') : ''))
      .filter(Boolean)
      .at(-1);
    console.log(`\n===== scheduled instruction =====\n${text ?? 'none'}`);
  }
  process.exit(0);
}

say(`watching for a session created after ${since.toISOString()} (window ${minutes}m, poll ${intervalMs / 1000}s)`);

let target = null;
let lastStatus = '';
let lastMessageCount = 0;
while (Date.now() < deadline) {
  if (!target) {
    const list = await listForwardSessions(10);
    if (list.error) {
      say(`list error: ${list.error}`);
    } else {
      const fresh = list.sessions
        .filter((s) => !isEvalSession({ title: s.title }))
        .find((s) => s.createdAt && new Date(s.createdAt) >= since);
      if (fresh) {
        target = fresh;
        say(`started ${fresh.id} "${fresh.title}" status=${fresh.status} created=${fresh.createdAt}`);
        lastStatus = fresh.status;
      } else {
        say(`waiting; newest is ${list.sessions[0]?.id ?? 'none'} (${list.sessions[0]?.createdAt ?? 'n/a'})`);
      }
    }
  } else {
    try {
      const status = await statusOf(target.id);
      if (status !== lastStatus) {
        say(`status ${status} (was ${lastStatus || 'unknown'})`);
        lastStatus = status;
      }
      const { messages, lastType } = await readSessionMessages(target.id);
      const grew = messages.length !== lastMessageCount;
      if (grew) {
        const latest = messages.at(-1) ?? '';
        say(`message ${messages.length}: ${latest.replace(/\s+/g, ' ').slice(0, 220)}`);
        lastMessageCount = messages.length;
      }
      if (TERMINAL.has(status) && (lastType.startsWith('session.') || !grew)) {
        const list = await listForwardSessions(10);
        const meta = list.sessions.find((s) => s.id === target.id);
        say(`finished ${target.id} status=${status} credits=${meta?.credits ?? 'n/a'}`);
        say('---FINAL REPORT---');
        console.log(messages.at(-1) ?? 'no agent message');
        say('---END---');
        process.exit(0);
      }
    } catch (err) {
      say(`poll error: ${String(err.message || err).slice(0, 160)}`);
    }
  }
  await new Promise((r) => setTimeout(r, intervalMs));
}

say(target ? `timed out; ${target.id} still ${lastStatus}` : 'timed out; no new session seen');
process.exit(1);
