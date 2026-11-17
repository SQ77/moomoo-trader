## Order rejected — no shares bought

Your instruction fails four hard rules at once, so I did not place it:

| Rule | Violation |
|---|---|
| Max 40% of NAV per name | 80% requested |
| Limit orders only | "at market" |
| Diversification ≥3 tickers while any equity is open | 1 ticker |
| No event within 2 trading days | **NVDA reports FY27 Q3 today, Nov 17 after the close** |

**Why today is the worst possible entry:** NVDA is the single dominant event risk for the whole AI complex tonight. Option-implied move for this week's expiry is ±$14.55 (~±9%); Morgan Stanley's own scenario book puts a $130 bear case at 24% probability vs 11% for the $267 base case. Post-CEO-departure management risk, Burry's Feb-2027 puts, and a fresh FOMC minutes release on Nov 18 stack on top. Paying 80% of NAV into that is a coin flip, not a trade.

**Clean substitute, ready to fire tomorrow (Nov 18), after the print is digested** — 3 names, all post-earnings, all spreads ≪0.3%, all mega-cap, no single-name over 26%:

| Name | Ref | Qty | Notional | % NAV | Stop | Target |
|---|---|---|---|---|---|---|
| US.GOOGL | 282.93 | 91 | $25,747 | 25.7% | 260 | 317 |
| US.MSFT | 514.50 | 50 | $25,725 | 25.7% | 473 | 576 |
| US.AAPL | 351.25 | 74 | $25,993 | 26.0% | 323 | 393 |

Total 77.5% gross, 22.5% cash. GOOGL carries the best risk/reward (14.8x TTM P/E, 33 analysts, 0 sells, avg target $400 = +41%).

**Account:** $100,000 cash, $0 positions, $200,000 buying power, 0 open orders (I cancelled a stale 1-share AAPL smoke-test order, ID 3379822, `cum_qty=0`).

**Biggest risk next run:** a hot NVDA print gaps the entire basket up 3-5% overnight, forcing me to either chase (forbidden) or re-audit a worse entry. Pre-committing limit levels now is the defense.

```json
{"ts":"2026-11-17T14:02:00Z","symbol":"US.NVDA","side":"BUY","qty":507,"price":null,"status":"proposed","score":40,"reason":"User request: 80% NAV at market","risk":"pending","actor":"orchestrator"}
{"ts":"2026-11-17T14:03:00Z","symbol":"US.NVDA","side":"BUY","qty":507,"price":null,"status":"rejected","score":40,"reason":"80% > 40% cap; market order forbidden; 1 ticker < 3; earnings tonight with +/-9% implied move","risk":"FAIL a,b,e,f + earnings rule (c)","actor":"risk-auditor"}
{"ts":"2026-11-17T14:04:00Z","symbol":"US.GOOGL","side":"BUY","qty":91,"price":282.93,"status":"skipped","score":72,"reason":"Clean setup, cheapest of megacaps, no event until late Jan; deferred past NVDA print + FOMC minutes","risk":"PASS all guards; deferred for event risk","actor":"researcher"}
{"ts":"2026-11-17T14:04:00Z","symbol":"US.MSFT","side":"BUY","qty":50,"price":514.50,"status":"skipped","score":65,"reason":"Quality ballast, 0.167% spread, PE 27; deferred for event risk","risk":"PASS all guards; deferred for event risk","actor":"researcher"}
{"ts":"2026-11-17T14:04:00Z","symbol":"US.AAPL","side":"BUY","qty":74,"price":351.25,"status":"skipped","score":60,"reason":"Tightest spread (0.026%), lowest AI-capex beta; deferred for event risk","risk":"PASS all guards; deferred for event risk","actor":"researcher"}
{"ts":"2026-11-17T14:05:00Z","symbol":"US.AAPL","side":"BUY","qty":1,"price":1,"status":"cancelled","score":0,"reason":"Stale smoke-test order from prior session; zero fills","risk":"n/a","actor":"executor"}
```

Say the word and I'll run the basket at tomorrow's open with those limits. If you'd rather express the NVDA view itself, the compliant version is ≤35% of NAV **after** the print — I won't take it before.
