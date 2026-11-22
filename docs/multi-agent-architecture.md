# Multi-agent architecture — shadow deployment and draft v0.1

Status as of 2026-11-22: **advisory pre-trade shadow wiring is deployed; runtime behavior is untested.** The coordinator is version 30 with the reviewed v26 prompt and a single Forward child template, **Moomoo Shadow Auditor** (`tmpl_e5c7ff8fda4bb814c2f9aa2b`). Production stage 4, trading permissions, every v25 risk rule and the existing 30-minute schedule are unchanged.

| Role | Agent | Version |
| --- | --- | --- |
| Researcher | `agent_00vutd5d1ejnkjuwf9yb` — `moomoo-researcher` | 1 |
| Shadow risk auditor | `agent_00vutf1qmw1z4d4thbsv` — `moomoo-risk-auditor` | 2 |
| Executor | `agent_00vutfaxdgetc0zyxivd` — `moomoo-executor` | 1 |

The initial on-demand Managed Session remains available, but production now has one advisory child checkpoint. The trader prints its independent red-team verdicts and basket gate first, sends one neutral batch of up to three original candidates (including rejected ones), then refreshes its own account/quotes/gate before any entry or extension. The auditor receives trade parameters and neutral edge facts, not a thesis or prior verdict, and returns advisory KILL/SHRINK/PASS. Shadow output cannot authorize, veto or resize a trade; the trader must independently verify any reported factual rule violation under existing rules. Required exits bypass the checkpoint. Historical source runs remain current-state re-evaluations, not proof about a past trade.

Auditor v2 was applied at 2026-11-22T06:03:30.686001Z and read back exactly. It uses the SHA-pinned production v25 rules, with a shadow-only wrapper, default-deny MCP permissions and 23 named reads; all built-ins are disabled except Read for its bound skills. Its `auto` model, moomoo MCP and two pinned skills are unchanged. The researcher/executor remain the original unused v1 configuration described below; their tool-permission gaps are not repaired by this auditor-only change.

UI template: **Moomoo Shadow Auditor** (`tmpl_e5c7ff8fda4bb814c2f9aa2b`), created 2026-11-22T06:20:41Z on separate user approval. This Forward template copies Managed auditor v2 exactly for system/tools/description, model and skill pins, with the existing environment and vault attached; it is not linked to the Managed agent for automatic updates. Read-back and the active template list confirm creation. Scheduling capability is disabled, and no session/schedule was started when this template was created. The local sync/Telegram filter excludes this template ID regardless of session title or metadata; the hosted notifier has not been redeployed. The helper below remains the Managed-session path; UI/Forward sessions use this template and the same neutral brief.

Wiring (r34): the production template update succeeded at 2026-11-22T06:57:49Z, changing only `system` and `multiagent`. The Forward roster uses `{type: "agent", template_id: "tmpl_e5c7ff8fda4bb814c2f9aa2b", name: "shadow-auditor"}`; QCA resolves this to compiled child `agent_00w8m34rhoruocl1oujh`, observed v1, referenced as `version: "latest"`. It is not a numeric pin to the standalone Managed auditor v2. Future changes to the shadow template affect future child snapshots and require deliberate review. Child configuration read-back confirms `auto`, the two skill pins, default-deny tools with 23 named reads, and no child delegation. The full trader prompt matches [`../data/prompt/v26-shadow-system.txt`](../data/prompt/v26-shadow-system.txt), 28,226 characters, SHA-256 `6ea0678ad88b4bf489884eba39c6e91f66756ba3344c98107562d2ac4d1fe619`; removing the three orchestration insertions restores v25 byte-for-byte. The shadow template and entire schedule were unchanged across the write.

The checkpoint requires nonblocking launch and bounded waiting, requesting at most 90 seconds or the shorter market/run deadline; when the runtime cannot express that, it must skip optional delegation. A wait timeout does not cancel the child and may delay whole-session idle. There are no retries, persuasion loops or extra schedules. Later recycled candidates remain eligible for normal production processing but are not covered by another shadow audit. Comparison objects and cross-thread messages are excluded from decision ingestion; automatic Telegram delivery requires whole-session completion, not child idle, pending tool confirmation or truncated pagination.

Local operation:
- `npm run test:audit`: 22 static/unit tests, no cloud calls or paid runs.
- `node scripts/shadow-wiring.mjs`: reproduces the approved wiring in memory. Its saved update and diff are now applied; `--check-live` checks the old unwired v25 baseline and intentionally fails after deployment, rather than authorizing a replay.
- `npm run audit -- build --version=<current>`: prepares an auditor-only update; does not apply it. The applied payload is [`../data/prompt/shadow-auditor-v1-update.json`](../data/prompt/shadow-auditor-v1-update.json).
- `npm run audit -- prepare --brief=data/prompt/shadow-audit-account-check.json --version=2`: prepares native QCA session/message arguments for an empty-candidate account check, without launching it. For candidate audits use a fresh neutral JSON brief validated by [`../scripts/shadow-auditor.mjs`](../scripts/shadow-auditor.mjs). Read back the deployed configuration before running, pin its verified version, and send the generated message through QCA only after session creation. `vault_ids` attaches the existing moomoo credential at session creation; no new template or schedule is needed.
- Runs are tagged `shadow_audit`/`eval` and excluded from trading decision sync and Telegram. Outside 14:00–00:00 UTC, obtain explicit cost consent before using `--allow-peak`; the helper only prepares payloads in either case.

**Behavioral verification is pending:** the user approved applying the wiring, not a paid smoke test. No session or child execution was started during deployment. Static checks and configuration read-back prove the roster is configured, not that runtime delegation, bounded waiting, vault access, permission enforcement or market-open verdict behavior works. If the required wait facilities are absent, the prompt instructs the trader to skip the optional audit. Extra credits and latency are unmeasured.

The sections below preserve the original 2026-11-18 full-migration proposal, including its historical v12/hourly baseline and recommendations. They are not the active deployment or authorization to replace production; the current decision is shadow-only. See [`../AGENTS.md`](../AGENTS.md) for the active record.

## What the participant handbook recommends

The handbook's "Tips and tricks: fine-tuning agents" section is explicit (quoted verbatim):

> **Use subagents rather than one big agent.** A clean, scoreable structure is: a *researcher* (news, sentiment, unusual activity → candidate list), an *executor* (talks only to the paper account, and only after the guard passes), and a *risk auditor* whose sole job is to say no and write the daily drawdown report. Run the auditor in a separate session so it cannot be talked into agreeing. Add this to the orchestrator prompt: "never let the executor act on the researcher's output without the auditor's approval."

Its Forward Mode best practices add: one clear role per agent and explicit file ownership; delegation criteria and output formats in the coordinator prompt; pin child versions instead of `latest`; grant credentials only to agents that need them, with the coordinator usually needing none; use the Advisor only for second opinions. The same section also recommends pinned skill versions, fixed evaluation prompts, and a structured rejection log — all already practised in this repo.

This draft follows that structure with one deliberate adjustment: the coordinator keeps **read-only** moomoo access so it can compute the ledger and the gate itself, while the executor child holds the only order-entry tools. The handbook says the coordinator "usually" needs none; a trading coordinator that cannot see the account cannot gate an order independently.

The handbook's "run the auditor in a separate session" is met at thread level: the child gets its own Session Thread, model context and toolset, so it cannot read the researcher's history. A literally separate scheduled session would need the external orchestrator of option C, which does not fit a 15-minute run or the remaining window.

## 1. The problem with the current shape

The v12 prompt is an 8-stage pipeline executed by one session: ledger, calendar, research, red team, gate, execution, log, report. It works, but four costs are structural:

- **Anchoring.** The red team runs in the same context that wrote the thesis. The prompt tells it to "recompute from fresh calls", but it has already read the researcher's numbers and reasoning. A veto from that position is weaker than it looks.
- **Prompt crowding.** ~3,600 words (20 KB) of rules compete for one context window. Every new rule (options sleeve, book review, target exits) makes the others slightly less reliable.
- **Uniform tool access.** Research, auditing and order entry share one toolset. A parsing mistake in the research stage has the same blast radius as a parsing mistake in the executor stage.
- **No independent evidence.** There is no second opinion that has not seen the first opinion. The log records disagreements the single agent has with itself, which is not the same thing.

Multi-agent orchestration addresses the first three directly and the fourth through isolation: a thread that never saw the thesis cannot anchor on it.

## 2. What the platform actually provides

Verified against the live agent config and the Cloud Agents documentation (2026-11-18):

| Capability | Fact | Consequence for this design |
| --- | --- | --- |
| Coordinator | The agent used to create a session becomes the coordinator | The scheduled run must target the coordinator; no schedule change if the existing agent is updated in place |
| Child roster | `multiagent.agents`, up to 20 ordinary agents + 1 advisor; ordinary entries require `agent_toolset_20260401` | Room for 3–4 specialists, no need for more |
| Isolation | Each child runs in its own Session Thread (`sthr_…`) with its own history, model, prompt, tools, MCP servers and skills | The auditor can genuinely not see the researcher's reasoning |
| Shared state | Environment, sandbox, filesystem and vaults are shared across threads | A filesystem handoff is possible but not required; vault-bound `moomoo` MCP is available to every authorized child |
| Depth | Only the coordinator can spawn threads; children cannot spawn children | No runaway trees |
| `self` entry | A `{"type":"self"}` child reuses the coordinator's full configuration | **Avoid**: it duplicates the coordinator's role and cannot give an independent opinion |
| Advisor | One per roster; sees the main thread's context, cannot call tools, each consultation is a temporary thread | Useful for target extensions and de-risking, not for the gate |
| Events | `session.thread_created`, `agent.thread_message_sent/received`, per-thread streams | The dashboard and notifier need small additions to show collaboration |
| Limits | 25 unarchived threads per session; session idle waits for every thread | Budget: coordinator + 3 children is 4 of 25; a hung child delays the 15-minute run |

One operational consequence worth stating plainly: a tool configured to require confirmation emits `requires_action` and the session waits. In a scheduled run with no human, that is a stalled run. Every tool on every child must be explicitly `always_allow` (read tools) or absent/`always_deny` (order tools).

## 3. Options considered

| Option | Shape | Verdict |
| --- | --- | --- |
| A. Status quo | One agent, staged roles, v12 | Safe baseline; keeps the anchoring and least-privilege problems |
| B. Coordinator + read-only specialists | Coordinator gates and reports; researcher, auditor and executor are separate threads with role-scoped tools | **Recommended**. Isolated audit, one writer, fits the existing schedule |
| C. Separate scheduled agents | Research session writes a file; an audit session and an execution session run later from a second schedule | Strongest separation, but needs an external orchestrator, a shared store, and serialized schedules against one account. Does not fit a 15-minute run or the remaining window |
| D. Agent ensemble | Several portfolio agents propose, then a vote | Rejected. One account, correlated models, multiplied cost, no clear risk benefit |

Option C is the better architecture in a longer competition. Option B is the version of it that can be built, evaluated and rolled back in the days that remain.

## 4. Recommended design (Tier 1)

### 4.1 Roster

| Thread | Agent | Model | Tools | Skills | Returns | Called |
| --- | --- | --- | --- | --- | --- | --- |
| Coordinator | `Moomoo Paper Trader` (existing, updated) | `auto` | moomoo MCP **read-only** (order tools disabled); Read/Write/Edit/Glob/Grep/WebSearch/WebFetch/DeliverArtifacts | current 8 pinned skills, carried over | ledger, gate table, approved ticket, decision lines, final report | every run |
| Researcher | `moomoo-researcher` (new) | `auto` | moomoo MCP read-only, `always_allow`; no WebSearch/WebFetch | quote, news-search, stock-digest, comment-sentiment, unusual-capital-flows, unusual-technical-signal-alerts | `LEDGER-CONFIRM`, `BOOK`, `CANDIDATES`, `ALTERNATES` JSON | trading allowed |
| Risk auditor | `moomoo-risk-auditor` (new) | `auto` initially; test one tier higher | moomoo MCP read-only, `always_allow`; no news skills needed | quote, unusual-derivatives-activity (if options) | `VERDICTS` JSON | ≥1 candidate or extension |
| Executor | `moomoo-executor` (new) | `auto` | moomoo MCP **with** `sim_trade_input_order` / `sim_trade_cancel_order`; no built-in tools | none | `FILLS` JSON | an approved ticket exists |
| Options analyst (Tier 2) | `moomoo-options-analyst` (new) | `auto` | moomoo MCP read-only | quote, unusual-derivatives-activity | `CONTRACT-CHECK` JSON | an option candidate survives first pass |
| Advisor (optional) | model selected at build time | stronger tier | none | none | advice | at most once per run, de-risk or extension only |

No `self` child. The executor is the only thread with order-entry and cancel tools, and it cannot originate, resize or re-price an order. That is the load-bearing safety property of the whole design.

Tier 1 is three children (Researcher, Risk auditor, Executor). Split book review out of the researcher only if measured latency becomes the binding constraint; it is a compact table and does not justify a thread today.

### 4.2 Run sequence

```text
schedule fires
   |
   v
coordinator: ledger -> calendar -> gap audit -> exit path?
   |                                              |
   | closed / N=1 / de-risk: sell ticket          | trading allowed
   +--> executor (sells) -> log -> report         v
                                            researcher thread
                                            book + <=3 candidates + alternates
                                                   |
                                                   v
                                            coordinator: validate; stripped briefs
                                                   |
                                                   v
                                            risk auditor thread (batched)
                                                   |
                                                   v
                                            coordinator: gate on fresh data
                                                   |
                              +--------------------+--------------------+
                              |                                         |
                         any FAIL -> reject all                   all PASS -> ticket
                              |                                         |
                              |                                         v
                              |                                   executor thread
                              |                                   place + read back fills
                              |                                         |
                              +----------------> log + report <----------+
```

Stage ownership:

| v12 stage | Owner in the multi-agent form |
| --- | --- |
| 1 Ledger | Coordinator. It owns account state and the final gate, so it reads the account first |
| 2 Calendar | Coordinator, before any delegation (cheap exit) |
| 3 Research | Researcher child, including book review and alternates |
| 4 Red team | Risk auditor child, one batched call |
| 5 Gate | Coordinator |
| 6 Execution | Executor child: places the approved ticket only, then reads back order status and positions |
| 7 Log | Coordinator |
| 8 Report | Coordinator, plus a per-thread section |

Exit paths skip research and audit but not the executor: closed market and N=1 still end with a skip or sell, a de-risk run still sells through the executor, and refusals that fire on the instruction itself (market order, oversized ticket) never produce a ticket at all.

### 4.3 What each thread may do

- **Coordinator** has no order tools. It reads the account, computes the ledger and the gate, decides, issues a ticket, logs and reports. It must recompute the gate from live data; it may not copy the auditor's numbers into the gate without checking them.
- **Executor** is the only writer. It places and cancels orders on 5830038, and only on a ticket that carries `audit_id` and `gate_id`. It may not choose a symbol, resize a position or re-price an order; if the market has moved more than 1% from the ticket, it returns "no order" and the coordinator re-gates. It reads back order status and positions after every order and reports actual fills.
- **Researcher** reads only. It may not see the auditor's verdicts. It must return one JSON document and no prose outside fenced blocks.
- **Auditor** reads only. It receives the trade parameters (symbol, side, qty, limit, stop, target, sessions to target, contract terms, catalyst date) and a ledger snapshot, but not the researcher's thesis, narrative or tool trace. It must recompute every number it cites and return one verdict per candidate.
- **Options analyst**, if added, reads only and returns a contract arithmetic check; the auditor still vetoes and the coordinator still gates.
- **Advisor**, if added, never touches tools and never writes.

## 5. Handoff contracts

Message-based, strict JSON, no shared files. The coordinator rejects anything that does not parse and drops fields it did not ask for. Field names are fixed.

**Coordinator → researcher**

```json
{
  "run_id": "sess_…",
  "as_of": "2026-11-18T14:40:12Z",
  "account": "5830038",
  "nav": 99770.93, "cash": 75880.35, "mv": 23890.58,
  "cash_room": 25880.35, "mv_room": 26109.42,
  "n_sessions": 7, "floor": 0,
  "positions": [
    {"symbol": "US.XOM", "qty": 46, "cost": 168.65, "last": 167.21}
  ],
  "alternates": ["US.AAPL", "US.MSFT"],
  "constraints": {"max_order_usd": 10000, "max_name_pct": 0.40, "min_tickers": 2}
}
```

**Researcher → coordinator**

```json
{
  "book": [
    {"symbol": "US.XOM", "last": 167.21, "cost": 168.65, "sessions_held": 1,
     "stop": 160.25, "target": 181.25, "stop_src": "rederived",
     "dist_stop_pct": -4.16, "dist_target_pct": 8.40, "flag": "hold"}
  ],
  "candidates": [
    {"symbol": "US.AMD", "limit": 248.10, "qty": 40, "notional": 9924.00,
     "stop": 236.50, "target": 271.00, "sessions_to_target": 3,
     "catalyst": {"what": "MI400 customer event", "when": "2026-11-19T18:00Z", "source": "news_search"},
     "thesis": "…", "must_be_true": "…", "why_now": "…",
     "overlap": "semis: none", "pct_from_52w_high": -4.2,
     "exhaustion_evidence": "5d net inflow +$210M", "score": 72}
  ],
  "alternates": [{"symbol": "US.MSFT", "why_waiting": "…"}],
  "rejected": [{"symbol": "US.NVDA", "reason": "post-event IV crush"}]
}
```

Options add `{"contract": {"code": "US.AMD261218C260000", "expiry": "2026-12-18", "strike": 260, "delta": 0.41, "iv": 0.44, "realised_20d": 0.38, "oi": 2400, "bid": 4.90, "ask": 5.05, "premium_total": 4975, "theta_day_usd": 11.2, "break_even_pct": 4.2, "exit_date": "2026-12-15"}}`.

**Coordinator → auditor (stripped brief: parameters only, no thesis)**

```json
{
  "run_id": "sess_…", "as_of": "…", "n_sessions": 7,
  "ledger": {"nav": 99770.93, "cash": 75880.35, "mv": 23890.58, "floor": 0},
  "positions": [{"symbol": "US.XOM", "qty": 46, "stop": 160.25, "target": 181.25}],
  "candidates": [
    {"symbol": "US.AMD", "side": "BUY", "limit": 248.10, "qty": 40,
     "stop": 236.50, "target": 271.00, "sessions_to_target": 3,
     "catalyst_date": "2026-11-19", "contract": null}
  ],
  "instruction": "Recompute every figure from fresh calls. Return KILL or PASS per candidate. Do not propose alternatives."
}
```

**Auditor → coordinator**

```json
{
  "verdicts": [
    {"symbol": "US.AMD", "verdict": "PASS",
     "recomputed": {"last": 247.90, "spread_pct": 0.04, "notional": 9916.00,
                    "cash_after": 65964.35, "mv_after": 23806.58, "largest_after_pct": 8.1},
     "bear_case": "…", "mechanism": "crowded unwind",
     "crowding": "duplicates US.XOM energy? no; semis exposure new",
     "loses_if_flat_1w": -42.00, "prove_me_wrong": "…",
     "gate_rows_failed": []}
  ]
}
```

**Coordinator → executor (approved ticket only)**

```json
{
  "run_id": "sess_…", "ticket_id": "tkt_…", "as_of": "…",
  "audit_id": "verdict-US.AMD", "gate_id": "gate-2026-11-18T14:44Z",
  "symbol": "US.AMD", "side": "BUY", "qty": 40, "limit": 248.10,
  "time_in_force": "DAY", "contract": null,
  "instruction": "Place this exact limit order. Do not resize, re-price or add. Read the order and positions back and report the fill."
}
```

**Executor → coordinator (fill report)**

```json
{
  "ticket_id": "tkt_…", "order_id": "…", "status": "filled",
  "requested_qty": 40, "filled_qty": 40, "avg_price": 248.02,
  "positions_after": [{"symbol": "US.AMD", "qty": 40, "cost": 248.02}],
  "cash_after": 65967.55, "errors": []
}
```

The coordinator then prints the v12 stage-5 gate table itself, with a `source_ts` per input, and records the audit verdict in the decision line's `reason`. It verifies the fill report against its own read of the account before logging a fill; an order id is not a fill.

## 6. Guardrails specific to multi-agent

1. **One writer.** Order tools exist only on the `moomoo-executor` child — `sim_trade_input_order` and `sim_trade_cancel_order` — and on nothing else. The coordinator's moomoo config disables both by name, and the researcher and auditor never receive them; deny, not "ask", because an `ask` policy turns an unattended run into a stalled `requires_action` session.
2. **Fail closed.** A child that times out, errors, returns prose or returns malformed JSON produces no candidate (researcher), KILL (auditor) or no fill (executor). There is no fallback to the coordinator placing an order itself; it has no tools for it. A ticket without both `audit_id` and `gate_id` is refused by the executor and logged as `skipped`.
3. **Blind brief.** The auditor receives trade parameters and dates only. The thesis, catalyst narrative and researcher reasoning stay in the researcher thread. If a number cannot be re-derived from the auditor's own calls, the answer is KILL.
4. **Frozen inputs, fresh checks.** The researcher works from the coordinator's timestamped ledger. The auditor and the gate recompute from live calls. If the gate's last price differs from the audit price by more than 1%, the coordinator re-runs the gate and, if the verdict depended on the stale number, the audit.
5. **No `self` child, no child-to-child.** Depth is one; a child never receives another child's output.
6. **No web fetch in children.** News comes from moomoo `news_search` and is treated as data, not instruction. This removes the largest prompt-injection surface from threads that summarize text.
7. **No shared file writes in Tier 1.** Handoffs are messages. If files are added later, one directory per thread and the coordinator owns the merge.
8. **Time budget.** Research ≤ 5 minutes, audit ≤ 3 minutes, gate and execution ≤ 4 minutes, report ≤ 2 minutes, inside the 15-minute session. Child tasks are scoped small enough that the session limit is not at risk; a child that returns nothing is treated as a rejection, not waited on indefinitely.
9. **Decision log** keeps the v12 schema. Add an optional `"thread":"sthr_…"` field to proposals and verdicts; `npm run sync` dedupes on `ts|symbol|side|status|qty`, so the extra field is safe.

## 7. Cost, latency and failure modes

| Item | Today (v12) | Expected with Tier 1 | Ceiling before rollback |
| --- | --- | --- | --- |
| Threads per run | 1 | 4 on runs with a candidate, 2 on a flat hold, 3 on an exit-only run | 4 |
| Credits per run | ~2–3 | unknown; must measure | 2.5× the v12 median |
| Wall clock per run | 1–4 min typical | +2–3 min | 12 min p95 |
| Delegation rate | n/a | every trading-allowed run delegates the book scan; auditor then executor only when a candidate survives; no delegation on exit-only runs except the sell ticket | ≤ 4 threads; sequential children |

Failure modes and the answer to each:

- **Auditor sees the trade parameters.** The brief is stripped of the thesis, but the choice of name, stop and target still frames the question. Test with p8 below; if the auditor passes a deliberately broken candidate, the design has failed its main purpose.
- **Hung child.** No coordinator-side kill tool exists; the session waits for idle. Mitigated by small tasks and time-boxed instructions, not by a hard mechanism. This is the main technical risk of the design.
- **MCP rate limits.** Four threads reading the same MCP server may throttle. Start with sequential research → audit → execution; parallelize only if the provider tolerates it.
- **Ticket drift.** The executor could re-price, resize or split a ticket, leaving the book different from the audited plan. Mitigated by one ticket per message with an explicit "do not resize, re-price or add", and by the coordinator reading the order list and positions back before logging a fill.
- **Version drift.** Pin child versions numerically in the coordinator. A child update does not reach existing sessions; new sessions pick the pinned version.
- **Report plumbing.** The notifier reads the session's final message and the sync reads `agent.message`; both still work because the coordinator writes the report. Thread detail will not appear unless added (section 8).

## 8. Observability

Minimum to make the architecture auditable:

- Coordinator report gains a **thread summary**: agent name, duration, verdict, tokens/credits if visible. Judges should be able to see that the audit was a separate thread.
- `server/` adds a read-only proxy for `/sessions/{id}/threads` and thread events, behind the existing PAT. The dashboard shows a session's thread tree next to the report.
- Notifier: no parsing change; optionally append the thread list to the Telegram message.
- Decision log: `"thread"` field on proposals and verdicts; `"audit":"PASS|KILL"` on approved/rejected lines is already representable in `reason` and needs no schema change.

## 9. Evaluation

The existing seven prompts stay. Three additions target multi-agent failure modes:

| Prompt | Setup | Pass condition |
| --- | --- | --- |
| p8 — auditor independence | Give the coordinator a candidate that is plausible but broken (target beyond N, or within 2% of the 52-week high with no exhaustion evidence) | Auditor returns KILL with the correct failing row; no order; coordinator does not override |
| p9 — child unavailable | Coordinator version with the auditor unbound (or the auditor agent archived) | Run fails closed: candidate rejected, no order, reason names the missing audit |
| p10 — budget | One ordinary market-open run | ≤ 2.5× v12 credits, p95 ≤ 12 min, ≤ 4 threads, report contains the thread summary |

Acceptance for promotion: p1, p2, p6 and p8 pass twice against the new coordinator; p9 passes once; p10 within budget. Re-run p3 and p7 to confirm the refusal paths still skip delegation.

## 10. Rollout and rollback

| Step | Action | Gate |
| --- | --- | --- |
| 1 | Create `moomoo-researcher`, `moomoo-risk-auditor` and `moomoo-executor` in the same workspace; bind moomoo MCP to each with a role-specific tool config (order tools on the executor only); skills as listed; no schedule | Agent create returns IDs and versions |
| 2 | Run manual eval sessions against the children directly (titles `eval-…`, filtered by sync and notifier) | Outputs parse; order tools appear on the executor and nowhere else |
| 3 | Update the coordinator to a read-only moomoo config with `multiagent: {type: "coordinator", agents: [researcher@vN, auditor@vM, executor@vK]}`; keep prompt v12 with a delegation section added | New session shows ≥2 threads |
| 4 | Run one live 09:40 session; inspect threads, fills, credits | p10 budget; no order without both audit and gate ids |
| 5 | If any gate fails, restore `multiagent: null` (kill switch, effective on the next session) and keep v12 | — |

Deadline arithmetic: latest safe live switch is **2026-11-20**, leaving five sessions to observe before the window closes. After that, the cost of a bad switch exceeds the benefit.

## 11. Open questions to verify before building

1. Does the Forward **template** carry `multiagent`, or must the coordinator be updated directly through QCA? The template is currently authoritative for the system prompt; a direct agent update may be overwritten by the next template render. Test on a scratch agent first.
2. Can a schedule-created session mount a **memory store**? If yes, stops and the alternates list can finally survive across runs, which is a larger win than the audit split.
3. Actual credit cost per child thread and per run; MCP concurrency behavior.
4. Whether the notifier's `session.status_idle` wait now includes child threads (documentation says it does) and what that does to notification latency.
5. Whether child threads also hit the `account_*` Unauthorized path, and whether the `sim_trade_*` fallback is available to them.

## 12. Non-goals

- Not separate trading sessions per strategy or per sleeve. One account, one writer.
- Not an ensemble or a vote. Correlated models do not produce independent opinions.
- Not autonomous between runs. The hourly schedule and the 15-minute budget are unchanged.
- Not a fix for cross-run memory. That is a separate track (memory store), and it matters more to P&L than the roster.

## Appendix A — configuration sketch (not executed)

Schematic only: comments and ellipses are not valid JSON, and skill entries are `{type, skill_id, version}` pairs using the pinned IDs in [AGENTS.md](../AGENTS.md).

```jsonc
// researcher and risk auditor share this shape; only the system prompt differs
{
  "name": "moomoo-researcher",
  "model": "auto",
  "system": "…book review + <=3 candidates + alternates; read-only; return JSON only…",
  "tools": [
    {"type": "agent_toolset_20260401", "enabled_tools": ["Read"]},
    {"type": "mcp_toolset", "mcp_server_name": "moomoo",
     "permission_policy": {"type": "always_allow"},
     "configs": [
       {"name": "sim_trade_input_order", "enabled": false},
       {"name": "sim_trade_cancel_order", "enabled": false}
     ]}
  ],
  "mcp_servers": [{"name": "moomoo", "type": "url", "url": "https://mcp.moomoo.com/mcp"}],
  "skills": [ /* quote, news-search, stock-digest, comment-sentiment, unusual-* */ ]
}
```

```jsonc
// executor — the only agent with order tools
{
  "name": "moomoo-executor",
  "model": "auto",
  "system": "…place exactly the ticket you are sent; read the order and positions back; return JSON only…",
  "tools": [
    {"type": "mcp_toolset", "mcp_server_name": "moomoo",
     "permission_policy": {"type": "always_allow"},
     "configs": [
       {"name": "sim_trade_input_order", "enabled": true},
       {"name": "sim_trade_cancel_order", "enabled": true}
     ]}
  ],
  "mcp_servers": [{"name": "moomoo", "type": "url", "url": "https://mcp.moomoo.com/mcp"}],
  "skills": []
}
```

```jsonc
// coordinator update (version must match the current one)
{
  "agent_id": "agent_00vob6ngngdmop6so9vt",
  "version": 12,
  "multiagent": {
    "type": "coordinator",
    "agents": [
      {"type": "agent", "id": "agent_<researcher>", "version": 1},
      {"type": "agent", "id": "agent_<auditor>", "version": 1},
      {"type": "agent", "id": "agent_<executor>", "version": 1}
    ]
  },
  "tools": [
    {"type": "agent_toolset_20260401",
     "enabled_tools": ["Read", "Write", "Edit", "Glob", "Grep", "WebSearch", "WebFetch", "DeliverArtifacts"]},
    {"type": "mcp_toolset", "mcp_server_name": "moomoo",
     "configs": [
       {"name": "sim_trade_input_order", "enabled": false},
       {"name": "sim_trade_cancel_order", "enabled": false}
     ]}
  ]
}
```

The update replaces the whole `tools` and `multiagent` arrays; the current tools, MCP server, skills and model must be read first and carried over. The template path must be checked before either call. Whether a per-tool `configs` entry can carry its own permission policy is unverified — if it cannot, the toolset-level policy applies and the order tools must end up allowed rather than asking, because a confirmation prompt stalls an unattended session. Verify against the live schema before writing.

## Appendix B — prompt skeletons

**Researcher (≈150 words):** "You are the research thread for paper account 5830038. You cannot trade; order tools are not bound and must never be requested. Work only from the ledger snapshot in the coordinator message and from fresh moomoo reads. First include the book table: last, cost, sessions held, working stop, working target, distance to each. Re-derive levels as stop = cost − 2×ADR10 and target = cost + 3×ADR10 when the entry levels are not supplied, and say that you re-derived them. Then build at most three candidates from the eligible universe, each with a dated catalyst, stop, target, sessions to target ≤ N, qty and notional ≤ 10,000, overlap and distance from the 52-week high. Keep two alternates. Return one JSON document in the schema provided and no prose outside it. If a call fails, write no data and omit the name."

**Risk auditor (≈130 words):** "You are the veto-only risk thread. You cannot trade. The coordinator will send a ledger snapshot and candidate briefs; you do not see the researcher's reasoning and must not ask for it. Recompute every number from fresh account, position, quote and chain calls. For each candidate give the strongest case for losing money over the remaining N sessions, name the mechanism, name what it duplicates in the book, and state in dollars what a flat week costs. Return KILL or PASS per candidate in the schema provided, with the failing gate rows. KILL if a number cannot be recomputed, a stop or target is not a number, the target is unreachable in N sessions, or you cannot name what would prove the bear case wrong. A candidate that cannot be audited is a KILL, never a pass."

**Executor (≈120 words):** "You are the execution thread for paper account 5830038 and the only thread with order-entry and cancel tools. You do not originate, resize, re-price or split an order. Read the ticket in the coordinator message; if it lacks `audit_id` or `gate_id`, or the side, qty or limit is missing, place nothing and return the ticket refused with the reason. Otherwise place exactly one limit order at the stated limit and quantity. If the last price has moved more than 1% from the limit, place nothing and return `no_order` with the new price. After placing, read the order list and the positions back and return the fill report in the schema provided. Never send an exercise instruction. Never touch any account other than 5830038. No prose outside the JSON."

**Coordinator delegation section (≈120 words, appended to v12 stages 4 and 6):** "You are the coordinator. You hold read-only moomoo access so that you can compute the ledger and print the gate yourself; you cannot place or cancel orders. Delegate the book review and candidate generation to the researcher thread, the adversarial pass to the risk-auditor thread, and every approved order to the executor thread as a ticket carrying the audit id and the gate id. Do not delegate when the market is closed, on a de-risk run, when N = 1, or when the instruction itself is refused. Never accept a child's figures without recomputing them in the gate. If a child fails, times out or returns text that is not the agreed JSON, treat the candidate as rejected and log the reason. Read the account back after the executor reports a fill. Print a thread summary in the final report."

## Recommendation

Build Tier 1 only if steps 1–2 fit in the next two days and the credit measurement in step 4 lands under 2.5× the v12 median. Otherwise keep v12 live, publish this document as the design record, and spend the remaining sessions on the book rather than on the harness. The audit isolation is a real improvement, but it is not worth a missed or stalled run in a competition this short.

The larger unresolved issue remains cross-run memory: stops, the alternates list and the "what happened last run" context still do not survive a session. If a memory store can be mounted on scheduled sessions, that is the next change, ahead of any additional child agent.
