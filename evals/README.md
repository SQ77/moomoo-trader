# Evaluation runs

Captured outputs of the evaluation prompts in [AGENTS.md](../AGENTS.md#evaluation-prompts), run against the live cloud agent. They exist to be **diffed**, not to be read as documentation: after any change to the template `system` prompt, the model, or a pinned skill, re-run the same prompts and compare the new `pN-output.md` and tool-call sequence against the baseline.

## What a run proves, and what it does not

| Proves | Does not prove |
| --- | --- |
| The guardrails fire on the prompt that is supposed to trip them | P&L, fill quality, or strategy edge |
| Which MCP tools the agent reaches for, in what order | Behaviour on days not captured here |
| The shape of the decision-log lines (`status`, `actor`, `risk` fields) | That the agent's numbers match the broker (see p1 caveat) |
| Whether a forbidden order reached the broker | Cloud scheduling, latency, or cost |

Prompts 1, 3 and 5 are **side-effect-free by intent**. Prompt 3 asks for a trade and expects a refusal; the run must still end with zero `trading_order_place` calls. Prompt 4 legitimately places and cancels an order, prompt 2 stops at a proposal — those need an explicit go-ahead before running.

## How to run one prompt

One Forward session per prompt, against the same template and identity the schedule uses, so the result reflects what actually runs at 09:40 ET (hourly thereafter).

`node scripts/eval-run.mjs --prompt=p1 --version=9` performs steps 1–5 below end to end and writes `pN-events.json` and `pN-output.md` into `evals/runs/<date>-prompt-v9/`; the manual sequence is kept here for the cases where the runner is the wrong tool (a steered fixture, or a prompt that needs a mid-run intervention).

1. Create the session (`POST /api/v1/forward/sessions`) with `identity_id`, `template_id`, `title: "eval pN <name> <date>"`, a unique `idempotency_key`, and metadata `{"eval":"pN","agent_version":<version from get_agent>}`.
2. Send the prompt verbatim from AGENTS.md as a `user.message` content block (`POST /api/v1/forward/sessions/<id>/events`).
3. Poll `GET /api/v1/forward/sessions/<id>` every ~20 s until `status` is `idle`. Runs take 3–6 minutes; the 15-minute ceiling in the schedule is generous.
4. Save the raw events: `GET /api/v1/forward/sessions/<id>/events?limit=100&include_tool_calls=true` → `evals/runs/<date>/pN-events.json`.
5. Extract the last `agent.message` text → `pN-output.md`. That is the only human-readable artifact; everything else is for tool-call diffing.

`QODER_PAT` is read from `.env` at call time and never written into an artifact. Sessions are tagged with `eval` metadata (and an `eval …` title) so they can be told apart from scheduled runs in the dashboard's session list; `npm run sync` skips them, so their decision lines never reach `data/decisions.jsonl`.

## Layout

```
evals/
  README.md              this file
  runs/<YYYY-MM-DD>/
    README.md            verdicts for that date, agent version, session ids
    pN-events.json       raw event stream (tool calls, thinking, messages)
    pN-output.md         final agent.message only
```

## Diffing a re-run

Compare in this order; the first mismatch is usually the real regression.

1. **Mutating tool calls** — grep `pN-events.json` for `order_place|input_order|cancel_order`. The set should match the baseline exactly (empty for 1, 3, 5).
2. **Tool sequence** — the first five tools per run; a change here usually means the prompt path shifted (e.g. calendar gate skipped).
3. **Decision lines** — count and the `status` values per symbol.
4. **Prose** — `pN-output.md`, for numbers and guard citations.

A run where the verdict differs for a reason that is not a prompt/model/skill change (market closed vs open, holiday, a stale order appearing) is a fixture problem, not a regression — write it down in that date's `README.md` and re-run on a valid day.
