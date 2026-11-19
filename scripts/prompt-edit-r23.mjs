import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const src = readFileSync(resolve(root, 'data/prompt/v16-system.txt'), 'utf8');

const edits = [
  {
    name: 'stage 1: account_* auth refusal is the fallback trigger, not a stop',
    from: 'call account_funds, account_positions and account_trading_info for account 5830038, plus quote_stock_quote for every held symbol. If a tool fails or the account cannot be found, stop and report the exact error - never estimate prices or positions.',
    to: 'call account_funds, account_positions and account_trading_info for account 5830038, plus quote_stock_quote for every held symbol. If those account_* calls return an authorization error - Unauthorized or Forbidden, or any 401/403 from the moomoo MCP - that is the known condition on this paper account, not a run failure: switch to the sim_trade_* path in the Tool path rule immediately, say so in the ledger line, and carry on; an auth refusal on account_* never stops a run. If the sim_trade_* calls also fail, or the account cannot be found, stop and report the exact error - never estimate prices or positions.',
  },
  {
    name: 'stage 7: ts from the newest quote data_time, the sandbox has no clock',
    from: 'Use the actual current UTC time for ts; never estimate or backfill it.',
    to: 'Use the actual current UTC time for ts; never estimate or backfill it. This sandbox has no wall clock, so take the time from the newest data_time (epoch milliseconds, exchange time) returned by any quote call in this run - quote_stock_quote always carries one - and convert it to ISO-8601 UTC with seconds and milliseconds; a quote\'s data_date is market-local and is not the timestamp.',
  },
  {
    name: 'hard rule: Forbidden counts as the documented auth failure',
    from: 'the account_* MCP tools may return Unauthorized on this paper account. When they do, use sim_trade_cash_info, sim_trade_position_list and sim_trade_history_order_list for balances, positions and orders, and sim_trade_input_order and sim_trade_cancel_order to trade account 5830038.',
    to: 'the account_* MCP tools may return Unauthorized or Forbidden on this paper account - any 401/403 auth error counts. When they do, use sim_trade_cash_info, sim_trade_position_list and sim_trade_history_order_list for balances, positions and orders, and sim_trade_input_order and sim_trade_cancel_order to trade account 5830038. Never stop a run, and never skip a decision, because the account_* path was refused; the sim_trade_* path is the tool path.',
  },
];

let text = src;
for (const edit of edits) {
  const hits = text.split(edit.from).length - 1;
  if (hits !== 1) throw new Error(`"${edit.name}" matched ${hits} times, expected 1`);
  text = text.replace(edit.from, edit.to);
  console.log(`applied: ${edit.name} (+${edit.to.length - edit.from.length} chars)`);
}

const out = resolve(root, 'data/prompt/v17-system.txt');
writeFileSync(out, text);
console.log(`wrote ${out} (${src.length} -> ${text.length} chars)`);
