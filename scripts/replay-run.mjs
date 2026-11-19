import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const pat = (process.env.QODER_PAT || '').trim();
const base = (process.env.QODER_FORWARD_BASE || 'https://api.qoder.com/api/v1/forward').replace(/\/+$/, '');
if (!pat) throw new Error('QODER_PAT is not set in .env');

const args = process.argv.slice(2);
const param = (name, fallback) => args.find((arg) => arg.startsWith(`--${name}=`))?.split('=').slice(1).join('=') ?? fallback;

const source = param('source', '');
if (!source) throw new Error('usage: node scripts/replay-run.mjs --source=<session id> [--tag=rerun-v12]');

async function call(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* raw body is reported below */ }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${method} ${path}: ${json ? JSON.stringify(json).slice(0, 400) : text.slice(0, 400)}`);
  return json;
}

const readEvents = async (id) => {
  const events = [];
  let after = null;
  for (let page = 0; page < 20; page += 1) {
    const body = await call('GET', `/sessions/${id}/events?limit=100${after ? `&after_id=${after}` : ''}`);
    events.push(...(body?.data ?? []));
    if (!body?.has_more || !body.last_id) break;
    after = body.last_id;
  }
  return events;
};

const textOf = (event) => (Array.isArray(event?.content) ? event.content.map((part) => part?.text ?? '').join('\n') : '');

const sourceEvents = await readEvents(source);
const instructions = sourceEvents.filter((e) => e?.type === 'user.message').map(textOf).filter((t) => t.trim());
if (!instructions.length) throw new Error(`no user.message found in ${source}`);
const instruction = instructions.at(-1);
console.log(JSON.stringify({ source, instruction_chars: instruction.length }));

const date = new Date().toISOString().slice(0, 10);
const created = await call('POST', '/sessions', {
  template_id: 'tmpl_fb5363b4153e15ff356ee5f7',
  identity_id: 'idn_85280ef091e4877c68c842af',
  title: `eval rerun ${date} ${new Date().toISOString().slice(11, 16)}Z`,
  idempotency_key: `rerun-${date}-${Date.now()}`,
  metadata: { eval: param('tag', 'rerun-v12'), source_session: source },
  vault_ids: ['vault_00vo6s0soahog9hx3l2u'],
});
const session = created?.item ?? created?.data ?? created;
const id = session?.id;
if (!id) throw new Error(`create returned no session id: ${JSON.stringify(created).slice(0, 400)}`);
console.log(JSON.stringify({ created: id, title: session.title, status: session.status }));

await call('POST', `/sessions/${id}/events`, {
  events: [{ type: 'user.message', content: [{ type: 'text', text: instruction }] }],
});

const started = Date.now();
let status = '';
let messages = 0;
for (let i = 0; i < 60; i += 1) {
  await new Promise((r) => setTimeout(r, 15000));
  const got = await call('GET', `/sessions/${id}`);
  const item = got?.data ?? got?.item ?? got;
  status = String(item?.status ?? '');
  const events = await readEvents(id);
  const agentTexts = events.filter((e) => e?.type === 'agent.message').map(textOf).filter((t) => t.trim());
  if (agentTexts.length !== messages) {
    messages = agentTexts.length;
    console.log(`${new Date().toISOString().slice(11, 19)} status=${status} message ${messages}: ${agentTexts.at(-1).replace(/\s+/g, ' ').slice(0, 200)}`);
  }
  if (['idle', 'completed', 'failed', 'error'].includes(status) && messages > 0) break;
}

console.log(JSON.stringify({ session: id, status, elapsed_s: Math.round((Date.now() - started) / 1000) }));
const events = await readEvents(id);
const agentTexts = events.filter((e) => e?.type === 'agent.message').map(textOf).filter((t) => t.trim());
console.log('---FINAL REPORT---');
console.log(agentTexts.at(-1) ?? 'no agent message');
console.log('---END---');
