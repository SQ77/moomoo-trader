import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnv } from '../server/env.mjs';

loadEnv(resolve(import.meta.dirname, '..', '.env'));

const root = resolve(import.meta.dirname, '..');
const templateId = 'tmpl_fb5363b4153e15ff356ee5f7';
const src = readFileSync(resolve(root, 'data/prompt/v17-system.txt'), 'utf8');

const edits = [
  {
    name: 'stage 1: sim_trade_* is the ledger path from the first call',
    from: '1. LEDGER: call account_funds, account_positions and account_trading_info for account 5830038, plus quote_stock_quote for every held symbol. If those account_* calls return an authorization error - Unauthorized or Forbidden, or any 401/403 from the moomoo MCP - that is the known condition on this paper account, not a run failure: switch to the sim_trade_* path in the Tool path rule immediately, say so in the ledger line, and carry on; an auth refusal on account_* never stops a run. If the sim_trade_* calls also fail, or the account cannot be found, stop and report the exact error - never estimate prices or positions.',
    to: '1. LEDGER: call sim_trade_cash_info, sim_trade_position_list and sim_trade_history_order_list for account 5830038, plus quote_stock_quote for every held symbol. Do not call the account_* tools at all - on this paper account they answer Unauthorized or Forbidden and are not part of the run; the sim_trade_* calls are the tool path from the first call. If the sim_trade_* calls fail, or the account cannot be found, stop and report the exact error - never estimate prices or positions.',
  },
  {
    name: 'stage 4: the 0.3% spread row is an equity row',
    from: 'if the theta cost over the holding period is larger than the gain the catalyst would plausibly deliver.',
    to: 'if the theta cost over the holding period is larger than the gain the catalyst would plausibly deliver. The 0.3% quote-spread row is an equity row and never applies to a contract leg: an option is judged by max(USD 0.05, 5% of mid) only.',
  },
  {
    name: 'stage 5: equity quote-spread row marked equity-only',
    from: 'quote spread (<= 0.3%); largest single new buy order',
    to: 'quote spread on the equity (<= 0.3% - this row never applies to an option contract); largest single new buy order',
  },
  {
    name: 'stage 5: option spread row is the only spread row for a leg',
    from: 'spread (<= max(USD 0.05, 5% of mid)), open interest (>= 1,000)',
    to: 'spread (<= max(USD 0.05, 5% of mid), the only spread row for a contract leg), open interest (>= 1,000)',
  },
  {
    name: 'hard rules: option spread precedence',
    from: 'open interest at least 1,000; spread at or under max(USD 0.05, 5% of mid); premium at or under USD 5,000 per name',
    to: 'open interest at least 1,000; spread at or under max(USD 0.05, 5% of mid), which is the only spread test for a contract leg - the 0.3% equity quote row never applies to an option; premium at or under USD 5,000 per name',
  },
  {
    name: 'hard rules: never call account_*',
    from: '- Tool path: the account_* MCP tools may return Unauthorized or Forbidden on this paper account - any 401/403 auth error counts. When they do, use sim_trade_cash_info, sim_trade_position_list and sim_trade_history_order_list for balances, positions and orders, and sim_trade_input_order and sim_trade_cancel_order to trade account 5830038. Never stop a run, and never skip a decision, because the account_* path was refused; the sim_trade_* path is the tool path.',
    to: '- Tool path: use sim_trade_cash_info, sim_trade_position_list and sim_trade_history_order_list for balances, positions and orders, and sim_trade_input_order and sim_trade_cancel_order to trade account 5830038, from the first call of every run. Do not call the account_* tools (account_funds, account_positions, account_trading_info, account_authorized_trd_accs) at all: on this paper account they answer Unauthorized or Forbidden, a refused call is neither evidence nor a reason to stop, and the account_* path is not part of any run. If the sim_trade_* path fails, stop and report the exact error.',
  },
];

let text = src;
for (const edit of edits) {
  const hits = text.split(edit.from).length - 1;
  if (hits !== 1) throw new Error(`"${edit.name}" matched ${hits} times, expected 1`);
  text = text.replace(edit.from, edit.to);
  console.log(`applied: ${edit.name} (${edit.to.length - edit.from.length >= 0 ? '+' : ''}${edit.to.length - edit.from.length} chars)`);
}

const out = resolve(root, 'data/prompt/v18-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);

if (process.argv.includes('--agents')) {
  const agentsPath = resolve(root, 'AGENTS.md');
  let agents = readFileSync(agentsPath, 'utf8');
  for (const edit of edits) {
    const hits = agents.split(edit.from).length - 1;
    if (hits !== 1) throw new Error(`AGENTS.md: "${edit.name}" matched ${hits} times, expected 1`);
    agents = agents.replace(edit.from, edit.to);
  }
  writeFileSync(agentsPath, agents);
  console.log('AGENTS.md system block synced to v18');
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
