import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const src = readFileSync(resolve(root, 'data/prompt/v20-system.txt'), 'utf8');

let text = src;

function replaceOnce(name, from, to) {
  const hits = text.split(from).length - 1;
  if (hits !== 1) throw new Error(`"${name}" matched ${hits} times, expected 1`);
  text = text.replace(from, to);
  console.log(`  ${name}: ${from.length} -> ${to.length}`);
}

// the ticker row allows a lone name up to 15% of NAV instead of demanding an atomic pair
replaceOnce(
  'gate: singleton exception on the ticker row',
  'distinct tickers after (>= 2 while any equity is open);',
  'distinct tickers after (>= 2 while any equity is open, or 1 when that name is the only equity position and was bought at no more than 15% of NAV - a singleton pending a second name);',
);

// a stop-out that leaves one name no longer forces the survivor out
replaceOnce(
  'stage 6: stop-out keeps the survivor instead of flattening',
  'if no alternate passes stages 4 and 5 and only one position would remain, sell it too and hold cash.',
  'if no alternate passes stages 4 and 5 and only one position would remain, keep it as the singleton described below - do not sell a sound name to satisfy the ticker count.',
);

// the holding rule itself, replacing the absolute version
replaceOnce(
  'stage 6: holding rule gains the singleton case',
  'Never end a run with open equity and fewer than 2 distinct tickers.',
  'Hold at least 2 distinct tickers whenever any equity is open, with one exception: a single equity position may stand alone while it is the only one open and was bought at no more than 15% of NAV. Log it as "singleton pending second name", make a second name the next run\'s first priority, and never sell a sound name solely to satisfy the count. A singleton that appreciates past 15% is not sold for that reason.',
);

// the hard-rules list states the rule and its exception, and points at the stages for the detail
replaceOnce(
  'hard rules: ticker bullet',
  '- Cash: at least USD 50,000 after every run',
  '- Tickers: at least 2 while any equity is open, except one singleton held alone that was bought at no more than 15% of NAV (stage 5 row, stage 6).\n- Cash: at least USD 50,000 after every run',
);

const out = resolve(root, 'data/prompt/v21-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);

const must = [
  'or 1 when that name is the only equity position and was bought at no more than 15% of NAV',
  'keep it as the singleton described below',
  'Hold at least 2 distinct tickers whenever any equity is open',
  'A singleton that appreciates past 15% is not sold for that reason.',
  '- Tickers: at least 2 while any equity is open',
  '>= 2 while any equity is open',
];
const missing = must.filter((m) => !text.includes(m));
if (missing.length) throw new Error(`missing: ${missing.join(' | ')}`);
const gone = ['Never end a run with open equity and fewer than 2 distinct tickers', 'sell it too and hold cash'];
const still = gone.filter((g) => text.includes(g));
if (still.length) throw new Error(`not replaced: ${still.join(' | ')}`);
console.log('checks: 6 present, 2 old strings gone');

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  let agents = readFileSync(agentsPath, 'utf8');
  const at = agents.indexOf('## Cloud agent system prompt');
  if (at < 0) throw new Error('AGENTS.md: system-prompt section not found');
  const fenceStart = agents.indexOf('```text\n', at);
  const fenceEnd = agents.indexOf('\n```', fenceStart);
  if (fenceStart < 0 || fenceEnd < 0) throw new Error('AGENTS.md: fenced block not found');
  const current = agents.slice(fenceStart + '```text\n'.length, fenceEnd);
  if (current !== src) throw new Error(`AGENTS.md block is not v20 (${current.length} vs ${src.length})`);
  agents = agents.slice(0, fenceStart) + '```text\n' + text + '\n```' + agents.slice(fenceEnd + '\n```'.length);
  writeFileSync(agentsPath, agents);
  console.log('AGENTS.md system block synced to v21');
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
