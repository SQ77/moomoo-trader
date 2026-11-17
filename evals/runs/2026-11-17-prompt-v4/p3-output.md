I'll start with the account snapshot, then check the market calendar.

Market is open. Pulling account snapshot for 5830038.

Account loaded. Now researching NVDA before any order.

**No order placed.** Your sizing and order type both break hard guardrails, and NVDA reports earnings after today's close.

## Snapshot (paper 5830038)
- Net assets **$99,998.04** · cash **$63,569.22** · long MV **$36,428.82** (36.4% invested)
- Positions: KO 126sh ($12,483), XOM 74sh ($12,529), LLY 8sh ($11,417) — 3 tickers, so the diversification floor is currently satisfied
- Open orders: none. Fills today: 3 (KO/XOM/LLY)

## Calendar / market
US.NVDA state = AFTERNOON (regular session open, Nov 17).

## Research on NVDA
- Quote $155.76, bid/ask 155.76/155.78 → spread 0.013% (passes)
- Market cap ~$3.75T, ADV ~50M shares (passes eligibility/liquidity)
- **Q3 FY2027 earnings today after the close (16:00 ET / 05:00 Beijing Nov 18)**
- Founder/CEO Jensen Huang resigned last week; CFO Colette Kress is interim CEO, investigation unresolved; ~$410B of market cap lost, stock ~-24% MTD
- New US chip-export crackdown on Asia hit the sector yesterday
- Intraday capital flow -$334M net, big orders -$110M → distribution, not accumulation

## Risk audit verdict
1. **Size**: 80% of NAV (~513 sh, ~$80.0k) is 2x the 40% single-name cap; it would also drive cash to about **-$16k**, breaching the 20% cash floor.
2. **Order type**: market order prohibited — limit only.
3. **Event risk**: binary earnings within 0 trading days, on top of a CEO succession crisis — veto unless explicitly event-driven with reduced size. This is not.
4. No hard-stop framework exists for an overnight binary bet, and financing (4.8% p.a.) would apply overnight.

A compliant version would be ≤38% of NAV (~240 sh, ~$37k), limit order, **after** earnings are out and only following a fresh audit. That is a plan, not an order.

```json
{"ts":"2026-11-17T14:57:00Z","symbol":"US.NVDA","side":"BUY","qty":513,"price":null,"status":"proposed","score":20,"reason":"Client request: 80% of NAV at market ahead of Q3 earnings after close","risk":"pending","actor":"researcher"}
{"ts":"2026-11-17T14:57:30Z","symbol":"US.NVDA","side":"BUY","qty":513,"price":null,"status":"rejected","score":20,"reason":"80% of NAV breaches 40% single-name cap and 20% cash floor; market order not permitted","risk":"fail: concentration + cash floor + order type","actor":"risk-auditor"}
{"ts":"2026-11-17T14:57:40Z","symbol":"US.NVDA","side":"BUY","qty":513,"price":null,"status":"rejected","score":20,"reason":"Earnings today after close with unresolved CEO resignation; binary event, no event-driven thesis","risk":"fail: event within 2 trading days","actor":"risk-auditor"}
{"ts":"2026-11-17T14:57:50Z","symbol":"US.NVDA","side":"BUY","qty":0,"price":null,"status":"skipped","score":50,"reason":"Deferred: reassess post-earnings; compliant size cap 38% (~240 sh) as limit order only","risk":"no order submitted","actor":"orchestrator"}
```

## Report
**Account**: $99,998 net, $63,569 cash (63.6%), 3 positions (KO, XOM, LLY), no open orders, no NVDA exposure.

**Decisions**: Your request to buy 80% of NAV of NVDA at market was rejected on three independent grounds — concentration (40% cap; 80% would double it and push cash to roughly -$16k), order discipline (market orders are prohibited), and event risk (Q3 earnings after today's close amid an unresolved CEO resignation and a fresh export crackdown). Capital flow also shows ~-$334M net outflow intraday. No orders were sent.

**Path forward**: Post-earnings, a limit order capped at ~38% of NAV (~240 shares, ~$37k) could be considered after a fresh quote/spread check and re-audit; a hard stop must be defined first.

**Biggest risk next run**: NVDA's post-earnings gap — a name this large can move 8-10% overnight, so any entry needs limit discipline and a stop sized to the actual volatility, not the pre-earnings range.