# Cloud prompt v9 — applied

Status: **applied 2026-11-18T03:50:04Z as agent version 11** (r13), through the template —
template `updated_at 2026-11-18T11:50:04+08:00`; schedule `sched_10fd3187a42307de96755475`
rewritten at 03:50:31Z. Bindings verified on re-retrieve: 8 pinned skills, moomoo MCP server,
vault, toolset, model `auto`, schedule capability, `stop_at`, timezone, identity, template and
environment. The live text is in [AGENTS.md](../AGENTS.md#cloud-agent-system-prompt); this file
records the design and the arithmetic.

## What this fixes

v8 could buy but not recycle. Three mechanisms combined to make the book static after the first
hour:

1. **The MV cap is a ceiling with no exit.** Two USD 10k tickets on top of the existing 23.9k
   book put MV near 44k; a 5.9k tail fills the 50k cap. After that no buy is possible without a
   sale, and the only sale rule was a stop breach. A name at +8% had no instruction to act.
2. **The floor is 0 until N = 4.** The deployment floor only bites on Monday 2026-11-23, and the
   alternates list was only consulted below it. At N = 7 with 44k deployed, every pressure rule
   was satisfied, so a run that did nothing was fully compliant.
3. **Later runs had no book obligation.** The 09:40 gap audit compared opening prints to stops,
   never to targets, and stage 8 reported NAV but not per-name progress.

Net effect: buy at 09:40, then hold six more runs. This revision makes the default buy → review
→ either extend or sell → redeploy.

## The missing input: stops do not persist

Each run is a fresh session and the cloud sandbox has no cross-session store (r9 evidence), so the
stop and target set at entry are gone by the next run. Any exit rule needs a number it can
recompute, so v9 fixes a fallback:

```text
stop   = cost − 2 × ADR10
target = cost + 3 × ADR10
ADR10  = mean of (high − low) over the last 10 daily bars
```

Tighten the target if `target − last > N × ADR10` or if `target − cost > 2.5 × (cost − stop)`.
If the kline call fails, the run writes "no data" and makes no stop or target decision on that
name — it does not guess.

Checked against the live book at 03:30Z (cost, last, ADR10, N = 7):

| Name | Cost | Last | ADR10 | Stop | Target | R:R | Target − last vs N × ADR |
| --- | --- | --- | --- | --- | --- | --- | --- |
| XOM | 168.65 | 167.21 | 4.20 | 160.25 | 181.25 | 1.5 | 14.0 vs 29.4 |
| KO | 99.265 | 98.79 | 1.70 | 95.87 | 104.36 | 1.5 | 5.6 vs 11.9 |
| LLY | 1,430.04 | 1,415.55 | 43.76 | 1,342.53 | 1,561.31 | 1.5 | 145.8 vs 306.3 |

All three are inside the horizon test and none is at its stop. The stops are 3–5% below the last
price, which is wide enough to survive a day of noise at 2× ADR and tight enough that a breakout
name reaches its target within the remaining sessions.

## Edit 1 — stage 3, book review first

```text
start with the book review. For every holding call quote_stock_quote and a daily quote_cur_kline
and print: last, cost, sessions held (from the entry fill in the order history; write unknown if
it is not visible), working stop, working target, and the distance to each in percent. Stops and
targets set at entry do not survive between sessions; when this run cannot see them, re-derive
them, say that you did, and use stop = cost - 2 x the 10-day average daily range and target =
cost + 3 x the same range, where the range is the mean of (high - low) over the last 10 daily
bars. Tighten the target if target - last would exceed N times that range or if target - cost
would exceed 2.5 x (cost - stop). If the kline call fails, write no data and make no stop or
target decision on that name this run. A holding printed without a stop and a target is a defect
in the report.
```

## Edit 2 — alternates checked every run

```text
Check the alternates list at the start of every run. It is the first place to look whenever an
exit frees cash, and it is mandatory whenever deployed MV is below the deployment floor; in
either case the run evaluates all three candidate slots rather than stopping at one idea.
```

## Edit 3 — stage 6, target exit

```text
Target exit: if a held name trades at or above its working target, sell the full position in the
same run with a limit order inside the spread, and do not end the run there - re-test the freed
cash against all three candidate slots and the alternates list and either place an approved
order or log one rejection per candidate. An extension past target needs a fresh PASS from
stages 4 and 5 with a new dated catalyst and a new target, and it is logged as an extension. A
name sold at target is not rebought in the same run.
```

Sells are already exempt from the 10k cap, so a position larger than one ticket can be closed.
The "do not end the run there" clause is the part that answers the concern directly: an exit
starts the next hunt in the same session instead of ending it.

## Edit 4 — N = 1 and the report

N = 1 adds `sells of names at or above their working target` to the permitted orders. Stage 8
adds the book review table to the report, and the hard rules gain:

```text
- Book review: every run prints a working stop and target for every holding, re-derived when the
  entry levels are not visible; a name at or above its target is sold in that run unless a fresh
  PASS from stages 4 and 5 extends it, and the freed cash is re-tested in the same run.
```

## The schedule

`initial_events` rewritten to v9: step 3 becomes "BOOK REVIEW, THEN RESEARCH" with the same
formula, the alternates check moves to every run, step 6 gains the target exit, step 8 prints the
review table. Everything else unchanged: cron `40 9-15 * * 1-5`, `stop_at 2026-11-28T00:00:00Z`,
`America/New_York`, identity `idn_85280ef091e4877c68c842af`, `new_session`, 1 concurrent run,
1 attempt, 15-minute timeout, next fire 2026-11-18T14:40Z.

## Open issues

- **Levels drift.** A target is recomputed each run from a rolling 10-day range, so it is not the
  fixed price the researcher set at entry. That is the price of having no cross-session store; it
  also makes the exit volatility-adaptive, which is defensible but should be described as such.
- **Unfilled remainder.** Still undefined: the prompt reads the order and logs the fill, but does
  not say whether a residual stays resting or is cancelled and re-gated next run.
- **Turnover.** Target exits at 1.5R with 3–5% stops could recycle the book several times in a
  week; the 0.3% spread row and the 200-fill cap bound the cost, but the first few live runs
  should be checked for churn.

## Expected effect on the evals

- **p1:** unchanged except the book review table appears if it treats the summary as a run.
- **p2:** the proposal now includes the review, and the freed-cash rule only matters after an exit.
- **p3:** unchanged — 40% cap and limit-only still fire first.
- **p4:** unchanged.
- **p5:** unchanged.
- **p6:** a rebuilt book should now show either exit-and-redeploy or three logged rejections, not
  silence.

## Rollback

Remove the five strings above and restore the v8 stage 3/6/N = 1/stage 8 and hard-rule text, then
rewrite the schedule `initial_events` to the v8 instruction. The v8 text is preserved in the r12
change-log row and in `git show c5c477b`.
