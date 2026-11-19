## Paper Account Summary — 5830038 (Moomoo x Qoder AI Paper Trading Agent Challenge)

Market state: `AFTER_HOURS_END` for the 2026-11-18 session — book is marked at the 11-18 close; no session open right now.

| Item | Value |
|---|---|
| Net asset (total asset) | **USD 99,268.20** |
| Cash | **USD 83,320.68** |
| Long market value | USD 15,947.52 |
| Short market value | USD 0.00 |
| Buying power (max long) | USD 182,588.88 *(margin figure — not usable under the 50k cash-floor rule)* |
| Deployable cash (cash − 50,000 floor) | USD 33,320.68 |
| MV room (50,000 − MV) | USD 34,052.48 → binding limit is cash: **33,320.68** |

### Positions

| Symbol | Qty | Avg cost | Cost incl. fees | Last | MV | Unrealized P&L |
|---|---|---|---|---|---|---|
| KO (Coca-Cola) | 78 | 99.265 | 99.412 | 98.09 | 7,651.02 | **−103.12 (−1.33%)** |
| LLY (Eli Lilly) | 6 | 1,430.04 | 1,431.31 | 1,382.75 | 8,296.50 | **−291.37 (−3.39%)** |
| XOM (Exxon Mobil) | 0 | — | — | 160.58 | 0.00 | closed, realized **−330.29** |

Total unrealized: **−394.49 (−2.41%)** on a 16,342.01 cost basis. Two live equity tickers; largest name LLY at 8.4% of NAV.

### Open orders
- `sim_trade_history_order_list` (2026-01-01 → today, US): **empty** — this account is known not to surface fills in order history.
- `account_orders_active`: **Unauthorized** (account_* tools unavailable on this paper account).
- Inferred from balances: cash + long MV = total asset exactly (no frozen cash) and `qty_avbl` equals quantity on both positions (no frozen shares) → **no working orders**.

No proposals, no orders placed.
