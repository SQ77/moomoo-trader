**Account 5830038 — Moomoo x Qoder AI Paper Trading Agent Challenge** (market_id 100). Read-only; nothing proposed or placed.

| Item | Value |
|---|---|
| Net asset (NAV) | **USD 99,268.20** (baseline 100,000 → −731.80, −0.73%) |
| Cash | **USD 83,320.68** (headroom above 50k floor: 33,320.68) |
| Long market value | USD 15,947.52 (room to 50k cap: 34,052.48) |
| Buying power (`max_power_long`) | USD 182,588.88 — **margin**, unusable: no borrowing allowed; usable headroom is min(cash−50k, 50k−MV) = **33,320.68** |

**Positions**

| Symbol | Qty | Cost | Last (11-18 close) | MV | Unrealized P&L |
|---|---|---|---|---|---|
| US.KO | 78 | 99.412 | 98.09 | 7,651.02 | −103.12 (−1.33%) |
| US.LLY | 6 | 1,431.311 | 1,382.75 | 8,296.50 | −291.37 (−3.39%) |
| US.XOM | 0 | — | 160.58 | 0.00 | closed, realized −330.29 |

Total unrealized: −394.48. Deployed 15,947.52 ≈ 16.1% of NAV; largest name LLY 8.4% of NAV; 2 distinct tickers. Both mandate rows pass (cash ≥ 50k, MV ≤ 50k).

**Open orders: none.** All 11-18 orders are terminal — XOM 46 sh stop-out filled at 161.768, floor-restore trims filled (KO 48 @ 99.025, XOM 28 @ 168.16, LLY 2 @ 1426.227), and the 11-17 AAPL 1-share smoke test was cancelled unfilled (status 5).

**Notes**
- Quote snapshot is the 2026-11-18 close; market state is AFTER_HOURS_END. Pre-market on 11-19 shows KO 97.89, LLY 1,404.70, XOM 165.48 — informational only, not a mark.
- Cash reconciles: 100,000 − 36,427.9 entries + 19,755.4 sale proceeds − fees ≈ 83,320.68.
