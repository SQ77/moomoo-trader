import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

// r30: two sleeve-funnel repairs, neither of which moves a risk cap.
//   1. the 5%-of-NAV evaluation trigger stops the agent looking between 5% and the 10% cap
//   2. a contract leg is judged by its own premium ladder, not by underlying ADR multiples
// Edit 3 (three names at USD 3,300 instead of two at USD 5,000) was drafted and dropped:
// the 10% NAV total already permits three names, so it only reserved budget by shrinking
// the first ticket - a cost paid on every sleeve trade whether or not a second name appears.
// Default is dry: builds data/prompt/v24-system.txt and prints the edits.
// --agents syncs the AGENTS.md block; --apply POSTs the template.

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const src = readFileSync(resolve(root, 'data/prompt/v23-system.txt'), 'utf8');

let text = src;
const edits = [];

function replaceOnce(name, from, to) {
  const hits = text.split(from).length - 1;
  if (hits !== 1) throw new Error(`"${name}" matched ${hits} times, expected 1`);
  text = text.replace(from, to);
  edits.push({ name, from, to });
}

function wrap(s, width = 96) {
  const out = [];
  let line = '';
  for (const w of s.split(' ')) {
    if (line.length + w.length + 1 > width) {
      out.push(line);
      line = w;
    } else {
      line = line ? `${line} ${w}` : w;
    }
  }
  if (line) out.push(line);
  return out;
}

function block({ name, from, to }, i) {
  return [
    `\n[${i + 1}] ${name}`,
    ...wrap(from).map((l) => `  - ${l}`),
    ...wrap(to).map((l) => `  + ${l}`),
    `    ${from.length} -> ${to.length} chars`,
  ].join('\n');
}

// ---- edit 1: the evaluation trigger is the 10% cap, not the 5% mark ----
replaceOnce(
  'stage 3 sprint: sleeve evaluation stops at 5%, not at the 10% cap',
  'evaluate one option candidate on every run until open premium reaches 5% of NAV',
  'evaluate one option candidate on every run while open premium, at cost or at mark, remains under the 10% of NAV cap in the sleeve terms below - premium already past the halfway mark is a reason to size smaller, never a reason to stop looking',
);

// ---- edit 2: a contract leg's geometry is its premium ladder, not ADR ----
replaceOnce(
  'stage 3 screen (iii): contract legs use the premium ladder',
  'State reward:risk as a number on every candidate line.',
  'State reward:risk as a number on every candidate line. For a contract leg the ADR band above does not apply: its geometry is the premium ladder itself - a stop at half the entry premium and a target at double it, the same ladder stage 6 enforces - so its reward:risk is 2.0:1 by construction and the sleeve terms\' theta and break-even tests replace the ADR multiples.',
);

replaceOnce(
  'stage 4 (d): the auditor applies the same ladder to a contract leg',
  'a stated reward:risk of at least 1.5:1 built from a stop of 1.0 to 1.5 x and a target of at least 2.0 x the 10-day average daily range - and KILL if any of them fails;',
  'a stated reward:risk of at least 1.5:1 built from a stop of 1.0 to 1.5 x and a target of at least 2.0 x the 10-day average daily range, or for a contract leg from the premium ladder of half the entry premium to double it - and KILL if any of them fails;',
);

console.log(edits.map(block).join('\n'));

const out = resolve(root, 'data/prompt/v24-system.txt');
writeFileSync(out, text);
console.log(
  `\nwrote ${out} (${src.length} -> ${text.length} chars, +${text.length - src.length})`,
);

const must = [
  'while open premium, at cost or at mark, remains under the 10% of NAV cap',
  'never a reason to stop looking',
  'For a contract leg the ADR band above does not apply',
  'its reward:risk is 2.0:1 by construction',
  'or for a contract leg from the premium ladder of half the entry premium to double it',
];
const missing = must.filter((m) => !text.includes(m));
if (missing.length) throw new Error(`missing: ${missing.join(' | ')}`);

const forbidden = ['until open premium reaches 5% of NAV'];
const present = forbidden.filter((m) => text.includes(m));
if (present.length) throw new Error(`should be gone: ${present.join(' | ')}`);

// caps that must not have moved
const untouched = [
  'USD 50,000 cash floor',
  'USD 50,000 deployment cap',
  'USD 10,000 per-order ceiling',
  'delta at entry between 0.30 and 0.55',
  'premium at the limit no more than USD 5,000 for the name',
  'total premium outstanding no more than 10% of NAV',
  'for every option leg: premium after (<= 10% of NAV and <= USD 5,000 for the name)',
  'open interest at least 1,000',
  'expiry on or after 2026-12-04',
  'delta-adjusted exposure after (<= 2.5 x NAV)',
  'A SHRINK verdict caps the order at USD 5,000 at the limit',
  'never a spread, a straddle or a ratio',
];
const broken = untouched.filter((m) => !text.includes(m));
if (broken.length) throw new Error(`cap text lost: ${broken.join(' | ')}`);

console.log(
  `checks: ${must.length} present, ${forbidden.length} absent, ${untouched.length} caps intact`,
);

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  let agents = readFileSync(agentsPath, 'utf8');
  const at = agents.indexOf('## Cloud agent system prompt');
  if (at < 0) throw new Error('AGENTS.md: system-prompt section not found');
  const fenceStart = agents.indexOf('```text\n', at);
  const fenceEnd = agents.indexOf('\n```', fenceStart);
  if (fenceStart < 0 || fenceEnd < 0) throw new Error('AGENTS.md: fenced block not found');
  const current = agents.slice(fenceStart + '```text\n'.length, fenceEnd);
  if (current !== src)
    throw new Error(`AGENTS.md block is not v23 (${current.length} vs ${src.length})`);
  agents =
    agents.slice(0, fenceStart) +
    '```text\n' +
    text +
    '\n```' +
    agents.slice(fenceEnd + '\n```'.length);
  writeFileSync(agentsPath, agents);
  console.log('AGENTS.md system block synced to v24');
}

if (process.argv.includes('--apply')) {
  const base = (process.env.QODER_FORWARD_BASE || 'https://api.qoder.com/api/v1/forward').replace(
    /\/+$/,
    '',
  );
  const pat = (process.env.QODER_PAT || '').trim();
  if (!pat) throw new Error('QODER_PAT is not set in .env');
  const res = await fetch(`${base}/templates/${templateId}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${pat}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ system: text }),
    signal: AbortSignal.timeout(60000),
  });
  const raw = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} POST /templates/${templateId}: ${raw.slice(0, 600)}`);
  let json = null;
  try {
    json = JSON.parse(raw);
  } catch {
    /* print raw below */
  }
  const t = json?.data ?? json?.item ?? json;
  console.log(
    JSON.stringify(
      {
        id: t?.id,
        updated_at: t?.updated_at,
        model: t?.model,
        systemLength: (t?.system || '').length,
      },
      null,
      2,
    ),
  );
}
