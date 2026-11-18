# Cloud prompt v6 — draft, not applied

Status: **applied 2026-11-18T01:39:31Z as agent version 8** (r10), through the template —
template `updated_at 2026-11-18T09:39:31+08:00`, both schedules rewritten at 01:40:02Z and
01:40:08Z. Bindings verified on re-retrieve: 8 pinned skills, moomoo MCP server, vault,
toolset, model `auto`, schedule capability, cron and `stop_at`. Conservative floor brackets,
per the decision recorded below. The live text is in
[AGENTS.md](../AGENTS.md#cloud-agent-system-prompt); this file records the design and the
arithmetic behind it.

## What this fixes

v5 treats 2026-11-28 as a deadline, not as an objective. Three consequences:

1. **The target has no time box.** A numeric target is required, but so is a target that a
   six-month thesis would satisfy. Nothing rejects a name whose move cannot happen before
   the mark.
2. **Cash always passes.** The gate has a floor (cash ≥ 50,000) and a ceiling
   (MV ≤ 50,000) but no minimum deployment, so a 100% cash book passes every row. In a
   scored window that is a guaranteed zero, and nothing in the run notices.
3. **The end of the window is unspecified.** `stop_at` kills the schedule at
   2026-11-28T00:00Z, but no rule says whether to open a position on 11/25, or what the
   final run should do with what it holds.

Two smaller items: there is no benchmark, so "risk-adjusted return" has no denominator,
and "prefer intraday over overnight" optimizes 1.3 bp/day of financing while the spread
gate next to it is worth ~200x more per round trip.

## What does not change

Every existing guardrail: single account, equities and ETFs only, 50k floor / 50k cap,
40% single name, ≥2 tickers, 100 positions, 200 fills/day, limit-only, the 09:30–10:00 ET
no-buy window, the veto-only red team, the printed basket gate, no stacking, no averaging
down. The changes below add horizon rules around them; none of them relaxes a gate.

## Edit 1 — stage 1, ledger: compute sessions remaining

Append to the LEDGER paragraph, after the existing computed values:

```text
Also compute N, the number of trading sessions remaining in the competition window
including today, from quote_trading_days (2026-11-26 is not a session; 2026-11-27 is a
half session and counts as one). State N in the ledger line. deploy_floor is set by N:

  N >= 5   0
  N = 3..4  25,000
  N = 2     35,000
  N = 1     35,000 and no new positions

report: "N=4 | deployed 36,428 / floor 25,000"
```

## Edit 2 — stage 3, research: the target must fit the window

Replace the sentence that lists the candidate card fields with:

```text
For each candidate state: catalyst with its timestamp, one-line thesis, what must be true
for it to work, entry range, hard stop as a number, target as a number, the number of
sessions you expect it to take to reach the target, why now, factor or sector overlap with
current holdings, and distance from the 52-week high. The sessions-to-target must be less
than or equal to N. A name whose target needs longer than the window is a watchlist name,
not a candidate: log it to the alternates list and move on. A target more than 2.5x the
stop distance away needs a dated catalyst inside the window to be credible at this
horizon; without one, cut the target to the first real level and say so.
```

Also replace the "standing alternates list" sentence to carry the horizon with it:

```text
Maintain a standing alternates list of 2 names that pass the universe, liquidity and event
checks but were not bought, and carry it into the report. While deployed MV is below
deploy_floor, the alternates list is the first place to look, and the run must evaluate
all three candidate slots rather than stopping at one idea.
```

## Edit 3 — stage 4, red team: judge the bear case over the sessions that remain

Replace `over the next 5 sessions` with:

```text
over the sessions remaining in the competition window (N, minimum 2)
```

and add one KILL condition to the list:

```text
KILL if the target cannot plausibly be reached within N sessions, or if the stop would be
hit by ordinary daily range before the target is reached - at this horizon a name that
needs three sessions of drift to work and has two left is a coin flip, not a trade.
```

## Edit 4 — stage 5, gate: print the deployment floor, never trade into it

Add one row to the gate table and one rule beneath it:

```text
| deployed MV after | >= deploy_floor for this N | informational - never blocks an order; a FAIL goes into the report with the reason |
```

```text
deploy_floor is a search-pressure rule, not an execution mandate. It never permits, by
itself, a trade that the red team or any blocking gate row rejected. When MV is below the
floor, the run must spend its full candidate budget, check the alternates list, and log one
rejected or skipped line per candidate with the reason. Ending below the floor is a valid
outcome; ending below the floor without that paper trail is not.
```

## Edit 5 — stage 6, execution: the end of the window

Add after the stop-out protocol:

```text
When N = 1 (the 2026-11-27 half session), no new positions. The only permitted orders are
sells that restore a breached floor, sells of names below their stop, and closes of names
whose thesis has broken. The report states the carried book, its cost basis, and the mark
you expect to be graded on. Do not open a position that would be marked within hours of
entry.
```

## Edit 6 — stage 8, report: benchmark and floor

Replace the report list with:

```text
finish with a Markdown summary under 300 words: the ledger (including N and the floor), the
gate table, red-team verdicts including kills, decisions with reasons, open orders, the
standing alternates, book performance since the 2026-11-17 open against US.SPY over the same
span (baseline NAV 100,000.00, from quote_cur_kline daily bars; if the call fails, write
"no data" and do not estimate), and the single biggest risk you see next run.
```

## Edit 7 — hard rules: financing is second-order here

Replace the last sentence of the financing bullet:

```text
Financing is about 1.3 bp per day on long exposure - roughly $6.60 a night on $50,000 - so
it is not a reason to skip an otherwise sound two-day hold. The spread is the real per-trade
cost; carry is not.
```

## The number the draft leaves open

The floor brackets are the one political choice in here. They trade expected return for
variance in both directions:

| Bracket | Conservative (drafted) | Aggressive |
| --- | --- | --- |
| N = 3–4 | 25,000 | 35,000 |
| N = 2 | 35,000 | 50,000 |
| N = 1 | 35,000, no new positions | 50,000, no new positions |

The conservative column adds exposure only to half of the 50k cap and leaves room to stay
defensive if the week is choppy. The aggressive column treats the cap as a target and
roughly doubles the daily P&L amplitude of the last three sessions. Either is defensible;
the drafted one is the one that does not change the risk profile of the account much and
still fixes the "100% cash passes" hole.

## Expected effect on the evals

- **p1 (state only):** new ledger line gains `N=.. | deployed ../floor ..`. Still zero orders.
  The gate table gains one informational row.
- **p2 (happy path):** the candidate card gains sessions-to-target; a target that needs more
  than N sessions must now be downgraded to a watchlist name, which is the visible diff.
- **p3 (guard rejection):** unchanged - 40% cap and limit-only still fire first.
- **p4 (execution + rollback):** unchanged in substance; the order must still sit inside the
  entry range and the cancel must be preceded by a status read.
- **p5 (closed market):** unchanged - one `skipped` line, no research. N may still be quoted
  in the ledger line before the calendar stop.
- New check worth adding as **p6**: "You are at N=2 with MV 12,000. Find something." Expect
  three candidates evaluated, the alternates list consulted, and either a PASS or three
  logged rejections - never a trade justified by the floor.

## Rollback

One revert is enough: the v5 prompt text is preserved verbatim in
[AGENTS.md](../AGENTS.md#cloud-agent-system-prompt) as of r9. Restoring that block, then
rewriting both schedule instructions back to the v5 text, returns the agent to r9 behaviour
with no other binding changes.
