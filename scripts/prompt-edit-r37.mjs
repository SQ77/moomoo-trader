import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { loadEnv } from '../server/env.mjs';

// r37: day-5 repairs 2 and 3, on explicit user instruction.
//   2. sprint mode defaults to PASS, not to SHRINK - the SHRINK default was a 50% sizing tax
//      (all eight day-5 buys landed at ~USD 5,000 against the USD 10,000 ceiling).
//   3. the option sleeve gets one legal path: an index-ETF quote-width test and the end of the
//      "shares express the same thesis" kill (all-time 58 option lines, 2 fills, 14 width kills).
// Nothing else moves: the USD 50,000 cash floor, USD 50,000 MV cap, USD 10,000 buy ceiling,
// USD 5,000/name and 10%-of-NAV premium caps, 2.5 x NAV exposure cap, delta band, OI, expiry,
// limit-only execution and the short-premium ban are asserted intact below.
//
// Default is dry: byte-checks the live template against v26, builds data/prompt/v27-system.txt,
// prints the edits and runs the guards.
//   --apply   POSTs only { system } to the template
//   --verify  re-reads the template and byte-compares against the built file
//   --agents  syncs the AGENTS.md fenced block (must be run after --apply succeeds)

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const srcPath = resolve(root, 'data/prompt/v26-shadow-system.txt');
const outPath = resolve(root, 'data/prompt/v27-system.txt');
const src = readFileSync(srcPath, 'utf8');
const srcSha = createHash('sha256').update(src).digest('hex');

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
    `pre-flight: live template system ${same ? 'MATCHES v26' : idempotent ? 'MATCHES the previously built v27 (re-apply)' : 'DIFFERS FROM v26'} ` +
      `(${(live.system || '').length} chars), updated_at ${live.updated_at}, model ${live.model?.id}`,
  );
  if (!same && !idempotent) {
    throw new Error(
      `live template system differs from ${srcPath.split('/').pop()} and from the built v27 ` +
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

  // ---- edit 1 (repair 2): PASS is the sprint default; SHRINK needs a named objection ----
  replaceOnce(
    'stage 4: sprint default becomes PASS, SHRINK requires a written objection',
    'SHRINK only if all screens, sleeve terms and blocking rows clear and the objection is edge strength/durability, not existence or geometry. In sprint mode this is the default for screen-passing candidates without a mandatory KILL: proximity to a high alone is at most SHRINK; KILL for crowding requires a named unwind mechanism evidenced in this run. State the invalidating condition and cap buys at USD 5,000 at the limit, never increasing a smaller proposal; re-test through the gate. Full-size buys require PASS. No candidate passing is valid and expected on most runs.',
    'SHRINK only if all screens, sleeve terms and blocking rows clear and the run states a specific written objection to the edge\'s strength or durability, not to its existence or geometry. In sprint mode PASS is the default verdict for a candidate clearing screens (i)-(iii) and every blocking gate row with no mandatory KILL and no such written objection: proximity to a high alone is at most SHRINK, and KILL for crowding requires a named unwind mechanism evidenced in this run. A SHRINK names its objection and its invalidating condition, caps buys at USD 5,000 at the limit, never increases a smaller proposal, and is re-tested through the gate. A PASS takes the full USD 10,000 per-order ceiling, cut only by cash_room, mv_room, working commitments and fees. Passing nothing is a valid outcome only where every rejection names a failed screen, sleeve term or blocking row.',
  );

  // ---- edit 2 (repair 3a): the equity-expression test can no longer kill a ladder ----
  replaceOnce(
    'stage 3: a delta-band ladder satisfies the equity-expression test',
    'Index-level, breadth or flow edges satisfy the equity-expression test; prefer SPY/QQQ/IWM for macro edges.',
    'Index-level, breadth or flow edges satisfy the equity-expression test; prefer SPY/QQQ/IWM for macro edges. A contract inside the delta band carrying the 2.0:1 premium ladder expresses convexity an equity ticket of the same budget cannot, and on that basis satisfies the test: the existence of an equity alternative is not itself a rejection reason, and stage 4 may not KILL a contract for it.',
  );

  // ---- edit 3 (repair 3b): define the term the widened tests use ----
  replaceOnce(
    'stage 3: index ETF defined for the sleeve tests',
    'The gate supplies premium, exposure, liquidity, delta and expiry limits; also enforce:',
    'The gate supplies premium, exposure, liquidity, delta and expiry limits. For these tests an index ETF is SPY, QQQ, IWM or a sector/thematic ETF tracking a published index (XBI, SMH, XLE, KRE and similar); a single stock is never one. Also enforce:',
  );

  // ---- edit 4 (repair 3c): the width test becomes a stated sleeve term ----
  replaceOnce(
    'stage 3: sleeve term for quote width, wider for an index chain',
    '- IV <= 1.30 x underlying RV20, or <= 1.50 x RV20 for an index ETF;',
    '- Quote width: <= max(USD 0.05, 5% of mid) for a single-stock contract, or <= max(USD 0.10, 8% of mid) for an index ETF. A liquid index chain that fails only the 5% test passes on this term; put the buy limit inside the current bid/ask and charge the width in the gain comparison below.\n- IV <= 1.30 x underlying RV20, or <= 1.50 x RV20 for an index ETF;',
  );

  // ---- edit 5 (repair 3d): the admitted width is a real cost, so it prices into the theta test ----
  replaceOnce(
    'stage 3: crossing cost deducted from plausible gain',
    'Net plausible gain = plausible gain - round-trip fee from stage 6. Print all three, the fee and both comparison operands.',
    'Net plausible gain = plausible gain - round-trip fee from stage 6 - the crossing cost (ask - bid) x 100 x qty. Print all three, the fee, the crossing cost and both comparison operands.',
  );

  // ---- edit 6 (repair 3c, mirrored in the gate so researcher and auditor use one ruler) ----
  replaceOnce(
    'stage 5: gate spread row accepts an index chain at 8% of mid',
    '| Option ask - bid | <= max(USD 0.05, 5% of mid); sole contract spread test |',
    '| Option ask - bid | <= max(USD 0.05, 5% of mid), or <= max(USD 0.10, 8% of mid) for an index ETF with its limit inside the current bid/ask; sole contract spread test |',
  );

  // ---- edit 7 (follow-up, approved with item 3): the sleeve stops competing for equity slots ----
  replaceOnce(
    'stage 3 screen (i): a contract does not consume an equity bucket slot',
    'Maximum two open positions per bucket; open at most one new name per run in a bucket already holding one.',
    'Maximum two open positions per bucket; open at most one new name per run in a bucket already holding one. A long single-leg contract does not consume an equity bucket slot: the sleeve\'s own premium, delta, open-interest and expiry limits plus the one-option-candidate-per-run rule bind it. Its signed delta still counts toward that bucket\'s directional exposure, which the candidate line states.',
  );

  replaceOnce(
    'stage 4 (c): the auditor applies the same bucket carve-out',
    '- Verify stage 3 screens exactly: driver buckets, date-OR-observable-condition edge, and instrument-specific geometry.',
    '- Verify stage 3 screens exactly: driver buckets (a contract does not consume an equity slot, but state its signed delta against the bucket\'s combined directional exposure), date-OR-observable-condition edge, and instrument-specific geometry.',
  );

  // ---- edit 9: the sprint declaration must name the new default, not the retired one ----
  replaceOnce(
    'sprint declaration: stage-4 default is now PASS',
    'The raw-return leaderboard motivates the stage-3 edge/crowding exceptions, sleeve search and stage-4 SHRINK default only;',
    'The raw-return leaderboard motivates the stage-3 edge/crowding exceptions, sleeve search and the stage-4 PASS default (a written objection is what makes a verdict SHRINK) only;',
  );

  console.log(edits.map(block).join('\n'));

  writeFileSync(outPath, text);
  console.log(
    `\nwrote ${outPath} (${src.length} -> ${text.length} chars, +${text.length - src.length})` +
      ` sha256 ${createHash('sha256').update(text).digest('hex')}`,
  );

  const must = [
    'In sprint mode PASS is the default verdict for a candidate clearing screens (i)-(iii)',
    'A PASS takes the full USD 10,000 per-order ceiling',
    'the existence of an equity alternative is not itself a rejection reason',
    'an index ETF is SPY, QQQ, IWM or a sector/thematic ETF tracking a published index',
    '- Quote width: <= max(USD 0.05, 5% of mid) for a single-stock contract',
    'the crossing cost (ask - bid) x 100 x qty',
    'or <= max(USD 0.10, 8% of mid) for an index ETF with its limit inside the current bid/ask',
    'A long single-leg contract does not consume an equity bucket slot',
    "driver buckets (a contract does not consume an equity slot, but state its signed delta",
    'the stage-4 PASS default (a written objection is what makes a verdict SHRINK)',
  ];
  const missing = must.filter((m) => !text.includes(m));
  if (missing.length) throw new Error(`missing: ${missing.join(' | ')}`);

  const forbidden = [
    'In sprint mode this is the default for screen-passing candidates',
    'Full-size buys require PASS.',
    'No candidate passing is valid and expected on most runs.',
    '| Option ask - bid | <= max(USD 0.05, 5% of mid); sole contract spread test |',
    'stage-4 SHRINK default',
  ];
  const present = forbidden.filter((m) => text.includes(m));
  if (present.length) throw new Error(`should be gone: ${present.join(' | ')}`);

  const untouched = [
    'Cash | >= USD 50,000, including working orders',
    'Deployed MV (equity + option marks) | <= USD 50,000',
    'Largest name / NAV | <= 40%',
    'New buys | <= USD 10,000 per order AND per name across the run',
    'Option premium after | <= USD 5,000 per name AND <= 10% of NAV total',
    'Option delta-adjusted exposure after | <= 2.5 x NAV',
    'Option open interest | >= 1,000',
    'Option entry | 0.30 <= |delta| <= 0.55; expiry >= 2026-12-04',
    'Equity quote spread / mid | <= 0.3%; never applied to an option contract',
    'Maximum two open positions per bucket',
    'no short premium, spreads, straddles or ratios',
    'Limit orders only',
    '<= USD 5,000 for SHRINK',
    'caps buys at USD 5,000 at the limit',
    'A SHRINK buy is tested at no more than USD 5,000, with every other control intact',
    'N = 1 (2026-11-27 half session): no buys or new positions',
    'An unmeasurable option spread is a KILL',
    'If theta cost > net plausible gain, drop, never SHRINK',
    'policy_sha256="4f6e66be96b23545035144d47068de778105d865781053034f64e151c2f2f3de"',
    'No order before red-team PASS and a printed gate PASS, or red-team SHRINK and a gate PASS at the reduced size',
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
    if (current !== src) throw new Error(`AGENTS.md block is not v26 (${current.length} vs ${src.length})`);
    agents =
      agents.slice(0, fenceStart) + '```text\n' + text + '\n```' + agents.slice(fenceEnd + '\n```'.length);
    writeFileSync(agentsPath, agents);
    console.log('AGENTS.md system block synced to v27');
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
