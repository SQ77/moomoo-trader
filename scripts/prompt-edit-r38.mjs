import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { loadEnv } from '../server/env.mjs';

// r38: endgame envelope loosen + a new-buy cutoff, on explicit user instruction
// ("I meant loosen it", then "yes write it").
//   Cash floor  USD 50,000 -> 35,000   (stage 1 cash_room, DE-RISK trigger, gate row, hard rule)
//   MV cap      USD 50,000 -> 65,000   (stage 1 mv_room,    DE-RISK trigger, gate row, hard rule)
//   New BUY CUTOFF clause in stage 2: 2026-11-25 is the last session that may open a position
//   (the user chose to keep Wednesday open for buying, with a <= 2-session runway requirement).
// Effect on the live book read 2026-11-24T04:30Z (cash 57,363.97 / MV 43,660.69 / NAV 101,024.66):
//   mv_room 50k-43,660.69 = 6,339.31  ->  65k-43,660.69 = 21,339.31
//   cash_room 57,363.97-50k = 7,363.97 ->  57,363.97-35k = 22,363.97
//   binding new-buy room 6,339.31 -> 21,339.31 (+$15,000), book beta ~0.39 -> ~0.62 NAV
//   downside: a -5% index day costs ~-3.1% of NAV instead of ~-1.9%.
// Deliberately untouched: the USD 10,000 per-order/per-name ceiling, the USD 5,000 SHRINK cap, the
// 40% name cap, the USD 5,000-per-name and 10%-of-NAV premium caps, the 2.5 x NAV delta cap, the
// delta band, OI >= 1,000, expiry >= 2026-12-04, the 0.3% equity spread row, the index-ETF width
// test, two-per-bucket, limit-only, the short-premium ban and the N = 1 exit-only rule.
//
// Default is dry: byte-checks the live template against v27, builds data/prompt/v28-system.txt,
// prints the edits and runs the guards.
//   --apply   POSTs only { system } to the template
//   --verify  re-reads the template and byte-compares against the built file
//   --agents  syncs the AGENTS.md fenced block (must be run after --apply succeeds)

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const srcPath = resolve(root, 'data/prompt/v27-system.txt');
const outPath = resolve(root, 'data/prompt/v28-system.txt');
const src = readFileSync(srcPath, 'utf8');

const base = (process.env.QODER_FORWARD_BASE || 'https://api.qoder.com/api/v1/forward').replace(/\/+$/, '');
const pat = (process.env.QODER_PAT || '').trim();

async function call(method, path, body) {
  if (!pat) throw new Error('QODER_PAT is not set in .env');
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
  });
  const raw = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${method} ${path}: ${raw.slice(0, 600)}`);
  const json = JSON.parse(raw);
  return json.data ?? json.item ?? json;
}

// ---- pre-flight: the base must be the live text, not a stale local copy (r17 lesson) ----
if (!process.argv.includes('--verify')) {
  const live = await call('GET', `/templates/${templateId}`);
  const built = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null;
  const same = (live.system || '') === src;
  const idempotent = built !== null && (live.system || '') === built;
  console.log(
    `pre-flight: live template system ${same ? 'MATCHES v27' : idempotent ? 'MATCHES the previously built v28 (re-apply)' : 'DIFFERS FROM v27'} ` +
      `(${(live.system || '').length} chars), updated_at ${live.updated_at}, model ${live.model?.id}`,
  );
  if (!same && !idempotent) {
    throw new Error(
      `live template system differs from ${srcPath.split('/').pop()} and from the built v28 ` +
        `(${(live.system || '').length} vs ${src.length}/${built?.length ?? 0} chars) - re-read before editing`,
    );
  }
}

if (process.argv.includes('--verify')) {
  const t = await call('GET', `/templates/${templateId}`);
  const built = readFileSync(outPath, 'utf8');
  const same = (t.system || '') === built;
  console.log(
    JSON.stringify(
      {
        systemMatchesFile: same,
        liveLength: (t.system || '').length,
        fileLength: built.length,
        liveSha: createHash('sha256').update(t.system || '').digest('hex'),
        updated_at: t.updated_at,
        model: t.model,
        skills: t.skills?.length,
        multiagent: t.multiagent ? Object.keys(t.multiagent) : null,
        tools: t.tools,
        vaults: t.vaults,
        environment_id: t.environment_id,
        managed_tool_config: t.managed_tool_config,
        mcp_servers: t.mcp_servers,
      },
      null,
      2,
    ),
  );
  if (!same) process.exitCode = 1;
} else {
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

  // ---- edit 1: stage 1 ledger arithmetic ----
  replaceOnce(
    'stage 1: cash_room / mv_room arithmetic moves to the 35k/65k envelope',
    'cash_room = cash - 50,000; mv_room = 50,000 - MV',
    'cash_room = cash - 35,000; mv_room = 65,000 - MV',
  );

  // ---- edit 2: stage 1 DE-RISK trigger ----
  replaceOnce(
    'stage 1: DE-RISK trigger',
    'If cash < 50,000 or MV > 50,000, flag DE-RISK: no research or buys.',
    'If cash < 35,000 or MV > 65,000, flag DE-RISK: no research or buys.',
  );

  // ---- edit 3 + 4: stage 5 gate rows ----
  replaceOnce(
    'stage 5: cash gate row',
    '| Cash | >= USD 50,000, including working orders |',
    '| Cash | >= USD 35,000, including working orders |',
  );

  replaceOnce(
    'stage 5: deployed MV gate row',
    '| Deployed MV (equity + option marks) | <= USD 50,000 |',
    '| Deployed MV (equity + option marks) | <= USD 65,000 |',
  );

  // ---- edit 5: hard rules ----
  replaceOnce(
    'hard rules: envelope bullet',
    '- Cash >= USD 50,000 and deployed MV <= USD 50,000, including working commitments;',
    '- Cash >= USD 35,000 and deployed MV <= USD 65,000, including working commitments;',
  );

  // ---- edit 6: the new-buy cutoff, stated once in the stage that gates research ----
  replaceOnce(
    'stage 2: BUY CUTOFF - 2026-11-25 is the last session allowed to open a position',
    'Competition window ends 2026-11-28; 2026-11-26 is closed and 2026-11-27 closes at 13:00 ET.',
    'Competition window ends 2026-11-28; 2026-11-26 is closed and 2026-11-27 closes at 13:00 ET. ' +
      'BUY CUTOFF: 2026-11-25 is the last session that may open a position, so on any later fire propose no ' +
      'entry candidate and place no buy or target extension. A 2026-11-25 entry therefore has to carry ' +
      'sessions-to-target <= 2, reach it by the 2026-11-27 close, and be managed on an exit-only final ' +
      'session - state that runway on the candidate line. Later fires audit and book review only, plus every ' +
      'reduce-only exit stage 6 permits (stop-outs, target exits, thesis-break closes, floor restoration); ' +
      'research, alternates and sleeve search stop at this gate.',
  );

  console.log(edits.map(block).join('\n'));

  writeFileSync(outPath, text);
  console.log(
    `\nwrote ${outPath} (${src.length} -> ${text.length} chars, +${text.length - src.length})` +
      ` sha256 ${createHash('sha256').update(text).digest('hex')}`,
  );

  const must = [
    'cash_room = cash - 35,000; mv_room = 65,000 - MV',
    'If cash < 35,000 or MV > 65,000, flag DE-RISK',
    '| Cash | >= USD 35,000, including working orders |',
    '| Deployed MV (equity + option marks) | <= USD 65,000 |',
    '- Cash >= USD 35,000 and deployed MV <= USD 65,000, including working commitments;',
    'BUY CUTOFF: 2026-11-25 is the last session that may open a position',
    'propose no entry candidate and place no buy or target extension',
    'sessions-to-target <= 2, reach it by the 2026-11-27 close',
    'research, alternates and sleeve search stop at this gate',
  ];
  const missing = must.filter((m) => !text.includes(m));
  if (missing.length) throw new Error(`missing: ${missing.join(' | ')}`);

  const forbidden = [
    'cash_room = cash - 50,000; mv_room = 50,000 - MV',
    'If cash < 50,000 or MV > 50,000, flag DE-RISK',
    '| Cash | >= USD 50,000, including working orders |',
    '| Deployed MV (equity + option marks) | <= USD 50,000 |',
    '- Cash >= USD 50,000 and deployed MV <= USD 50,000, including working commitments;',
  ];
  const present = forbidden.filter((m) => text.includes(m));
  if (present.length) throw new Error(`should be gone: ${present.join(' | ')}`);

  const untouched = [
    'Largest name / NAV | <= 40%',
    'Equity tickers | >= 2 while equity is open; singleton exception below',
    'Open positions | <= 100',
    'Executed orders today | <= 200',
    'Universe | US-listed stocks/ETFs; price >= USD 1.00, market cap >= USD 500 million',
    'New buys | <= USD 10,000 per order AND per name across the run',
    'Option premium after | <= USD 5,000 per name AND <= 10% of NAV total',
    'Option delta-adjusted exposure after | <= 2.5 x NAV',
    'Option open interest | >= 1,000',
    'Option entry | 0.30 <= |delta| <= 0.55; expiry >= 2026-12-04',
    'Equity quote spread / mid | <= 0.3%; never applied to an option contract',
    'or <= max(USD 0.10, 8% of mid) for an index ETF with its limit inside the current bid/ask',
    'Deployment floor: N >= 3 -> USD 30,000; N = 2 -> USD 35,000; N = 1 -> USD 35,000, exit-only',
    'Maximum two open positions per bucket',
    'A long single-leg contract does not consume an equity bucket slot',
    'In sprint mode PASS is the default verdict for a candidate clearing screens (i)-(iii)',
    'A PASS takes the full USD 10,000 per-order ceiling',
    'caps buys at USD 5,000 at the limit',
    'A SHRINK buy is tested at no more than USD 5,000, with every other control intact',
    'Equity qty = floor(budget / limit); budget <= USD 10,000 per order and per name across the run, <= USD 5,000 for SHRINK',
    'no short premium, spreads, straddles or ratios',
    'Limit orders only',
    'N = 1 (2026-11-27 half session): no buys or new positions',
    'An unmeasurable option spread is a KILL',
    'If theta cost > net plausible gain, drop, never SHRINK',
    'one equity may stand alone if bought at <= 15% of NAV',
    'policy_sha256="4f6e66be96b23545035144d47068de778105d865781053034f64e151c2f2f3de"',
    'Use and trade only this account: never 3971735',
    'Never borrow on margin',
  ];
  const broken = untouched.filter((m) => !text.includes(m));
  if (broken.length) throw new Error(`cap/precedent text lost: ${broken.join(' | ')}`);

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
    if (current !== src) throw new Error(`AGENTS.md block is not v27 (${current.length} vs ${src.length})`);
    agents =
      agents.slice(0, fenceStart) + '```text\n' + text + '\n```' + agents.slice(fenceEnd + '\n```'.length);
    writeFileSync(agentsPath, agents);
    console.log('AGENTS.md system block synced to v28');
  }

  if (process.argv.includes('--apply')) {
    const t = await call('POST', `/templates/${templateId}`, { system: text });
    console.log(
      JSON.stringify(
        { id: t?.id, updated_at: t?.updated_at, model: t?.model, systemLength: (t?.system || '').length },
        null,
        2,
      ),
    );
  }
}
