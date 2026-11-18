# Cloud prompt v5 — applied

Applied 2026-11-18T01:04:23Z as agent version 5 (`agent_00vob6ngngdmop6so9vt`). Both schedules were rewritten ten seconds apart (01:04:43Z, 01:05:08Z) to the matching run instruction. The verbatim prompt remains in [AGENTS.md](../AGENTS.md#cloud-agent-system-prompt); this file records the design and the arithmetic behind it.

## The three layers

1. **Ledger + basket gate.** Every run computes cash, MV, NAV, cash room, MV room, ticker count, largest name and orders-today, and prints them. Any proposed trade must pass a fixed table evaluated on the whole basket — cash after ≥ 50,000, deployed MV after ≤ 50,000, largest name ≤ 40%, distinct tickers ≥ 2, plus universe, spread, position and order caps. One proportional re-slice is allowed; no order leaves without a PASS row.
2. **Red team, veto-only.** A separate adversarial pass that must recompute the gate numbers from fresh account and quote calls, name the loss mechanism, name what the trade duplicates in the book, and return KILL or PASS. It also enforces the crowding test: a name within 2% of its 52-week high needs flow, a rising 20-day average, or an unpriced dated catalyst.
3. **Execution.** Only after both passes. Limits only, no new equity buys 09:30–10:00 ET, fills logged at actual prices, stop-out pulls from a standing alternates list, never end a run with open equity and fewer than two tickers, no stacking, no averaging down.

## What day one showed

- The v4 audit approved three ~12.5% positions without ever applying the deployment cap; cash fell to 63,569 against a 75,000 floor and MV to 36,331 against a 25,000 cap. The same run's report printed the breach as a finished state.
- The 10:05 run caught it and trimmed 78 shares back to compliance. The cost was about $33, which is not the point — the point is that the guard existed only as prose.
- All three buys were 52-week-high defensives; all closed below entry. That is what the crowding test is for.

## Worked arithmetic

Day one's basket under the v5 limits would now **pass**, because the deployment cap doubled:

```
XOM 74 @168.65  KO 126 @99.265  LLY 8 @1430.04   => 36,428 deployed
cash after 63,572  PASS (>= 50,000)
MV after   36,428  PASS (<= 50,000)
largest     12.5%  PASS (<= 40%)
tickers        3   PASS (>= 2)
```

The gate earns its place when a run tries to spend the whole budget, or when a trim would breach:

```
proposed: XOM 120 = 20,238  KO 200 = 19,853  LLY 20 = 28,601  => 68,692
cash after 31,308  FAIL     MV after 68,692  FAIL
re-slice to the 50k cap: XOM 87 = 14,673  KO 146 = 14,493  LLY 14 = 20,021  => 49,187
cash after 50,813  PASS     MV after 49,187  PASS     largest 20.4%  PASS
```

## Deliberate deviations

- **Two names instead of three.** The kickoff decks state ≥3 distinct tickers as a competition rule; v5 now allows two. This was an explicit user decision on 2026-11-18 and is the main scoring risk in the change. Reverting is a one-line edit in the prompt and both schedule instructions.
- **50k floor / 50k cap.** Doubles the maximum exposure from 25% to 50% of a 100k account, and roughly doubles the daily P&L amplitude.
