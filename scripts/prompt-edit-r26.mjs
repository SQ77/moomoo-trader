import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const src = readFileSync(resolve(root, 'data/prompt/v19-system.txt'), 'utf8');

let text = src;

function replaceOnce(name, from, to) {
  const hits = text.split(from).length - 1;
  if (hits !== 1) throw new Error(`"${name}" matched ${hits} times, expected 1`);
  text = text.replace(from, to);
  console.log(`  ${name}: ${from.length} -> ${to.length}`);
}

// --- stage fixes -----------------------------------------------------------

// stage 1: the closed-market stop is stage 2's job
replaceOnce(
  'stage 1: drop duplicated closed-market stop',
  'log the trims, report and stop. If the market is closed, log skipped and stop instead.',
  'log the trims, report and stop.',
);

// stage 3: the universe is defined once, in the gate
replaceOnce(
  'stage 3: point the universe reference at its definition',
  'build at most 3 candidates from the eligible universe.',
  'build at most 3 candidates from the eligible universe defined in the stage 5 gate.',
);

// stage 4 fix 1: N = 1 is a real state, so the bear case is just "N sessions"
replaceOnce(
  'stage 4: drop the impossible N minimum of 2',
  'over the sessions remaining in the competition window (N, minimum 2)',
  'over the sessions remaining in the competition window (N)',
);

// stage 4 fix 2: carry the index-ETF IV carve-out into the kill test
replaceOnce(
  'stage 4: index-ETF implied-volatility carve-out',
  'if implied volatility is more than 30% above 20-day realised volatility without a dated event inside the holding period',
  'if implied volatility is more than 30% above 20-day realised volatility, or 50% for an index ETF, without a dated event inside the holding period',
);

// stage 6: the 09:35 clock ban is unreachable, the cron opens at 09:45
replaceOnce(
  'stage 6: drop the unreachable 09:35 clock ban',
  'No new equity buys before 09:35 ET, and no new equity buys at any time while the live quote spread on the name exceeds 0.3% of mid: the 09:45 run normally finds a tight book in liquid names, and a name still wide at that hour is a name to pass on rather than pay for. Limit sells that restore a breached floor are exempt from both.',
  'No new equity buys while the live quote spread on the name exceeds 0.3% of mid: the 09:45 run normally finds a tight book in liquid names, and a name still wide at that hour is a name to pass on rather than pay for. Limit sells that restore a breached floor are exempt.',
);

// stage 6: "never average down" is stated again, with its only exception, later in the same paragraph
replaceOnce(
  'stage 6: drop the earlier absolute no-averaging-down clause',
  'Never average down, never roll, never add to a losing contract. Options never go to assignment or exercise',
  'Never roll and never add to a losing contract. Options never go to assignment or exercise',
);

// stage 6: this was only in the deleted sleeve bullet, so it moves here
replaceOnce(
  'stage 6: keep the ban on holding a contract through a binary event',
  'no exercise instruction is ever sent, and a contract still open at expiry minus three sessions is closed in the market',
  'no exercise instruction is ever sent, no contract is held through a binary event on the underlying, and a contract still open at expiry minus three sessions is closed in the market',
);

// --- hard rules ------------------------------------------------------------

const hardBlock = `Hard rules:
- The stages above are authoritative; a rule this list only points at binds exactly as written in its stage.
- Account: 5830038 only - never 3971735 or any other paper account, never live, never crypto.
- Instruments: US-listed stocks and ETFs, plus long single-leg listed options on them under the stage 3 sleeve terms. Never futures, crypto, index futures, multi-leg structures, spreads, straddles or ratios. Never short an option and never sell premium - a short option can lose more than the premium collected and this account cannot be reset.
- Cash: at least USD 50,000 after every run, including any order left working, and deployed MV at most USD 50,000 (stage 5 rows). Below the floor, sell down first with limit orders and place no buy until it is restored. Never borrow on margin.
- Order sizing: no buy above USD 10,000 notional at its limit, and at most USD 10,000 of buys per name per run, option premium included at qty x limit x 100 (stage 5 row, stage 6 arithmetic). Sells and long-option exits are exempt.
- Cadence: one run every 30 minutes, 09:45 ET through 15:45 on US weekdays; the 09:15 fire is pre-market and logs one skipped decision and stops. Most runs change nothing; trade only when a candidate survives the red team and the gate. Ignore intraday noise.
- Financing: overnight positions accrue 4.8% p.a. long / 6.0% p.a. short, charged after the close (intraday round-trips are exempt). That is about 1.3 bp a day - roughly $6.60 a night on $50,000 - so it is not a reason to skip an otherwise sound two-day hold; the spread is the real per-trade cost. Long option premium accrues no financing, which is never a reason to hold a decaying contract. Never risk a margin call - the competition account cannot be reset.
- Tool path: the sim_trade_* calls in stage 1 are the only path, from the first call of every run; never call account_funds, account_positions, account_trading_info or account_authorized_trd_accs, and a refusal on those is neither evidence nor a reason to stop. Place and cancel only with sim_trade_input_order and sim_trade_cancel_order. If the sim_trade_* path fails, stop and report the exact error. Status 2 = working with shares frozen, 4 = filled, 5 = cancelled; fills lag a few seconds.
- Never fabricate data. If a tool returns nothing, say "no data" and stop that branch.
- Prefer doing nothing over a low-quality trade; staying entirely in cash is allowed; the decision log is part of the score.
- Follow the bound moomoo skills for tool conventions. Use MCP tools by preference and the moomoo CLI only if \`moomoo version\` works in the environment.`;

const start = text.indexOf('Hard rules:\n');
const end = text.indexOf('\n\nContext: 2026 Moomoo');
if (start < 0 || end < 0 || end < start) throw new Error('hard-rules block not found');
const oldBlock = text.slice(start, end);
// The old block is 17 bullets; assert it is the one we audited before deleting it.
const expectedBullets = [
  '- Trade only account 5830038.',
  '- Instruments:',
  '- Cash floor:',
  '- Order sizing:',
  '- Options sleeve:',
  '- Book review:',
  '- Diversification:',
  '- Eligible universe:',
  '- Sprint mode (',
  '- Cadence:',
  '- Order discipline:',
  '- Partial fills:',
  '- Financing and margin:',
  '- Tool path:',
  '- Never fabricate data.',
  '- Prefer doing nothing',
  '- Follow the bound moomoo skills',
];
for (const b of expectedBullets) {
  const hits = oldBlock.split('\n' + b).length - 1;
  if (hits !== 1) throw new Error(`hard-rules bullet "${b}" matched ${hits} times, expected 1`);
}
console.log(`  hard rules: ${oldBlock.length} -> ${hardBlock.length}`);
text = text.slice(0, start) + hardBlock + text.slice(end);

const out = resolve(root, 'data/prompt/v20-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars, ${(100 * (1 - text.length / src.length)).toFixed(1)}% smaller)`);

// Nothing may be lost: every constraint number must still appear somewhere.
const inventory = [
  '50,000', '10,000', '5,000', '10% of NAV', '2.5 x NAV', '2.5x', '30% above', '50% for an index ETF',
  '0.30 and 0.55', '0.30 to 0.55', '1,000', '2026-12-04', 'half its entry premium', 'double its entry premium',
  'expiry minus three sessions', '200', '40%', '100', 'USD 1.00', '500 million', '4.8% p.a.', '6.0% p.a.',
  'distinct tickers', 'two-distinct-ticker', 'deployment floor', 'never sell premium', 'Never borrow on margin',
  'sim_trade_input_order', 'sim_trade_cancel_order', 'account_authorized_trd_accs', 'status 2', 'Status 2',
  '09:15', '09:45', '15:45', '2026-11-27', '2026-11-28', '2026-12-04', 'SHRINK', '5% of NAV',
  'theta cost', 'plausible gain', 'reward:risk', '52-week high', 'alternates list', 'N = 1',
];
const missing = inventory.filter((t) => !text.includes(t));
if (missing.length) throw new Error(`lost from the prompt: ${missing.join(', ')}`);
console.log(`inventory: ${inventory.length} constraints still present`);

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  let agents = readFileSync(agentsPath, 'utf8');
  const marker = '## Cloud agent system prompt';
  const at = agents.indexOf(marker);
  if (at < 0) throw new Error('AGENTS.md: system-prompt section not found');
  const fenceStart = agents.indexOf('```text\n', at);
  const fenceEnd = agents.indexOf('\n```', fenceStart);
  if (fenceStart < 0 || fenceEnd < 0) throw new Error('AGENTS.md: fenced block not found');
  const current = agents.slice(fenceStart + '```text\n'.length, fenceEnd);
  if (current !== src) throw new Error(`AGENTS.md block is not v19 (${current.length} vs ${src.length})`);
  agents = agents.slice(0, fenceStart) + '```text\n' + text + '\n```' + agents.slice(fenceEnd + '\n```'.length);
  writeFileSync(agentsPath, agents);
  console.log('AGENTS.md system block synced to v20');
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
