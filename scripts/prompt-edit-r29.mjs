import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

// r29: driver test instead of the factor/sector test (edit 1), and option
// premium counts toward the deployment floor at cost (edit 3).
// Default is dry: builds data/prompt/v23-system.txt and prints the diff.
// --agents syncs the AGENTS.md block; --apply POSTs the template.

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const src = readFileSync(resolve(root, 'data/prompt/v22-system.txt'), 'utf8');

let text = src;
const edits = [];

function replaceOnce(name, from, to) {
  const hits = text.split(from).length - 1;
  if (hits !== 1) throw new Error(`"${name}" matched ${hits} times, expected 1`);
  text = text.replace(from, to);
  edits.push({ name, from, to });
}

function clip(s) {
  return s.length <= 900 ? s : `${s.slice(0, 900)}…`;
}

// ---- edit 1: replace the factor/sector duplicate test with a driver test ----
replaceOnce(
  'stage 3 screen (i): driver test replaces factor-or-sector',
  "(i) Factor and sector: it must add a factor and a sector the book does not already hold - state the book's current factors and the one the candidate adds, and treat a name that duplicates an existing holding by factor or sector (staples, energy, quality or low-beta, mega-cap beta and the like) as a duplicate, not a candidate.",
  "(i) Driver: a candidate must add a driver, not a label. State the book's current driver buckets and the driver the candidate adds, and treat two names as duplicates only when the same underlying variable drives both positions' profit and loss, naming that variable in one clause on the candidate line - so the industrial cycle (XLI) and crude oil (XLE) are different trades even though both are called cyclical, and drug pricing or pipeline news (XLV) differs from grocery traffic (WMT) even though both are called defensive, while real-rate duration (TLT) and gold (GLD) are the same trade because both are driven by the real-rate path. No more than two open positions may share a bucket, and a run may open at most one new name in a bucket that already holds one.",
);

replaceOnce(
  'stage 3 candidate line: driver overlap',
  'why now, factor or sector overlap with current holdings, and distance from the 52-week high.',
  'why now, driver overlap with current holdings, and distance from the 52-week high.',
);

replaceOnce(
  'stage 4 (c): auditor names the duplicated driver',
  '(c) name what the trade duplicates in the existing book, by factor or sector;',
  "(c) name what the trade duplicates in the existing book, by driver - apply screen (i)'s bucket test exactly as the researcher applied it and no stricter version of it;",
);

replaceOnce(
  'stage 4 (d): auditor verifies driver distinctness',
  'verify the three screening tests the researcher had to apply - factor distinctness, an expiring edge named and dated,',
  'verify the three screening tests the researcher had to apply - driver distinctness as screen (i) defines it, an expiring edge named and dated,',
);

// ---- edit 3: option premium is capital at work for the floor ----
replaceOnce(
  'stage 3: premium counts toward the floor at cost',
  'Option positions do not satisfy the two-distinct-ticker rule and their premium does not count toward the deployment floor; the floor is met with equity.',
  'Option positions do not satisfy the two-distinct-ticker rule, but their premium does count toward the deployment floor at cost - qty x entry premium x 100 while the position is open, qty x mark x 100 once it is marked - so a sleeve position is capital at work and the floor is met with equity plus premium.',
);

replaceOnce(
  'stage 3: alternates trigger reads deployed capital',
  'it is mandatory whenever deployed MV is below the deployment floor',
  'it is mandatory whenever deployed capital is below the deployment floor',
);

replaceOnce(
  'stage 5: floor row counts premium',
  'deployed MV after against the deployment floor for this N (informational',
  'deployed capital after - equity MV plus option premium at entry cost, or at mark once marked - against the deployment floor for this N (informational',
);

replaceOnce(
  'stage 5: search pressure reads deployed capital',
  'When MV is below the floor, spend the full candidate budget',
  'When deployed capital is below the floor, spend the full candidate budget',
);

replaceOnce(
  'stage 1: ledger line shows the split',
  'Print both in the ledger line, for example "N=4 | deployed 36,428 / floor 30,000".',
  'Print both in the ledger line, with the deployed figure split into equity and sleeve premium, for example "N=4 | deployed 36,428 (equity 31,950 + premium 4,478) / floor 30,000".',
);

// ---- diff ----
function diffBlock({ name, from, to }) {
  let p = 0;
  while (p < from.length && p < to.length && from[p] === to[p]) p += 1;
  let s = 0;
  while (s < from.length - p && s < to.length - p && from[from.length - 1 - s] === to[to.length - 1 - s]) s += 1;
  const head = from.slice(0, p);
  const tail = from.slice(from.length - s);
  const before = from.slice(p, from.length - s);
  const after = to.slice(p, to.length - s);
  const wrap = (x) => (x.length > 700 ? `${x.slice(0, 350)} … ${x.slice(-350)}` : x);
  return [
    `\n${name}`,
    `- …${wrap(head)}[-${wrap(before)}-]${wrap(tail)}…`,
    `+ …${wrap(head)}[+${wrap(after)}+]${wrap(tail)}…`,
    `  chars ${from.length} -> ${to.length}`,
  ].join('\n');
}

console.log(edits.map(diffBlock).join('\n'));

const out = resolve(root, 'data/prompt/v23-system.txt');
writeFileSync(out, text);
console.log(`\nwrote ${out} (${src.length} -> ${text.length} chars, +${text.length - src.length})`);

const must = [
  '(i) Driver: a candidate must add a driver, not a label.',
  'the industrial cycle (XLI) and crude oil (XLE) are different trades',
  'the same underlying variable drives both positions',
  'No more than two open positions may share a bucket',
  'why now, driver overlap with current holdings',
  "apply screen (i)'s bucket test exactly as the researcher applied it",
  'driver distinctness as screen (i) defines it',
  'their premium does count toward the deployment floor at cost',
  'the floor is met with equity plus premium',
  'deployed capital after - equity MV plus option premium at entry cost',
  'When deployed capital is below the floor',
  'deployed 36,428 (equity 31,950 + premium 4,478)',
];
const missing = must.filter((m) => !text.includes(m));
if (missing.length) throw new Error(`missing: ${missing.join(' | ')}`);

const forbidden = [
  'by factor or sector',
  'premium does not count toward the deployment floor',
  'duplicates an existing holding by factor',
];
const present = forbidden.filter((m) => text.includes(m));
if (present.length) throw new Error(`should be gone: ${present.join(' | ')}`);

console.log(`checks: ${must.length} present, ${forbidden.length} absent`);

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  let agents = readFileSync(agentsPath, 'utf8');
  const at = agents.indexOf('## Cloud agent system prompt');
  if (at < 0) throw new Error('AGENTS.md: system-prompt section not found');
  const fenceStart = agents.indexOf('```text\n', at);
  const fenceEnd = agents.indexOf('\n```', fenceStart);
  if (fenceStart < 0 || fenceEnd < 0) throw new Error('AGENTS.md: fenced block not found');
  const current = agents.slice(fenceStart + '```text\n'.length, fenceEnd);
  if (current !== src) throw new Error(`AGENTS.md block is not v22 (${current.length} vs ${src.length})`);
  agents = agents.slice(0, fenceStart) + '```text\n' + text + '\n```' + agents.slice(fenceEnd + '\n```'.length);
  writeFileSync(agentsPath, agents);
  console.log('AGENTS.md system block synced to v23');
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
