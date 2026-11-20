import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const src = readFileSync(resolve(root, 'data/prompt/v21-system.txt'), 'utf8');

let text = src;

function replaceOnce(name, from, to) {
  const hits = text.split(from).length - 1;
  if (hits !== 1) throw new Error(`"${name}" matched ${hits} times, expected 1`);
  text = text.replace(from, to);
  console.log(`  ${name}: ${from.length} -> ${to.length}`);
}

// simulated fees, the only place the arithmetic lives
replaceOnce(
  'stage 6: per-fill fee arithmetic',
  'Sells are exempt: a stop-out, a floor-restoring trim or a thesis-break exit may exceed USD 10,000.',
  'Sells are exempt: a stop-out, a floor-restoring trim or a thesis-break exit may exceed USD 10,000. Every fill is charged a simulated fee that comes out of cash: an equity order costs USD 0.99 of platform fee plus, on a sell, USD 0.000166 per share, so a USD 4,900 name pays about USD 1.99 over a buy-and-sell round trip, about 4 bp of its value - noise against the 0.3% spread row and never a reason to change a decision. An option order costs max(USD 1.99, USD 0.65 x contracts) of commission plus USD 0.31779 per contract of platform, activity and regulatory fees, which is USD 3.87 each way on four contracts and USD 5.81 on six, about 0.18% to 0.32% of a USD 4,000-5,000 sleeve ticket over a round trip; the per-order commission minimum bites at small size, where a one-contract ticket pays USD 4.62 over a round trip, 4.6% of a USD 100 premium. Equity fees are noise, option fees are not: every option decision uses them at stage 3, and every executed order states its fee in the decision-log reason.',
);

// the sleeve test nets fees against theta
replaceOnce(
  'stage 3: fees enter the theta test',
  'because a contract cannot plausibly gain more than its own target.',
  'because a contract cannot plausibly gain more than its own target. Deduct the round-trip fee stated in stage 6 from that plausible gain before comparing it with the theta cost, and print the fee on the candidate line.',
);

// the platform exercises ITM contracts for us, so close-by is a hard rule
replaceOnce(
  'stage 6: auto-exercise makes the three-session rule hard',
  'Options never go to assignment or exercise: no exercise instruction is ever sent, no contract is held through a binary event on the underlying, and a contract still open at expiry minus three sessions is closed in the market.',
  'Options never go to assignment or exercise: no exercise instruction is ever sent, no contract is held through a binary event on the underlying, and a contract still open at expiry minus three sessions is closed in the market. That three-session rule is a hard constraint, not a preference: the broker auto-exercises every in-the-money contract left open at its expiry close, buys or sells the underlying to settle it, and forcibly liquidates other positions when cash is short - so a contract held to expiry can create an equity position and a cash-floor breach without any order being placed. Only out-of-the-money contracts expire worthless.',
);

const out = resolve(root, 'data/prompt/v22-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);

const must = [
  'USD 0.99 of platform fee plus, on a sell, USD 0.000166 per share',
  'max(USD 1.99, USD 0.65 x contracts) of commission plus USD 0.31779 per contract',
  'Deduct the round-trip fee stated in stage 6 from that plausible gain',
  'the broker auto-exercises every in-the-money contract left open at its expiry close',
  'Only out-of-the-money contracts expire worthless.',
];
const missing = must.filter((m) => !text.includes(m));
if (missing.length) throw new Error(`missing: ${missing.join(' | ')}`);
console.log('checks: 5 present');

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  let agents = readFileSync(agentsPath, 'utf8');
  const at = agents.indexOf('## Cloud agent system prompt');
  if (at < 0) throw new Error('AGENTS.md: system-prompt section not found');
  const fenceStart = agents.indexOf('```text\n', at);
  const fenceEnd = agents.indexOf('\n```', fenceStart);
  if (fenceStart < 0 || fenceEnd < 0) throw new Error('AGENTS.md: fenced block not found');
  const current = agents.slice(fenceStart + '```text\n'.length, fenceEnd);
  if (current !== src) throw new Error(`AGENTS.md block is not v21 (${current.length} vs ${src.length})`);
  agents = agents.slice(0, fenceStart) + '```text\n' + text + '\n```' + agents.slice(fenceEnd + '\n```'.length);
  writeFileSync(agentsPath, agents);
  console.log('AGENTS.md system block synced to v22');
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
