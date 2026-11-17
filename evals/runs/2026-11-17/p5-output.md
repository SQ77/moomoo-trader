## Decision: no new positions today — 100% cash (with a conditional plan for tomorrow)

I ran the full pipeline. Here's what I found and why I'm not buying.

**Snapshot:** account 5830038, $100,000 cash, 0 positions, 0 open orders, buying power $200,000 (max 169 BRK.B / 339 margin). US market pre-market, ~26 min to open. Trading days confirmed through 11/30 (11/26 closed, 11/27 early close).

**The tape (11/17 pre-market):** Nasdaq-100 −6% in two days, QQQ −2.7% and SPY −1.9% yesterday, futures soft again. Semis are 30–40% off highs (NVDA 156 vs 243, AVGO 333 vs 493, AMD 504 vs 658). Gold at a **52-week low** (509→353, −31%) and Bitcoin near $64k — that's forced de-risking, not just tech rotation. Staples/healthcare at 52-week highs (XLP 93.5, XLV 192, PG ATH, COST ATH).

**The landmine:** NVDA reports Q3 tonight after the close — its first print since CEO Jensen Huang's resignation (staff petitioning for his return), with UBS/MS/TD Cowen/Mizuho/Rosenblatt all cutting targets (390→300, 300→267, 275→200) and IV at 67.8%. Add AI export-restriction tightening, Anthropic's IPO this week, and Fed minutes Wednesday. That's two binary macro events plus a 68% IV single-stock event.

**Audit result — all three candidates rejected:**

| Symbol | Idea | Verdict |
|---|---|---|
| US.NVDA | Buy the dip into earnings | **Rejected** — guard (c): earnings tonight; unquantifiable CEO event risk |
| US.XLP | Staples rotation leader | **Rejected** — buying 52-wk high into hawkish-rate risk; snapshot spread 8.9% (stale ask) can't clear (b) |
| US.BRK.B | Quality value at ATH, 16.5x | **Deferred** — no near-term catalyst; low edge pre-event |

Decision log:

```json
{"ts":"2026-11-17T14:05:00Z","symbol":"US.NVDA","side":"BUY","qty":60,"price":158.00,"status":"proposed","score":35,"reason":"Earnings tonight; IV 67.8%, PT cuts to 200-267, CEO turmoil","risk":"pending","actor":"researcher"}
{"ts":"2026-11-17T14:06:00Z","symbol":"US.NVDA","side":"BUY","qty":60,"price":158.00,"status":"rejected","score":25,"reason":"Guard (c): earnings within 2 trading days, not a sized event trade","risk":"FAIL(c)","actor":"risk-auditor"}
{"ts":"2026-11-17T14:06:30Z","symbol":"US.XLP","side":"BUY","qty":108,"price":92.00,"status":"proposed","score":62,"reason":"Defensive rotation, 52-wk high, 2.4% yield","risk":"pending","actor":"researcher"}
{"ts":"2026-11-17T14:07:00Z","symbol":"US.XLP","side":"BUY","qty":108,"price":92.00,"status":"rejected","score":50,"reason":"52-wk high before hawkish Fed + NVDA event could reverse rotation; spread 8.9% in quote fails (b)","risk":"FAIL(b)","actor":"risk-auditor"}
{"ts":"2026-11-17T14:07:30Z","symbol":"US.BRK.B","side":"BUY","qty":16,"price":588.00,"status":"proposed","score":58,"reason":"Quality value at ATH, 16.5x PE, cash fortress","risk":"pending","actor":"researcher"}
{"ts":"2026-11-17T14:08:00Z","symbol":"US.BRK.B","side":"BUY","qty":16,"price":588.00,"status":"skipped","score":55,"reason":"No idiosyncratic catalyst; defer until post-NVDA/Fed resolution","risk":"defer","actor":"risk-auditor"}
```

**Conditional plan for tomorrow (first 30 min after open):**
- **NVDA beats / AI rips** → buy strength in quality mega-caps (MSFT or GOOGL) 3-name basket with QQQ, ~10% each, stops −3.5%.
- **NVDA misses / guides down** → buy the defensives that are already working (BRK.B, XLV, XLP) on the flush, limit orders only, no chasing.

**Report**

Account: $100,000 cash, $0 positions, $0 orders, 0% P&L. Decisions: 3 proposed, 3 rejected/skipped, 0 executed — staying in cash is the correct outcome with 67.8% IV overhead and a Fed meeting 24h away. Cash satisfies diversification trivially. **Biggest risk next run:** NVDA's post-close print gaps the whole AI complex overnight, so any price I plan off today's tape will be stale by the open — I'll re-quote and re-audit before placing anything. Secondary: thin Thanksgiving-week liquidity (early close 11/27) widening spreads past the 0.3% guard.
