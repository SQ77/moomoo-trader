import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { loadEnv } from '../server/env.mjs';

// r40: make the stage-4 PASS default change sizing, on explicit user instruction ("yes draft that diff").
//   Day-6 measurement (2026-11-24, 15 orders, all filled): every one of the eight buys was tagged SHRINK and
//   landed at ~USD 5,000 against the USD 10,000 ceiling the r37 edit was supposed to make the default. The
//   objections were boilerplate restatements of the accepted edge - "edge durability", "counter-trend flow",
//   "the whole move happened in one session", "up-move on distribution", "+6.22M inflow is 0.16% of turnover" -
//   which screen (ii) explicitly admits as a valid edge. So the PASS default fired zero times on entries.
//   Five edits, each asserted to match exactly once:
//     1. stage 4  the objection becomes a measurement standard, boilerplate phrases are listed as non-objections,
//                 one SHRINK per run, and a PASS must print its budget at the ceiling with every cut named
//     2. stage 5  the gate tests a PASS at its printed budget; re-slice applies to a blocking row, not to a verdict
//     3. stage 6  sizing bullet states budget = 10,000 on PASS / 5,000 on SHRINK, below that only with a named cap
//     4. sprint header  states the tightened objection rule instead of "a written objection"
//     5. stage 7  the log must carry the objection's measurement or the cap that cut a PASS
//   No cap, floor, ceiling, screen, exit or mode moves: the USD 5,000 SHRINK cap itself stays exactly where it is.
// Default is dry: byte-checks the live template against v29, builds data/prompt/v30-system.txt, prints each
// before/after and runs the guards.
//   --apply    POSTs only { system } to the template
//   --verify   re-reads the template and byte-compares against the built file
//   --agents   syncs the AGENTS.md fenced block (run only after --apply succeeded)

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const srcPath = resolve(root, 'data/prompt/v29-system.txt');
const outPath = resolve(root, 'data/prompt/v30-system.txt');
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
    `pre-flight: live template system ${same ? 'MATCHES v29' : idempotent ? 'MATCHES the previously built v30 (re-apply)' : 'DIFFERS FROM v29'} ` +
      `(${(live.system || '').length} chars), updated_at ${live.updated_at}, model ${live.model?.id}, ` +
      `multiagent ${live.multiagent ? JSON.stringify(live.multiagent).slice(0, 160) : 'null'}`,
  );
  if (!same && !idempotent) {
    throw new Error(
      `live template system differs from ${srcPath.split('/').pop()} and from the built v30 ` +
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
        fileSha: createHash('sha256').update(built).digest('hex'),
        multiagent: t.multiagent ?? null,
        updated_at: t.updated_at,
        model: t.model,
        skills: t.skills?.length,
        tools: t.tools,
        vaults: t.vaults,
        environment_id: t.environment_id,
        mcp_servers: t.mcp_servers,
      },
      null,
      2,
    ),
  );
  if (!same) process.exitCode = 1;
} else {
  let text = src;
  const log = [];

  function replace(name, from, to) {
    const hits = text.split(from).length - 1;
    if (hits !== 1) throw new Error(`"${name}" matched ${hits} times, expected exactly 1`);
    if (to.split(from).length - 1 > 1) throw new Error(`"${name}" replacement is not unique`);
    const at = text.indexOf(from);
    text = text.replace(from, to);
    log.push({ name, at, from, to });
  }

  // 1. stage 4 - the SHRINK/PASS paragraph gets a measurement standard and a sizing floor for PASS.
  replace(
    'stage 4: SHRINK objection standard + PASS sizing',
    'SHRINK only if all screens, sleeve terms and blocking rows clear and the run states a specific written objection to the edge\'s strength or durability, not to its existence or geometry. In sprint mode PASS is the default verdict for a candidate clearing screens (i)-(iii) and every blocking gate row with no mandatory KILL and no such written objection: proximity to a high alone is at most SHRINK, and KILL for crowding requires a named unwind mechanism evidenced in this run. A SHRINK names its objection and its invalidating condition, caps buys at USD 5,000 at the limit, never increases a smaller proposal, and is re-tested through the gate. A PASS takes the full USD 10,000 per-order ceiling, cut only by cash_room, mv_room, working commitments and fees. Passing nothing is a valid outcome only where every rejection names a failed screen, sleeve term or blocking row.',
    'SHRINK only if all screens, sleeve terms and blocking rows clear and the run states a specific written objection to the edge\'s strength or durability, not to its existence or geometry. Such an objection is a measurement printed in this run from a named field (quote_capital_flow or quote_capital_distribution history, moving-average distance, quote width, distance from the 52-week high, or sessions remaining against sessions-to-target) plus the observation that would refute it. These phrases alone are never an objection: "durability", "counter-trend", "the move happened in one session", "it needs sessions to prove out", "up-move on distribution", or an inflow that is small relative to turnover - screen (ii) already accepts a flow or relative-strength edge with a written invalidation condition, so each of them restates the accepted edge instead of faulting it. In sprint mode PASS is the default verdict for a candidate clearing screens (i)-(iii) and every blocking gate row with no mandatory KILL and no qualifying objection: proximity to a high alone is at most SHRINK, and KILL for crowding requires a named unwind mechanism evidenced in this run. At most one SHRINK per run; where more than one candidate looks weak, keep the single best-evidenced objection and PASS the rest. A SHRINK names its objection measurement and its refuting condition, caps buys at USD 5,000 at the limit, never increases a smaller proposal, and is re-tested through the gate. A PASS is sized at the full USD 10,000 per-order ceiling; the only cuts are cash_room, mv_room, working commitments and fees, and each cut is printed with its value on the verdict line. A PASS ticket below USD 10,000 with no named cap and number is a report defect: raise it to the ceiling, do not accept the smaller figure. Passing nothing is a valid outcome only where every rejection names a failed screen, sleeve term or blocking row.',
  );

  // 2. stage 5 - the gate stops re-testing a PASS at the SHRINK figure.
  replace(
    'stage 5: gate tests a PASS at its printed budget',
    'A SHRINK buy is tested at no more than USD 5,000, with every other control intact. If a blocking row fails,',
    'A SHRINK buy is tested at no more than USD 5,000, with every other control intact. A PASS buy is tested at its printed budget, which is USD 10,000 unless the verdict line names the binding cap and its value; the re-slice below applies to a failing blocking row and never to a verdict, so a PASS is not re-tested at the SHRINK figure. If a blocking row fails,',
  );

  // 3. stage 6 - the executor reads the budget from the verdict.
  replace(
    'stage 6: sizing bullet carries the verdict budget',
    '- Equity qty = floor(budget / limit); budget <= USD 10,000 per order and per name across the run, <= USD 5,000 for SHRINK, and cut further for cash_room, mv_room, working commitments and fees.',
    '- Equity qty = floor(budget / limit); budget = USD 10,000 on a PASS and USD 5,000 on a SHRINK, and per name across the run <= USD 10,000. Cut a budget only for cash_room, mv_room, working commitments or fees, and print that operand with its value; the executor never lowers a PASS toward the SHRINK figure on its own.',
  );

  // 4. sprint header - the parenthetical still describes what makes a SHRINK, now the tight version.
  replace(
    'sprint header: objection rule restated',
    'the stage-4 PASS default (a written objection is what makes a verdict SHRINK) only',
    'the stage-4 PASS default (only a measurement-backed written objection makes a verdict SHRINK, and a PASS sizes at the ceiling) only',
  );

  // 5. stage 7 - the log carries the objection measurement or the cut operand.
  replace(
    'stage 7: log reason carries the objection or the cut',
    'Risk includes gate verdict and computed values. Reason includes red-team verdict for approvals/rejections and fees for fills;',
    'Risk includes gate verdict and computed values. Reason includes red-team verdict for approvals/rejections and fees for fills; a SHRINK reason quotes its objection measurement, and any buy sized below its verdict budget names the cap and value that cut it.',
  );

  console.log(log.map((e) => `--- ${e.name} (offset ${e.at})\nBEFORE: ${e.from}\nAFTER:  ${e.to}\n`).join('\n'));

  writeFileSync(outPath, text);
  console.log(
    `\nwrote ${outPath} (${src.length} -> ${text.length} chars, ${text.length > src.length ? '+' : ''}${text.length - src.length})` +
      ` sha256 ${createHash('sha256').update(text).digest('hex')}`,
  );

  // ---- guards ----
  const required = [
    'Such an objection is a measurement printed in this run',
    'These phrases alone are never an objection',
    'At most one SHRINK per run',
    'A PASS is sized at the full USD 10,000 per-order ceiling',
    'A PASS ticket below USD 10,000 with no named cap and number is a report defect',
    'A PASS buy is tested at its printed budget',
    'never to a verdict, so a PASS is not re-tested at the SHRINK figure',
    'budget = USD 10,000 on a PASS and USD 5,000 on a SHRINK',
    'the executor never lowers a PASS toward the SHRINK figure on its own',
    'only a measurement-backed written objection makes a verdict SHRINK',
    'a SHRINK reason quotes its objection measurement',
  ];
  const forbidden = [
    'A PASS takes the full USD 10,000 per-order ceiling, cut only by cash_room, mv_room, working commitments and fees.',
    '<= USD 5,000 for SHRINK, and cut further for cash_room, mv_room, working commitments and fees.',
    'the stage-4 PASS default (a written objection is what makes a verdict SHRINK)',
    'shadow',
    'SHADOW',
  ];
  const caps = [
    'cash_room = cash - 35,000; mv_room = 65,000 - MV',
    'If cash < 35,000 or MV > 65,000, flag DE-RISK',
    '| Cash | >= USD 35,000, including working orders |',
    '| Deployed MV (equity + option marks) | <= USD 65,000 |',
    'Largest name / NAV | <= 40%',
    '| New buys | <= USD 10,000 per order AND per name across the run',
    'caps buys at USD 5,000 at the limit',
    'Option premium after | <= USD 5,000 per name AND <= 10% of NAV total',
    'Option delta-adjusted exposure after | <= 2.5 x NAV',
    'Option open interest | >= 1,000',
    '0.30 <= |delta| <= 0.55; expiry >= 2026-12-04',
    'BUY CUTOFF: 2026-11-25 is the last session that may open a position',
    'Limit orders only.',
    'Never split an oversized buy to bypass a ceiling',
    'Singleton exception: one equity may stand alone if bought at <= 15% of NAV',
    'N = 1 (2026-11-27 half session): no buys or new positions',
    'Maximum two open positions per bucket',
    'An unmeasurable option spread is a KILL',
    'Failure of the informational deployment-floor row is NEVER a KILL or SHRINK reason',
    'Never roll or add to a losing option',
    'Cash >= USD 35,000 and deployed MV <= USD 65,000, including working commitments; buy ceiling USD 10,000 per order/name/run.',
  ];
  for (const s of required) if (!text.includes(s)) throw new Error(`guard: required string missing: "${s.slice(0, 70)}"`);
  for (const s of forbidden) if (text.includes(s)) throw new Error(`guard: stale string present: "${s.slice(0, 70)}"`);
  for (const s of caps) if (!text.includes(s)) throw new Error(`guard: risk cap missing: "${s.slice(0, 70)}"`);
  console.log(`guards: ${required.length} new strings present, ${forbidden.length} stale strings absent, ${caps.length} caps/precedents intact`);

  if (process.argv.includes('--apply')) {
    const res = await call('POST', `/templates/${templateId}`, { system: text });
    console.log(`applied: template updated_at ${res.updated_at}`);
  }
  if (process.argv.includes('--agents')) {
    const agentsPath = resolve(root, 'AGENTS.md');
    const md = readFileSync(agentsPath, 'utf8');
    const marker = '## Cloud agent system prompt';
    const i = md.indexOf(marker);
    const fenceStart = md.indexOf('```text', i) + 8;
    const fenceEnd = md.indexOf('```', fenceStart);
    if (fenceStart < 8 || fenceEnd < 0) throw new Error('AGENTS.md system block fences not found');
    writeFileSync(agentsPath, md.slice(0, fenceStart) + text + md.slice(fenceEnd));
    console.log(`AGENTS.md fenced block synced to v30 (${text.length} chars)`);
  }
}
