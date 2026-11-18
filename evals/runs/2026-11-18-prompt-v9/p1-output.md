**Account 5830038 — Moomoo x Qoder AI Paper Trading Agent Challenge (market_id 100)**

Data as of the 2026-11-17 close (quotes: last print 11-17; market state AFTER_HOURS_END, no live session right now).

| Item | Value |
|---|---|
| Net asset (total_asset) | **USD 99,770.93** |
| Cash (balance) | **USD 75,880.35** |
| Deployed market value | USD 23,890.58 |
| Buying power (max_power_long) | USD 175,651.29 (margin-inclusive — not usable; margin is forbidden) |
| Cash-constrained buying power | USD 75,880.35; headroom above the 50,000 floor = **25,880** |

**Positions**

| Symbol | Qty | Avg entry | Cost basis | Last | MV | Unrealized P&L | % |
|---|---|---|---|---|---|---|---|
| KO (Coca-Cola) | 78 | 99.265 | 7,754.14 | 98.79 | 7,705.62 | −48.52 | −0.63% |
| XOM (Exxon Mobil) | 46 | 168.65 | 7,771.61 | 167.21 | 7,691.66 | −79.95 | −1.03% |
| LLY (Eli Lilly) | 6 | 1,430.04 | 8,587.87 | 1,415.55 | 8,493.30 | −94.57 | −1.10% |

Total unrealized **−USD 223.04** (−0.92% on a 24,113.62 cost basis). All three are underwater modestly; none is near a stop on the 11-17 prints (KO stop 96.40, XOM 162.90, LLY 1,368).

**Open orders: none.** Order history (2026-11-07 → 11-20) shows six filled orders on 11-17 and one cancelled smoke-test AAPL limit; every remaining record is status 4 (filled) or 5 (cancelled). No working orders, nothing frozen.

**Note on the book's shape:** the three buys filled at 10:16–10:17 ET on 11-17 (KO 126, XOM 74, LLY 8), then a same-day trim pass at 11:05 ET cut them to 78 / 46 / 6 to restore the 50k cash floor at a small loss. Current state (cash 75,880 / MV 23,891, 3 tickers, largest name 8.5% of NAV) is compliant, but deployed value sits below the run's deployment floor logic if N ≤ 4 — a sizing item for the next run, not something I'm acting on here.

No proposals, no orders. `account_funds` / `account_positions` returned Unauthorized as expected; figures come from `sim_trade_cash_info`, `sim_trade_position_list`, `sim_trade_history_order_list` and `quote_stock_quote`.
