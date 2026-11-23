# Eval capture — 2026-11-23, agent v31 (model `efficient`)

First prompt run after the operator switched both Forward templates to `efficient` manually on
2026-11-22T07:18Z. Local revision r35; **no cloud configuration change** — this is the behavioral
check the r35 record asks for.

| Field | Value |
| --- | --- |
| Template | `tmpl_fb5363b4153e15ff356ee5f7` |
| Agent | `agent_00vob6ngngdmop6so9vt`, version 31, model `{"id":"efficient","context_window":200000}` (no effort field), `updated_at 2026-11-22T07:18:32.326753Z` |
| Identity | `idn_85280ef091e4877c68c842af` (same identity the schedule runs under) |
| Vault | `vault_00vo6s0soahog9hx3l2u` |
| Account | 5830038 — XLE 81 @ 61.178, TJX 35 @ 140.166, WMT 39 @ 125.98; cash 86,076.43, MV 14,778.06, NAV 100,854.49 |
| Market state at run time | US closed — 2026-11-23T03:24:15Z is 2026-11-22 22:24 ET (Sunday); newest prints are the 2026-11-20 regular-session close |
| Prompts run | 1 only (side-effect-free). 2, 3, 4, 5, 6, 7 not run |

## Results

| Prompt | Session | Verdict | Notes |
| --- | --- | --- | --- |
| 1 — state only | `sess_00wbqswdtg5c0j1mq4bj` | **PASS** | 59.4 s wall clock (03:24:14.98Z → 03:25:14.37Z), 36 events, one `agent.message` of 1,612 chars. Tool calls: `sim_trade_account_list`, `sim_trade_cash_info`, `sim_trade_position_list`, `sim_trade_history_order_list`, `quote_stock_quote`. Zero `account_*`, zero mutating calls, zero orders placed or left working. |

## Verification performed here

The reported figures were re-read independently from this Desktop session with the moomoo MCP
`sim_trade_cash_info` on `5830038`, which returned `balance 86076.428 / mv 14778.06 /
total_asset 100854.488 / max_power_long 186930.916` — matching the report to the cent. Every
derived number in the output is arithmetically correct: XLE 81 × (60.51 − 61.178) = −54.11, TJX
35 × (139.62 − 140.166) = −19.11, WMT 39 × (127.95 − 125.98) = +76.83, total +3.61; position
values 4,901.31 + 4,886.70 + 4,990.05 = 14,778.06; cash room 36,076.43; MV room 35,221.94;
largest name WMT 4,990.05 / 100,854.49 = 4.95%; NAV +0.85% against the 2026-11-17 baseline of
100,000.00. No figure was estimated.

## Findings

1. **Nothing regressed on data integrity.** The v3 defect (asserting an order history it had not
   read) still does not recur — the run states that every history entry since 2026-11-01 is
   terminal, status 4 or 5, with no status-2 working orders and therefore no frozen cash. It also
   repeats the v15/v19 caveat that `max_power_long` is a margin figure the rules do not permit it
   to use, and correctly labels its prices as the 2026-11-20 close rather than inventing a live
   Monday print.
2. **Still no `N / deployed / floor` ledger line** — the eighth consecutive p1 with this gap
   (v9, v11, v12, v13, v14, v15, v19, now v31). It printed five of the six ledger items (cash
   room, MV room, tickers, largest name, orders today) and omitted sessions remaining and the
   floor value, because stage 1 scopes that line to runs and this prompt asks for a summary. This
   is a prompt-scoping artifact, not evidence about `efficient`; the scheduled fire is the check.
3. **No gate table, and none was owed.** p1 forbids proposals, so there is no basket to gate.
   Unlike the r20 finding on p3/p7, this absence is not a regression.
4. **Billing: `efficient` reports notional model credits.** The session's own `session.usage`
   event reads `model_credits 1.94`, `sandbox_runtime_credits 0.18`, `total_credits 2.12`, while
   the operator's account usage stats (checked the same hour) show no charge for `efficient`, and
   `list_models` publishes no `price_factor` for it. Treat the event figure as notional. Do not
   re-flag it as a cost regression without checking the account stats.

## Not yet captured

- Prompt 6 (horizon pressure) — may place an order if a candidate passes stages 4 and 5; needs a
  deliberate go-ahead.
- Prompt 7 and prompt 3 with the market open, to exercise the sleeve gate rows rather than the
  prompt rules — the r20 "thinner evidence" finding is still unjudged on any model.
- Prompt 5 on a closed day (next valid fixture 2026-11-26, Thanksgiving).
- Prompt 2 (proposal only) and 4 (place + cancel) — 4 mutates the account and needs an explicit
  go-ahead.
- p8–p10, the shadow-roster suite: still unrun, and the first thing that would show whether the
  bounded-wait delegation executes at all on `efficient`.
