import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { loadEnv } from '../server/env.mjs';

// r42: stop a tool-name mistake from being read as an MCP outage, on explicit user instruction ("do fixes 1 and 2").
//   Measured over 96 Forward sessions:
//     - 4 fires lost the whole moomoo tool set (zero registered calls, only generic tool_use refusals naming the tool
//       as absent from the session's tool set): 2026-11-23T20:45Z, 2026-11-24T16:45Z/17:45Z/18:15Z. Those stops are
//       correct and stay correct.
//     - 31 MCP calls across 3 otherwise-healthy fires used the server-prefixed name form instead of the bare tool
//       name; every one of the 31 was refused ("does not exist in this session's tool set") and zero succeeded, while
//       the same bare names succeeded dozens of times in the same sessions. The refusals were then reported as
//       missing data, so research fields and audit numbers rested on "no data" from a call never actually made, and
//       the agent's own note for later runs copied the invalid prefixed name - which is what the next run imitates.
//   Three edits, each asserted to match exactly once:
//     1. stage 1   a refusal naming the tool as absent is retried once with the bare name before the run may stop;
//                  a refusal that clears on retry is a naming defect, not an outage
//     2. hard rules  the tool-path bullet carries the bare-name rule for every stage, requires the skip line to use
//                  the bare form, and bans copying a prefixed name into a note for later runs
//     3. hard rules  "no data" is only available for a read that failed on its bare name
//   Nothing else moves: no cap, floor, ceiling, screen, gate row, exit, instrument ban, model, tool, skill, vault,
//   schedule or the stage-1 stop itself (it still stops when the bare retry also fails).
// Default is dry: byte-checks the live template against v30, builds data/prompt/v31-system.txt, prints each
// before/after and runs the guards.
//   --apply    POSTs only { system } to the template
//   --verify   re-reads the template and byte-compares against the built file
//   --agents   syncs the AGENTS.md fenced block (run only after --apply succeeded)

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const srcPath = resolve(root, 'data/prompt/v30-system.txt');
const outPath = resolve(root, 'data/prompt/v31-system.txt');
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
    `pre-flight: live template system ${same ? 'MATCHES v30' : idempotent ? 'MATCHES the previously built v31 (re-apply)' : 'DIFFERS FROM v30'} ` +
      `(${(live.system || '').length} chars), updated_at ${live.updated_at}, model ${live.model?.id}, ` +
      `multiagent ${live.multiagent ? JSON.stringify(live.multiagent).slice(0, 160) : 'null'}`,
  );
  if (!same && !idempotent) {
    throw new Error(
      `live template system differs from ${srcPath.split('/').pop()} and from the built v31 ` +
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
        description: t.description,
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

  // 1. stage 1 - the stop decision now requires a bare-name retry first.
  replace(
    'stage 1: bare-name retry before any tool failure is believed',
    'Use sim_trade_* from the first call; never account_*. If a required sim_trade_* call fails or the account is missing, stop and report the exact error, never estimated balances or positions.',
    'Use sim_trade_* from the first call; never account_*. Name every moomoo tool bare, exactly as written here; a server-prefixed tool name is never valid and is never a way to reach the MCP. If a call is refused with a message that the tool does not exist in this session\'s tool set, re-issue the identical call once with the bare name before judging it: a refusal that clears on that retry is a naming defect, not an outage, and the run continues with the tool available. If a required sim_trade_* call still fails after the bare retry, or the account is missing, stop and report the exact error, never estimated balances or positions.',
  );

  // 2. hard rules - the same rule for every stage, plus note hygiene so the invalid name cannot be inherited.
  replace(
    'hard rules: tool-path bullet carries the bare-name and note rule',
    '- Never call account_funds, account_positions, account_trading_info, account_authorized_trd_accs or other account_* tools; their 401/403 is not a paper-account failure. Required sim_trade_* failure stops the run.',
    '- Never call account_funds, account_positions, account_trading_info, account_authorized_trd_accs or other account_* tools; their 401/403 is not a paper-account failure. In every stage a moomoo tool is named bare, and a refusal that the tool does not exist is retried once with the bare name (stage 1) before any stage reports a failure. The bare name is also the only form a skip line, report or note for later runs may quote: describe an outage by its symptom and the bare tools affected, never with a prefixed name, because a later run copies whatever a note shows. Required sim_trade_* failure after that retry stops the run.',
  );

  // 3. hard rules - "no data" only for a read that actually failed on its bare name.
  replace(
    'hard rules: no-data requires a failed bare read',
    '- Never fabricate data. Empty tools: report "no data", stop that branch.',
    '- Never fabricate data. Empty tools: report "no data", stop that branch, but only for a read that failed on its bare name; a screen, edge field, gate number or audit figure may not rest on "no data" from a call that was never retried bare.',
  );

  console.log(log.map((e) => `--- ${e.name} (offset ${e.at})\nBEFORE: ${e.from}\nAFTER:  ${e.to}\n`).join('\n'));

  writeFileSync(outPath, text);
  console.log(
    `\nwrote ${outPath} (${src.length} -> ${text.length} chars, ${text.length > src.length ? '+' : ''}${text.length - src.length})` +
      ` sha256 ${createHash('sha256').update(text).digest('hex')}`,
  );

  // ---- guards ----
  const required = [
    'Name every moomoo tool bare, exactly as written here',
    'a server-prefixed tool name is never valid',
    're-issue the identical call once with the bare name before judging it',
    'a refusal that clears on that retry is a naming defect, not an outage',
    'If a required sim_trade_* call still fails after the bare retry',
    'In every stage a moomoo tool is named bare',
    'the only form a skip line, report or note for later runs may quote',
    'never with a prefixed name, because a later run copies whatever a note shows',
    'but only for a read that failed on its bare name',
    'may not rest on "no data" from a call that was never retried bare',
  ];
  const forbidden = [
    'If a required sim_trade_* call fails or the account is missing, stop and report the exact error',
    'their 401/403 is not a paper-account failure. Required sim_trade_* failure stops the run.',
    'report "no data", stop that branch. Prefer no trade',
    'moomoo__',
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
    'A PASS is sized at the full USD 10,000 per-order ceiling',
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
    'Prefer no trade to a low-quality trade; all cash is allowed and the decision trail matters.',
    'Follow bound moomoo skills; prefer MCP.',
  ];
  for (const s of required) if (!text.includes(s)) throw new Error(`guard: required string missing: "${s.slice(0, 70)}"`);
  for (const s of forbidden) if (text.includes(s)) throw new Error(`guard: stale string present: "${s.slice(0, 70)}"`);
  for (const s of caps) if (!text.includes(s)) throw new Error(`guard: risk cap missing: "${s.slice(0, 70)}"`);
  console.log(`guards: ${required.length} new strings present, ${forbidden.length} stale strings absent, ${caps.length} caps/precedents intact`);

  if (process.argv.includes('--apply')) {
    const res = await fetch(`${base}/templates/${templateId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${pat}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ system: text }),
      signal: AbortSignal.timeout(120000),
    });
    const raw = await res.text();
    if (!res.ok) throw new Error(`apply failed: HTTP ${res.status} ${raw.slice(0, 600)} - nothing landed, re-read before retrying`);
    console.log(`applied: HTTP ${res.status}`);
  } else {
    console.log('dry run - pass --apply to POST only { system } to the template');
  }
}

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  const md = readFileSync(agentsPath, 'utf8');
  const i = md.indexOf('## Cloud agent system prompt');
  const fenceStart = md.indexOf('```text', i) + 8;
  const fenceEnd = md.indexOf('```', fenceStart);
  if (i < 0 || fenceStart < 8 || fenceEnd < 0) throw new Error('AGENTS.md system block fences not found');
  const built = readFileSync(outPath, 'utf8');
  writeFileSync(agentsPath, md.slice(0, fenceStart) + built + md.slice(fenceEnd));
  console.log(`AGENTS.md fenced block synced to v31 (${built.length} chars)`);
}
