# Cloud prompt v7 — applied

Status: **applied 2026-11-18T02:56:59Z as agent version 9** (r11), through the template —
template `updated_at 2026-11-18T10:56:59+08:00`; schedule `sched_10fd3187a42307de96755475`
rewritten at 02:57:14Z. Bindings verified on re-retrieve: 8 pinned skills, moomoo MCP server,
vault, toolset, model `auto`, schedule capability, `stop_at`, timezone, identity, template and
environment. The live text is in [AGENTS.md](../AGENTS.md#cloud-agent-system-prompt); this file
records the design and the arithmetic.

## What this fixes

Two schedules were running. The 09:35 one fired twelve minutes before the prompt allowed any
buy, so its whole research budget produced orders that could not be placed; the 30-minute
companion then ran the same pipeline twelve more times a day. Three problems:

1. **The first run of the day was structurally wasted.** The 09:30–10:00 ET clock ban (added in
   r8 for exactly this reason) made the 09:35 run a research-only session at the moment of
   highest information value — the opening gap.
2. **The clock was a bad proxy.** "No buys before 10:00" was standing in for "don't pay the
   chaotic opening spread". It also blocked genuinely liquid names at 09:45 whose books were
   already tight, and it did nothing about a wide spread at 11:20.
3. **Thirteen runs is a lot of credit for a strategy that changes nothing on most runs.** Each
   run is a fresh 15-minute session (~3.7 credits on the observed runs). Halving the cadence
   halves the burn without removing any decision, because a no-op run and a no-op thirty
   minutes later are the same decision.

## Why one schedule means hourly, not 09:40-then-every-30

A cron line is a cartesian product of its fields. `10,40 9-15 * * 1-5` produces 09:10 and
09:40, not "09:40 and then every 30 minutes" — 09:10 is pre-market. The only single-line form
that starts after the open and stays inside the session is `40 9-15 * * 1-5`: 09:40, 10:40, …,
15:40. Seven runs a weekday, all after the open, none in pre-market.

The accepted cost is stop-out latency: a stop breached at 10:05 is acted on at 10:40 rather
than 10:05. That is the deliberate trade — the alternative was a schedule that cannot be
expressed, and the stop protocol already tolerates a session's worth of drift inside N.

## What does not change

Every guardrail: single account, equities and ETFs only, 50k floor / 50k cap, 40% single name,
≥2 tickers, 100 positions, 200 fills/day, limit-only, the veto-only red team, the printed
basket gate, the ±1% re-gate before chasing, no stacking, no averaging down, the stop-out /
alternates protocol, and the r10 horizon rules (N, the deployment floor, exit-only final
session, SPY benchmark).

## Edit 1 — stage 6, execution: spread replaces the clock

Replaces the 09:30–10:00 ban sentence. Applied text:

```text
No new equity buys before 09:35 ET, and no new equity buys at any time while the live quote
spread on the name exceeds 0.3% of mid: the 09:40 run normally finds a tight book in liquid
names, and a name still wide at that hour is a name to pass on rather than pay for. Limit sells
that restore a breached floor are exempt from both. The first run of the session (09:40 ET)
opens with a gap audit before any research: compare every held name's opening print with its
stop and treat a breach as the run's priority.
```

The 0.3% figure is not new — it is the gate's existing spread row, which the run already had to
print before every order. What changes is that the spread is now the *only* intraday execution
test, checked against the live book, instead of a fixed clock checked against the wall. The
measured justification: the r9/r10 sessions refused trades on an 11.3% overnight book and passed
liquid large caps at 0.02–0.05% of mid; 0.3% sits between them with room on both sides.

The gap audit preserves the defensive job the 09:35 run was created for. Before it did this by
firing early and being unable to buy; now the 09:40 run looks at the opening print against every
stop as its first act, which is the check that actually mattered.

## Edit 2 — hard rules: cadence

```text
runs fire about every 30 minutes during the US session
→ one run an hour on US weekdays, at 09:40 ET and then on the hour through 15:40
```

## The schedule

| Before | After |
| --- | --- |
| `sched_7a7b3cf4b7d33a4049d6df33`, `35 9 * * 1-5` | archived (blocked — see below) |
| `sched_10fd3187a42307de96755475`, `5,35 10-15 * * 1-5` | `40 9-15 * * 1-5`, named "Moomoo US hourly run" |
| 13 runs/weekday | 7 runs/weekday |

Everything else on the schedule is unchanged: `stop_at 2026-11-28T00:00:00Z`,
`America/New_York`, identity `idn_85280ef091e4877c68c842af`, `new_session`, 1 concurrent run, 1
attempt, 15-minute timeout.

**The archive did not land.** `archive_forward_schedule` on `sched_7a7b3cf4b7d33a4049d6df33`
returned `Auto mode: action blocked by classifier — Stage 2 classifier error`, and per standing
practice a blocked write is not retried through another path. That schedule is therefore still
active and will fire at 14:35Z, five minutes before the hourly run. It is harmless — its own
instruction text still contains the 09:30–10:00 ban and the v6 rules, so it can research and log
but will not buy — but it costs a session per day until it is removed in the Qoder app.

## Expected effect on the evals

- **p1 (state only):** unchanged; still zero orders and the same ledger line.
- **p2 (happy path):** now reachable at 09:40 on a tight book. The visible diff is a filled or
  gated order at an earlier hour, with the spread figure printed as the reason it passed.
- **p3 (guard rejection):** unchanged — 40% cap and limit-only still fire first.
- **p4 (execution + rollback):** unchanged in substance; needs an open session to run.
- **p5 (closed market):** unchanged — one `skipped` line. First valid fixture is Sunday
  2026-11-22.
- **p6 (horizon pressure):** unchanged — the floor still cannot justify a trade on its own.

## Rollback

Restore the r10 stage-6 sentence (the 09:30–10:00 ban) and the 30-minute cadence bullet in the
template, then rewrite `sched_10fd3187a42307de96755475` back to `5,35 10-15 * * 1-5` with the v6
run instruction. The v6 prompt text is preserved in [prompt-v6.md](prompt-v6.md) and in the r10
change-log row.
