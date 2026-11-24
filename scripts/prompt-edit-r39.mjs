import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { loadEnv } from '../server/env.mjs';

// r39: remove the shadow-auditor wiring from the production prompt, on explicit user instruction
// ("yes make the changes to remove the shadow auditor wiring").
//   Deletes three orchestration blocks and nothing else:
//     1. stage 4  SHADOW ORDERING paragraph (r34 insertion)
//     2. stage 5  SHADOW CHECKPOINT section, 7 paragraphs (r34 insertion)
//     3. stage 8  the shadow-comparison report paragraph (r34 insertion)
//   The template's `multiagent` roster is cleared separately (scripts run with --roster-first
//   guidance below), so the checkpoint can neither be asked for nor paid for again.
//   The Moomoo Shadow Auditor template itself, its day-5 record and every trading rule stay put.
// Why: measured across the 12 day-5 delegations (2026-11-23) the child changed zero executed
//   orders; the 6 audits that got fresh moomoo reads agreed with production on every ticketed
//   candidate; and the unbounded waits (305-520 s, plus one 1,088 s late wake) put 45+ minutes of
//   blocked execution time on runs that are supposed to fire every 30 minutes. Its embedded
//   v25 rulebook (50k/50k envelope, SHRINK-as-sprint-default) is now two revisions behind r37/r38,
//   so from here its disagreements would be noise rather than information.
// Deliberately untouched: every numerical cap, gate row, screen, exit and mode, including the
//   r38 35k/65k envelope, the r37 PASS default, the 11-25 buy cutoff, the USD 10,000 ceiling, the
//   USD 5,000 SHRINK cap, 40% name cap, premium/exposure caps, delta band, OI, expiry, both spread
//   tests, two-per-bucket, the singleton exception, limit-only, the short-premium ban, N=1 exit-only.
//
// Default is dry: byte-checks the live template against v28, builds data/prompt/v29-system.txt,
// prints the removals and runs the guards. The round-trip proof re-inserts every removed block at
// its recorded offset and must reproduce v28 byte-for-byte, which is how we know nothing else moved.
//   --apply    POSTs only { system } to the template (run the roster clear first)
//   --verify   re-reads the template and byte-compares against the built file
//   --agents   syncs the AGENTS.md fenced block (run only after --apply succeeded)

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const srcPath = resolve(root, 'data/prompt/v28-system.txt');
const outPath = resolve(root, 'data/prompt/v29-system.txt');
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
    `pre-flight: live template system ${same ? 'MATCHES v28' : idempotent ? 'MATCHES the previously built v29 (re-apply)' : 'DIFFERS FROM v28'} ` +
      `(${(live.system || '').length} chars), updated_at ${live.updated_at}, model ${live.model?.id}, ` +
      `multiagent ${live.multiagent ? JSON.stringify(live.multiagent).slice(0, 160) : 'null'}`,
  );
  if (!same && !idempotent) {
    throw new Error(
      `live template system differs from ${srcPath.split('/').pop()} and from the built v29 ` +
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
  if (t.multiagent) process.exitCode = 1;
} else {
  let text = src;
  const removals = [];

  // Delete [startAnchor .. endAnchor] inclusive, plus the blank line that follows the block.
  function removeBlock(name, startAnchor, endAnchor) {
    const starts = text.split(startAnchor).length - 1;
    const ends = text.split(endAnchor).length - 1;
    if (starts !== 1 || ends !== 1) throw new Error(`"${name}" anchors matched start=${starts} end=${ends}, expected 1/1`);
    const from = text.indexOf(startAnchor);
    const to = text.indexOf(endAnchor) + endAnchor.length;
    const trailing = text.slice(to, to + 2) === '\n\n' ? 2 : text.slice(to, to + 1) === '\n' ? 1 : 0;
    if (!trailing) throw new Error(`"${name}" is not followed by a paragraph break - hand-check the splice`);
    const removedText = text.slice(from, to + trailing);
    removals.push({ name, from, removedText });
    text = text.slice(0, from) + text.slice(to + trailing);
    return removedText;
  }

  const shadowOrdering = removeBlock(
    'stage 4: SHADOW ORDERING paragraph',
    'SHADOW ORDERING: For entry and target-extension candidates',
    'Required reduce-only exits bypass this checkpoint and keep their existing stages-4/5 path.',
  );

  const checkpoint = removeBlock(
    'stage 5: SHADOW CHECKPOINT section (7 paragraphs)',
    'SHADOW CHECKPOINT (advisory only)',
    'No child output goes to the production decision log or Telegram as an executed/approved order.',
  );

  const reportPara = removeBlock(
    'stage 8: shadow comparison report paragraph',
    'Within the existing report word limit, add a short shadow comparison:',
    'Shadow outcomes remain advisory and do not replace the production gate table.',
  );

  // ---- round-trip proof: re-insert every removed block at its recorded offset, expect v28 ----
  let rebuilt = text;
  for (const r of [...removals].sort((a, b) => b.from - a.from)) {
    rebuilt = rebuilt.slice(0, r.from) + r.removedText + rebuilt.slice(r.from);
  }
  if (rebuilt !== src) throw new Error('round-trip failed: re-inserting the three blocks does not reproduce v28');

  console.log(
    [
      ...removals.map((r) => `removed ${r.name} at offset ${r.from} (${r.removedText.length} chars)`),
      `stage 4 block:  ${shadowOrdering.length} chars`,
      `stage 5 block:  ${checkpoint.length} chars`,
      `stage 8 block:  ${reportPara.length} chars`,
      'round-trip: re-inserting the three blocks reproduces v28 byte-for-byte',
    ].join('\n'),
  );

  writeFileSync(outPath, text);
  console.log(
    `\nwrote ${outPath} (${src.length} -> ${text.length} chars, ${text.length - src.length})` +
      ` sha256 ${createHash('sha256').update(text).digest('hex')}`,
  );

  const forbidden = [
    'SHADOW ORDERING',
    'SHADOW CHECKPOINT',
    'shadow-auditor',
    'shadow_comparison',
    'tmpl_e5c7ff8fda4bb814c2f9aa2b',
    '4f6e66be96b23545035144d47068de778105d865781053034f64e151c2f2f3de',
    'policy_sha256',
    'child audit',
    'shadow auditor',
    'shadow verdict',
    'shadow checkpoint',
    'audit_status',
    'not_covered',
    'sthr_',
  ];
  const present = forbidden.filter((m) => text.includes(m));
  if (present.length) throw new Error(`shadow wiring still present: ${present.join(' | ')}`);

  const shadowCount = (text.match(/shadow/gi) || []).length;
  if (shadowCount !== 0) throw new Error(`${shadowCount} "shadow" occurrences remain`);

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
    'In sprint mode PASS is the default verdict for a candidate clearing screens (i)-(iii)',
    'A PASS takes the full USD 10,000 per-order ceiling',
    'A long single-leg contract does not consume an equity bucket slot',
    'or <= max(USD 0.10, 8% of mid) for an index ETF with its limit inside the current bid/ask',
    'Passing nothing is a valid outcome only where every rejection names a failed screen, sleeve term or blocking row.',
    'For required reduce-only sells (stage 1 or 6), audit the exit reason',
    '5. GATE',
    '6. EXECUTION (executor role)',
    '8. REPORT',
    'Benchmark book return since the 2026-11-17 open',
    'biggest next-run risk',
  ];
  const missing = must.filter((m) => !text.includes(m));
  if (missing.length) throw new Error(`missing: ${missing.join(' | ')}`);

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
    'Deployment floor: N >= 3 -> USD 30,000; N = 2 -> USD 35,000; N = 1 -> USD 35,000, exit-only',
    'Maximum two open positions per bucket',
    'caps buys at USD 5,000 at the limit',
    'A SHRINK buy is tested at no more than USD 5,000, with every other control intact',
    'Equity qty = floor(budget / limit); budget <= USD 10,000 per order and per name across the run, <= USD 5,000 for SHRINK',
    'no short premium, spreads, straddles or ratios',
    'Limit orders only',
    'N = 1 (2026-11-27 half session): no buys or new positions',
    'An unmeasurable option spread is a KILL',
    'If theta cost > net plausible gain, drop, never SHRINK',
    'one equity may stand alone if bought at <= 15% of NAV',
    'Use and trade only this account: never 3971735',
    'Never borrow on margin',
    'Never call account_funds, account_positions, account_trading_info, account_authorized_trd_accs',
    'Never fabricate data',
  ];
  const broken = untouched.filter((m) => !text.includes(m));
  if (broken.length) throw new Error(`cap/precedent text lost: ${broken.join(' | ')}`);

  console.log(`checks: ${must.length} anchors present (one of them the report lead-in), ${forbidden.length}+1 shadow strings absent, ${untouched.length} caps intact`);

  if (process.argv.includes('--agents')) {
    const agentsPath = resolve(root, 'AGENTS.md');
    let agents = readFileSync(agentsPath, 'utf8');
    const at = agents.indexOf('## Cloud agent system prompt');
    if (at < 0) throw new Error('AGENTS.md: system-prompt section not found');
    const fenceStart = agents.indexOf('```text\n', at);
    const fenceEnd = agents.indexOf('\n```', fenceStart);
    if (fenceStart < 0 || fenceEnd < 0) throw new Error('AGENTS.md: fenced block not found');
    const current = agents.slice(fenceStart + '```text\n'.length, fenceEnd);
    if (current !== src) throw new Error(`AGENTS.md block is not v28 (${current.length} vs ${src.length})`);
    agents =
      agents.slice(0, fenceStart) + '```text\n' + text + '\n```' + agents.slice(fenceEnd + '\n```'.length);
    writeFileSync(agentsPath, agents);
    console.log('AGENTS.md system block synced to v29');
  }

  if (process.argv.includes('--apply')) {
    const t = await call('POST', `/templates/${templateId}`, { system: text });
    console.log(
      JSON.stringify(
        {
          id: t?.id,
          updated_at: t?.updated_at,
          model: t?.model,
          systemLength: (t?.system || '').length,
          multiagent: t?.multiagent ?? null,
          skills: t?.skills?.length,
        },
        null,
        2,
      ),
    );
  }
}
