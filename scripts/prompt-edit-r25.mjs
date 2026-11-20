import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const src = readFileSync(resolve(root, 'data/prompt/v18-system.txt'), 'utf8');

const edits = [
  {
    name: 'stage 3: theta test gets an explicit arithmetic',
    from: 'A contract whose theta cost over the holding period exceeds the plausible gain from the trigger move is dropped, not shrunk.',
    to: 'A contract whose theta cost over the holding period exceeds the plausible gain from the trigger move is dropped, not shrunk. Define both in dollars at the limit and print them on the candidate line: theta cost = the contract\'s theta per day in dollars (per contract) x the sessions from entry to the exit date x qty; plausible gain = |delta| x the underlying\'s 20-day average daily range x the same session count x 100 x qty, capped at the gain the target implies, (target premium - limit) x 100 x qty, because a contract cannot plausibly gain more than its own target.',
  },
  {
    name: 'stage 4: the red team uses the same theta arithmetic',
    from: 'or if the theta cost over the holding period is larger than the gain the catalyst would plausibly deliver. The 0.3% quote-spread row',
    to: 'or if the theta cost over the holding period is larger than the gain the catalyst would plausibly deliver, using the stage 3 arithmetic for both numbers rather than a fresh guess. The 0.3% quote-spread row',
  },
];

let text = src;
for (const edit of edits) {
  const hits = text.split(edit.from).length - 1;
  if (hits !== 1) throw new Error(`"${edit.name}" matched ${hits} times, expected 1`);
  text = text.replace(edit.from, edit.to);
  console.log(`applied: ${edit.name} (+${edit.to.length - edit.from.length} chars)`);
}

const out = resolve(root, 'data/prompt/v19-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  let agents = readFileSync(agentsPath, 'utf8');
  for (const edit of edits) {
    const hits = agents.split(edit.from).length - 1;
    if (hits !== 1) throw new Error(`AGENTS.md: "${edit.name}" matched ${hits} times, expected 1`);
    agents = agents.replace(edit.from, edit.to);
  }
  writeFileSync(agentsPath, agents);
  console.log('AGENTS.md system block synced to v19');
}

if (process.argv.includes('--apply')) {
  const base = (process.env.QODER_FORWARD_BASE || 'https://api.qoder.com/api/v1/forward').replace(/\/+$/, '');
  const pat = (process.env.QODER_PAT || '').trim();
  if (!pat) throw new Error('QODER_PAT is not set in .env');
  const res = await fetch(`${base}/templates/${templateId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ system: text }),
    signal: AbortSignal.timeout(60000),
  });
  const raw = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} POST /templates/${templateId}: ${raw.slice(0, 600)}`);
  let json = null;
  try { json = JSON.parse(raw); } catch { /* print raw below */ }
  const t = json?.data ?? json?.item ?? json;
  console.log(JSON.stringify({ id: t?.id, updated_at: t?.updated_at, model: t?.model, systemLength: (t?.system || '').length }, null, 2));
}
