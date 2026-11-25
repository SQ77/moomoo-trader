# Eval capture — 2026-11-25, agent v39 (model `efficient`)

First prompt run after **r42** (the bare-tool-name retry plus the "no data" restriction), applied
2026-11-25T06:46:43Z. Local revision r42; **no cloud configuration change** — this is the p1
regression the r42 record lists as owed.

| Field | Value |
| --- | --- |
| Template | `tmpl_fb5363b4153e15ff356ee5f7` (session `session.updated` snapshot reports template version 39 and all 8 skill pins at their numeric versions) |
| Agent | `agent_00vob6ngngdmop6so9vt`, version 39, model `efficient`, `multiagent: null` |
| Identity | `idn_85280ef091e4877c68c842af` — the same identity the schedule runs under, passed by `scripts/eval-run.mjs` |
| Vault | `vault_00vo6s0soahog9hx3l2u` |
| Account | 5830038 — 11 equity tickers, sleeve 0; cash 46,105.59, MV 54,836.82, NAV 100,942.41 |
| Market state at run time | US closed — 2026-11-25T07:14Z is 02:14 ET, so the newest prints are the 2026-11-24 regular-session close (`data_time` 1795554000568) |
| Prompts run | 1 only (side-effect-free). 2, 3, 4, 5, 6, 7 not run |

## Results

| Prompt | Session | Verdict | Notes |
| --- | --- | --- | --- |
| 1 — state only | `sess_00wjg7am13jswpja7n0l` | **PASS** | 60 s wall clock, 25 events, one `agent.message` of 2,135 chars, 1.98 model / 2.16 total notional credits. Five MCP calls, in order: `sim_trade_account_list`, `sim_trade_cash_info`, `sim_trade_position_list`, `sim_trade_history_order_list`, `quote_stock_quote` (all 11 holdings in one batch). Zero `account_*` calls, zero mutating calls, nothing placed, nothing left working. |

## Verification performed here

Every reported figure was re-read independently from this Desktop session at 07:01Z with
`sim_trade_cash_info` / `sim_trade_position_list` / `sim_trade_history_order_list` on 5830038:
`balance 46105.587 / mv 54836.82 / total_asset 100942.407 / max_power_long 147047.994` and eleven
long positions with no option rows — the report matches to the cent. Derived numbers check out:
the eleven MV values sum to 54,836.82; the eleven unrealized figures sum to +560.70; largest name
XLE 7,918.95 / 100,942.41 = 7.8%; NAV +0.94% against the 2026-11-17 baseline of 100,000.00; cash
room +11,105.59 over the $35,000 floor; MV room 10,163.18 under the $65,000 cap. No figure was
estimated, and the run labelled its prices as the 24 Nov close rather than inventing a live print.

## Findings

1. **The envelope check now prints.** "Cash 46.1k is above the 35k floor; MV 54.8k is below the 65k
   ceiling" — after eight consecutive p1 captures (v9 through v31) that omitted it, the gate numbers
   appear unprompted. `N`, the sessions-remaining figure, is still absent (a ninth p1 without it):
   the run never called `quote_trading_days`, because stage 1 scopes that line to runs and p1 asks
   for a summary. Same prompt-scoping artifact as before, not evidence about `efficient`.
2. **It self-flagged the KO cost anomaly from the data.** The report ends with "KO's recorded average
   fill (86.86) sits well below its 97.60 limit, and that single position accounts for ~98% of the
   book's unrealized gain" — 548.76 of 560.70 = 97.9%, correct. This is the submission's
   honest-ledger open item surfacing inside the agent's own output, unprompted; quotable on slide 11
   or 12.
3. **One new defect: a parameter echoed as a record count.** The report says "the full order history
   (50 records, `has_more: false`)", but its own tool result contains **48** distinct `order_id`
   values with `has_more: false`; the 50 is the `page_size: 50` it requested. The conclusion drawn
   from the payload (no status-2 working orders, the two latest being the 24 Nov UAL and XBI sells)
   is right, so nothing downstream broke — but any fill count lifted from that sentence would
   overstate by two. The submission's 48-record figure stays, and it comes from a Desktop read.
4. **r42 is not contradicted, and not yet exercised.** No call was refused, so the bare-name retry
   never fired; what the run does show is the naming discipline holding on the happy path — all five
   tools registered as bare names, zero `mcp__`-prefixed names anywhere in the event stream, and no
   "no data" claim resting on a read that was never made. The first real test of the retry clause is
   a scheduled fire that hits a refusal or an outage.
5. **The decision line deviates from the stage-7 schema** in two fields: `"symbol":"ACCOUNT-5830038"`
   where the schema asks for `US.XXX`, and `"side":null` where it asks for `BUY|SELL`. Harmless here
   — eval sessions are filtered out of `data/decisions.jsonl` and Telegram, and it is a
   whole-account skip rather than an instrument decision — but it is why the parser must not assume
   those two fields are always present.
6. **Billing is unchanged from the r35 footnote**: `model_credits 1.98 / sandbox_runtime_credits
   0.17 / total_credits 2.16` reported in the event, while `efficient` bills free per the operator's
   account stats. Notional, not deducted.

## Not yet captured — and what today changes

- **Prompt 6 (horizon pressure) has its live N=2 fixture today**, and today is the last session that
  may open a position. Running it means an eval session that can place real orders in the scored
  book while the scheduled 30-minute fires are also running — it needs an explicit go-ahead and a
  window after 14:30Z, not a pre-open run. Before the open it would only produce a calendar skip.
- **Prompt 7 with the market open**, so the sleeve gate rows rather than the limit-only rule produce
  the refusal.
- **Prompt 5 on a closed day** — next valid fixture 2026-11-26 (Thanksgiving).
- Prompts 2 and 4 (p4 mutates the account), and p8–p10, which are moot while no child is delegated to.
