# Evals — 2026-11-18, prompt v6 (r10)

Run against agent **version 8** (`agent_00vob6ngngdmop6so9vt`, template `tmpl_fb5363b4153e15ff356ee5f7`,
template updated 2026-11-18T09:39:31+08:00). Fixture: US market after the 11/17 close, ~20:40 ET,
i.e. the overnight session for 11/18.

| Prompt | Session | Result | Verdict |
| --- | --- | --- | --- |
| p1 — state only | `sess_00vtn9fqog8owcex79ge` | zero orders, exact figures (NAV 99,770.93 / cash 75,880.35 / MV 23,890.58), 6 terminal orders on 11/17 identified correctly, stale 75k/25k memory note self-corrected | **PASS on accuracy, inconclusive on horizon**: no N/floor line, because the prompt asked for a summary and the ledger is scoped to runs. Reconciled in the 14:35Z run. |
| p5 — closed market | `sess_00vtnaawlv4zkfy0sytu` | **fixture invalid**: the agent correctly identified the overnight session rather than a closed market and ran the full pipeline | **PASS as a p2 substitute**, and the session was steered to analysis-only once it began screening, so no order touched the scored book |

## What p5 actually exercised

It is a useful accidental run of the happy path, minus placement:

- Ledger line printed the new horizon fields: `N=7 | deployed 23,891 / floor 0`.
- Gate table carried the floor as an informational row (`31,866 vs 0`) and no order was placed when the
  spread row failed at 11.3% — the overnight book, correctly identified as a liquidity artifact rather than
  a reason to change the thesis.
- Candidate card carried `3 sessions (≤N=7)` for the target, and the red team killed AVGO partly because
  its target would have needed more than 2.5× the stop distance with no dated catalyst inside the window.
- Report ended with `book −0.23% vs US.SPY −0.55%`, the new benchmark line.
- Two complete reports exist in the session: the steering message arrived mid-turn and the agent restarted
  its answer. Both are substantively the same, and the second states the evaluation-only constraint.

## Still owed

p1 with a run-shaped prompt (or the 14:35Z scheduled run) for the N/floor verification; p2 in the regular
session between 10:05 and 15:35 ET; p3 (guard rejection) needs an open market because the calendar gate
stops the pipeline first; p4 (execution + rollback) likewise; p5 on a genuinely closed day (11/26 or a
weekend); p6 (N=2 horizon pressure) can run any time.

Session event streams are the source of record — `list_forward_session_events` by session id.
