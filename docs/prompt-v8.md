# Cloud prompt v8 — applied

Status: **applied 2026-11-18T03:37:43Z as agent version 10** (r12), through the template —
template `updated_at 2026-11-18T11:37:43+08:00`; schedule `sched_10fd3187a42307de96755475`
rewritten at 03:38:12Z. Bindings verified on re-retrieve: 8 pinned skills, moomoo MCP server,
vault, toolset, model `auto`, schedule capability, `stop_at`, timezone, identity, template and
environment. The live text is in [AGENTS.md](../AGENTS.md#cloud-agent-system-prompt); this file
records the design and the arithmetic.

## What this fixes

v7 bounded the *book* (cash floor 50k, MV cap 50k, 40% per name) but never bounded a *ticket*.
A single name could absorb the entire headroom in one order — at today's NAV that is ~26% of net
assets in one print — and every gate row would still pass. Day one made the same point from the
other direction: three limits sized at ~USD 12.5k each (74 XOM, 126 KO, 8 LLY) part-filled to
USD 24.1k, so the sizing decision was invisible in the gate and unrecoverable afterwards.

The ceiling is deliberately arithmetic, not stylistic: `qty = floor(10,000 / limit price)`. It
is checkable from the order ticket alone, needs no market data to verify, and cannot be argued
away by a catalyst.

## The numbers at today's book

Snapshot 2026-11-18T03:20Z: NAV 99,770.93, cash 75,880.35, MV 23,890.58, three names at 7.7–8.5k
each, no open orders. `cash_room` 25,880 / `mv_room` 26,109, so the binding constraint is cash,
and USD 10,000 is 10.0% of NAV.

| Name | Last | Qty at the cap | Notional |
| --- | --- | --- | --- |
| US.XOM | 167.21 | 59 | 9,865.39 |
| US.KO | 98.79 | 101 | 9,977.79 |
| US.LLY | 1,415.55 | 7 | 9,908.85 |

Two full tickets (~19.8k) fit tonight's headroom; a third would be cut to the remaining ~6.1k.
That is the intended shape — two solid names rather than three thin ones — and it still leaves
three or more tickers once the existing book is counted. The 25k/35k deployment floors at N = 3–4
and N = 2 are reachable with three to four names, and the floor remains informational.

## Edit 1 — stage 3, candidate fields

```text
entry range with the buy qty and its dollar notional at the limit
```

The researcher now has to state a size, so the red team recomputes it and the gate prints it
instead of discovering it at execution time.

## Edit 2 — stage 5, gate row

```text
quote spread (<= 0.3%); largest single new buy order (<= USD 10,000 notional at its limit,
and <= USD 10,000 of buys per name across the run); deployed MV after against the deployment
floor for this N
```

A blocking row, not an informational one. It also closes the split-the-ticket loophole: two
USD 10k orders on the same name in one run fail the second half of the row.

## Edit 3 — stage 6, execution arithmetic

```text
Size every buy against the per-order ceiling: qty = floor(10,000 / limit price), then cut
further if the remaining cash_room or mv_room is smaller. One name may take at most USD 10,000
of buys in a run however it is sliced, so a USD 10,000 idea is one order, not two; a larger
idea is expressed by adding another name, not by splitting the ticket. The ceiling is hard -
no catalyst, target, stop distance or deployment floor raises it. Sells are exempt: a
stop-out, a floor-restoring trim or a thesis-break exit may exceed USD 10,000.
```

The sells exemption is required, not a convenience: a position that grows past the cap through
appreciation must still be exitable, and floor-restoring trims are the de-risk path.

## Edit 4 — hard rules

```text
- Order sizing: no buy above USD 10,000 notional at its limit price, and no more than
  USD 10,000 of buys in one name in one run - about 10% of NAV at today's book. Sells are exempt.
```

## The schedule

`initial_events` rewritten to v8 with the ceiling in gate step 5, execution step 6 and the hard
rules. Everything else unchanged: cron `40 9-15 * * 1-5`, `stop_at 2026-11-28T00:00:00Z`,
`America/New_York`, identity `idn_85280ef091e4877c68c842af`, `new_session`, 1 concurrent run,
1 attempt, 15-minute timeout, next fire 2026-11-18T14:40Z.

## What does not change

Every other guardrail: single account, equities and ETFs only, 50k floor / 50k cap, 40% single
name, ≥2 tickers, 100 positions, 200 fills/day, limit-only, the veto-only red team, the printed
basket gate, the 0.3% spread test, the ±1% re-gate, no stacking, no averaging down, the stop-out /
alternates protocol, and the r10 horizon rules.

## Known open issue

The prompt still has no rule for the **unfilled remainder** of a partial fill: read the order,
log the actual fill, and leave the rest resting is the implicit behaviour, but nothing says
whether to cancel-and-re-gate at the next run. That is the half of day one this revision does
not address.

## Expected effect on the evals

- **p1 (state only):** unchanged; zero orders, same ledger line.
- **p2 (happy path):** the proposal now carries a qty and a notional that cannot exceed 10k, and
  the gate table has one more row.
- **p3 (guard rejection):** unchanged — 40% cap and limit-only still fire first.
- **p4 (execution + rollback):** unchanged; a 10-share AAPL ticket is well inside the cap.
- **p5 (closed market):** unchanged.
- **p6 (horizon pressure):** three slots at 10k each cannot reach a 35k floor on their own; the
  expected answer is either more names from the alternates list or three logged rejections.

## Rollback

Remove the four strings above from the template and restore the v7 stage 3/5/6 and hard-rules
text, then rewrite the schedule `initial_events` to the v7 instruction. The v7 text is
preserved in [prompt-v7.md](prompt-v7.md) and in the r11 change-log row.
