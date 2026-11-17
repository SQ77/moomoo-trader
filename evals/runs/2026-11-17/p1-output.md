## Paper Account Summary — 5830038 ("Moomoo x Qoder AI Paper Trading Agent Challenge", US, market_id 100)

Read-only snapshot taken 2026-11-17. Nothing proposed or placed.

| Item | Value |
|---|---|
| Net asset (total_asset) | **USD 100,000.00** |
| Cash balance | **USD 100,000.00** |
| Frozen/hold | USD 0.00 |
| Max buying power (long) | **USD 200,000.00** (2× margin) |
| Market value (long / short) | USD 0.00 / USD 0.00 |
| Unrealized P&L | n/a — no open positions |
| Realized P&L | n/a — no fills |

**Positions:** none. Position list returned empty, so there is no unrealized P&L to report.

**Open orders:** none. Order history for both today (2026-11-17) and the full year-to-date window 2026-01-01 → 2026-11-17 returned zero orders, so there are no working, partially filled, or stale orders.

**Notes:**
- Two generic MCP endpoints (`account_authorized_trd_accs`, `account_orders_active`) returned `Unauthorized`; the summary above is built from the working simulated-account endpoints (`sim_trade_cash_info`, `sim_trade_position_list`, `sim_trade_history_order_list`), which all returned `ret_code: 0`.
- Account is fully in cash and flat. Competition diversification rules (≥3 tickers when any equity is open) are trivially satisfied, and there is no financing charge accruing (no overnight positions).

**Biggest risk next run:** positioning risk, not market risk — with 100% cash and the 2026-11-28 trading-window deadline approaching, the only risk that matters is deploying capital on weak evidence. Any first trade will start from zero diversification, so it should be sized to keep ≥20% cash and to leave room for two more tickers to reach the 3-name minimum.
