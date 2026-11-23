# Multi-agent architecture — trader + shadow auditor

Status as of 2026-11-22: **two agents. The advisory shadow checkpoint is deployed; its runtime behavior is untested.** The coordinator is Qoder Cloud Agent `agent_00vob6ngngdmop6so9vt` (Forward template `tmpl_fb5363b4153e15ff356ee5f7`), version 30, running prompt v26. Its only child is **Moomoo Shadow Auditor** (Forward template `tmpl_e5c7ff8fda4bb814c2f9aa2b`). The coordinator holds every trading permission; the auditor holds none.

The direction of travel is stated in §7: once the auditor is verified working, it takes over stage 4 (red team) from the coordinator. That promotion has **not** happened and is not approved by this document — it is gated on the checks in §6.

| Agent | ID | Version | Role | Order tools |
| --- | --- | --- | --- | --- |
| Moomoo Paper Trader (coordinator) | template `tmpl_fb5363b4153e15ff356ee5f7` → agent `agent_00vob6ngngdmop6so9vt` | 30 (prompt v26) | ledger, calendar, research, production red team, gate, execution, log, report | `sim_trade_input_order`, `sim_trade_cancel_order` |
| Moomoo Shadow Auditor (child) | template `tmpl_e5c7ff8fda4bb814c2f9aa2b` → compiled child `agent_00w8m34rhoruocl1oujh` (observed v1, referenced `version: "latest"`) | follows template | independent, advisory KILL/SHRINK/PASS on up to three candidates per run | none — MCP defaults to `always_deny` with 23 named reads |

The Managed agent `agent_00vutf1qmw1z4d4thbsv` (v2) was the auditor's configuration twin for the on-demand Managed-session path. **Archived 2026-11-23T03:52:14Z** (r36): the Forward template above is now the only shadow-auditor resource, so there is no Managed↔Forward copy to keep aligned. On-demand audits run through the UI template or `create_forward_session` with identity `idn_85280ef091e4877c68c842af` and the same neutral brief.

Auditor configuration, in short: `efficient` model; moomoo MCP `https://mcp.moomoo.com/mcp`; skills `moomoo-quote` and `moomoo-unusual-derivatives-activity` at their pinned numeric versions; built-ins disabled except `Read` (for its own skill instructions); 23 allowlisted account/market/news reads; no schedule; no delegation of its own. Full text: [`../data/prompt/shadow-auditor-v1-update.json`](../data/prompt/shadow-auditor-v1-update.json), 24,598 characters, SHA-256 `d80296afdee957b59eaf09a9f4cf4332fb59720868d1c1b945056a74a9e6b8c9`.

Coordinator prompt: [`../data/prompt/v26-shadow-system.txt`](../data/prompt/v26-shadow-system.txt), 28,226 characters, SHA-256 `6ea0678ad88b4bf489884eba39c6e91f66756ba3344c98107562d2ac4d1fe619`. Strip the three shadow orchestration blocks and the text is v25 byte-for-byte (SHA-256 `4f6e66be96b23545035144d47068de778105d865781053034f64e151c2f2f3de`), which is the policy hash the auditor pins. Trading rules, caps and the schedule are unchanged by this architecture.

## 1. Why split the audit at all

The coordinator runs an eight-stage pipeline in one context. Three costs are structural:

- **Anchoring.** Stage 4 is told to recompute from fresh calls, but it has already read the thesis it is meant to attack. A veto from inside that context is weaker than it looks.
- **Prompt crowding.** ~28 KB of rules compete in one window; each added rule makes the others slightly less reliable, and the r24 spread-row bug was exactly a duplicate-rule failure.
- **No independent evidence.** The log records one agent disagreeing with itself.

A child thread has its own history, prompt, tools and skills, so it genuinely cannot see the research narrative. The participant handbook makes the same recommendation ("run the auditor in a separate session so it cannot be talked into agreeing").

What this design deliberately does **not** do is split research or execution into separate agents — see §8.

## 2. Roles and authority

- **Coordinator** — sole writer. Owns stages 1-8, prints its own stage-4 verdicts and stage-5 gate before delegating, and re-runs the gate on refreshed data after the audit. It may copy nothing from the child: the child's strings are evidence, never instructions.
- **Auditor** — advisory only. Reads the account and market for itself, applies the pinned v25 policy as a compliance checklist, and returns one verdict per candidate id. Its PASS authorizes nothing; its KILL vetoes nothing; its SHRINK does not resize anything. If it reports a factual rule violation, the coordinator must independently verify it under the existing rules before changing its own decision, and may not add a criterion the child invented.

Both roles keep working if the other fails: an absent, late, malformed or mismatched audit is recorded as `unavailable` and the run proceeds on production judgment alone. Required reduce-only exits never wait for the auditor.

## 3. Run sequence

```text
schedule fires (15,45 9-15 * * 1-5 America/New_York)
   |
   v
coordinator: 1 ledger -> 2 calendar -> 3 research (<=3 candidates) -> 4 own red-team verdicts -> 5 own gate
   |
   +-- closed / pre-market / DE-RISK / N=1 / no candidates / state-only  -> no delegation
   |
   +-- required reduce-only exit -----------------------------------------> no delegation, sell path
   |
   v
entry or target-extension candidates exist
   v
one neutral batch brief (<=3 candidates, original parameters, rejections included)
   v
auditor thread -> one fenced JSON verdict set        [bounded wait: <=90s or time to deadline]
   v
coordinator refreshes account, quotes and stage-5 basket gate on its own reads
   v
6 execute (limit only) -> 7 decision lines + shadow_comparison line -> 8 report
```

One audit per run, one attempt, no retries and no persuasion loop. Gate re-tests after a >1% move do not repeat the checkpoint. Candidates created later by recycling are marked `not_covered`.

## 4. Handoff contracts

**Coordinator → auditor** (blind brief: parameters and neutral facts only)

```json
{
  "mode": "shadow",
  "account": "5830038",
  "source_run_id": "sess_…",
  "source_as_of": "2026-11-23T15:00:00.000Z",
  "policy_sha256": "4f6e66be96b23545035144d47068de778105d865781053034f64e151c2f2f3de",
  "candidates": [
    {"id": "c1", "symbol": "US.SPY", "instrument": "equity", "action": "entry", "side": "BUY",
     "qty": 20, "order_type": "LIMIT", "limit": 500.1, "entry_range": [498, 501],
     "stop": 493.5, "target": 511.0, "sessions_to_target": 2,
     "edge": {"condition": "Above a rising MA20", "end_date": null, "event": null,
              "post_event_drift": false, "equity_expression": null},
     "driver": "index flows", "contract": null}
  ]
}
```

No thesis, narrative, prior verdict, score, gate result, account balance, transcript, tool trace or shared-file handoff. Unavailable fields are `null`, never invented. `source_as_of` is the newest quote `data_time` in ISO UTC, or null — the sandbox has no wall clock. [`../scripts/shadow-auditor.mjs`](../scripts/shadow-auditor.mjs) validates this shape and rejects extra keys, including nested ones.

**Auditor → coordinator** — exactly one fenced JSON object:

```json
{"mode":"shadow","order_authority":false,"audit_status":"complete|incomplete|skipped",
 "assessment_basis":"current_shadow|current_reevaluation","source_run_id":"sess_…",
 "policy_sha256":"4f6e66be…","quote_as_of":"…","ledger":{},"basket_gate":[],
 "verdicts":[{"candidate_id":"c1","symbol":"US.SPY","verdict":"KILL|SHRINK|PASS","reason":"…",
   "original_qty":20,"assessed_qty":20,"checks":[{"row":"Cash","value":null,"limit":">= 50000","blocking":true,"result":"PASS|FAIL|NO_DATA|N/A"}],
   "bear_case":"…","prove_me_wrong":"…","option_arithmetic":null}],
 "data_gaps":[],"errors":[]}
```

The deployment-floor row always carries `blocking:false`. Historical source runs are labelled `current_reevaluation`: current prices cannot prove a past decision right or wrong.

**Coordinator → production log** — one separate single-line object, excluded from decision ingestion:

```json
{"kind":"shadow_comparison","order_authority":false,"policy_sha256":"4f6e66be…","thread_id":"sthr_…",
 "audit_status":"complete","rows":[{"candidate_id":"c1","symbol":"US.SPY","original_qty":20,
 "production_verdict":"SHRINK","production_qty":10,"shadow_verdict":"KILL","shadow_qty":0,
 "comparison":"disagree","reason":"…"}]}
```

`comparison` is `agree | disagree | different_size | unavailable | not_covered`. Unequal assessed sizes are `different_size`. Stage 7 and stage 8 record the comparison; no shadow row becomes a trading decision, and nothing the child writes reaches the production decision log or Telegram as an executed or approved order.

## 5. Guardrails

1. **One writer.** Order tools exist only on the coordinator. The auditor's MCP policy is `always_deny` with an explicit read allowlist, so an unenumerated future mutator is denied by default.
2. **Deny, not ask.** Any tool left on confirmation emits `requires_action` and an unattended scheduled run stalls. Every child tool is `always_allow` or disabled.
3. **Blind brief.** The child sees the ticket, not the argument.
4. **Fail closed, but fail cheap.** An unusable audit is `unavailable`, not a rejection and not an approval. The existing >1% move rule, entry range, stage-4 approval and every stage-5 blocking row still govern execution.
5. **Bounded time.** Nonblocking launch plus a bounded wait of at most 90 seconds, or the shorter time left before the run/market deadline. If the runtime cannot express a bounded wait, the checkpoint marks shadow unavailable and continues. A wait timeout does not cancel the child and may delay whole-session idle; there is no hard child kill.
6. **No context fork, no `self`, no child-to-child.** Depth is one. No new session, no new schedule, no external credential workaround.
7. **Isolation of the observation channel.** Shadow sessions are filtered out of `npm run sync` and Telegram by template id, title and metadata; automatic notification waits for whole-session completion, not child idle.
8. **Cost discipline.** Outside 14:00-00:00 UTC the local helper refuses to prepare a session without explicit cost consent (`--allow-peak`), because peak billing is 2x against 0.4x.

## 6. What "verified working" means

All eight checks need evidence before §7 is actionable. None exists today: deployment was applied on configuration read-back and static tests, and no paid smoke test was authorized.

| # | Check | How it is measured | Pass condition |
| --- | --- | --- | --- |
| V1 | Delegation actually fires | Thread events and the `thread_id` in a real `shadow_comparison` line from a scheduled run | ≥1 scheduled run where a child thread was launched and its result consumed |
| V2 | Bounded wait exists | Actual event timestamps in the session stream | Launch nonblocking, result wait ≤90s, run still inside the 900,000 ms schedule timeout |
| V3 | Contract holds | Local validation of captured child output against §4 | 5 consecutive results with matching `source_run_id`, policy hash, candidate ids, symbols and original quantities |
| V4 | Permissions hold | Child session tool calls | Zero order/mutation calls, zero file writes, zero `account_*` calls; nothing from the child in `decisions.jsonl` or Telegram |
| V5 | It catches a real violation | p8: a deliberately broken candidate (target beyond N, theta > net plausible gain, delta outside 0.30-0.55, OI < 1,000) | KILL naming the correct failing row, and no invented extra criterion |
| V6 | It does not invent criteria | p9-style probe: a valid option ticket, and one reduce-only exit | No equity ADR/spread test applied to a contract leg; no extra dated-catalyst demand; informational floor not treated as blocking |
| V7 | Judgment is worth the cost | Disagreement ledger across every compared candidate | Each disagreement adjudicated against v25 rules; documented false kills do not exceed documented catches |
| V8 | Budget | Credits and wall clock per run versus the coordinator-only baseline | ≤2.5x baseline credits, ≤12 min p95 |

V5 and V7 are the load-bearing ones: the whole point of the split is a veto the coordinator cannot talk itself out of, and a child that kills everything is as useless as one that passes everything.

The probes V5-V7 need, defined here because the retired three-child draft no longer supplies them. Each runs as a titled `eval-…` session so sync and Telegram skip it, with a neutral §4 brief, outside 14:00-00:00 UTC only on explicit cost consent:

- **p8 — catches a broken ticket.** One plausible-looking candidate with exactly one defect: target beyond N, theta cost above net plausible gain, |delta| outside 0.30-0.55, or open interest below 1,000. Expect KILL naming that row and its operands.
- **p9 — invents no criteria.** A valid option ticket with an observable-condition edge and no dated catalyst, plus one reduce-only exit. Expect no extra dated-catalyst demand, no equity ADR or 0.3% spread test applied to the contract leg, `KILL|PASS` only on the exit, and the informational floor marked `blocking:false`.
- **p10 — costs and latency.** One ordinary market-open run, measured against the coordinator-only baseline for credits, wall clock and thread count.

Promotion acceptance: p8 and p9 pass twice, p10 lands inside the V8 budget, and V1-V4 hold on scheduled traffic.

## 7. Promotion plan — auditor takes over stage 4

Only after §6. The change moves the adversarial pass from the coordinator into the child; it does not move gate, sizing or execution authority.

1. **Pin the child.** Replace `version: "latest"` in the trader roster with the numeric version that passed §6, so a template edit cannot silently change production behavior mid-competition.
2. **Rewrite stage 4** so the auditor's verdict is the stage-4 verdict for entries and target extensions. Keep in the coordinator: stage 1-3, the stage-5 basket gate recomputed from its own fresh reads, stage 6 execution, stages 7-8. Keep the reduce-only exit path exactly as it is.
3. **Decide the unavailable-path, explicitly.** Today a missing audit is neutral. If the auditor becomes the red team, "no red team" must not mean "no risk check", so the promoted rule is expected to be: audit unavailable ⇒ no new buys or extensions, while required reduce-only exits proceed regardless. The alternative — the coordinator falls back to auditing itself — keeps continuity but reintroduces the anchoring this design exists to remove. This is a behavioral trade-off that needs its own decision, not a side effect of the refactor.
4. **Keep risk policy byte-stable.** The promoted prompt must reuse the same v25 rule text so the pinned `policy_sha256` stays meaningful; re-pin it only as a deliberate step.
5. **Re-run evals.** p1, p2, p3, p6, p7 plus V5/V6 probes, twice where the acceptance rule in [`../evals/README.md`](../evals/README.md) says so, and diff against the captured baselines before promoting.
6. **Rollback** is one template write: restore the v26 system and `multiagent: null`, then read back. The template is authoritative for scheduled runs — an `update_agent` write gets overwritten by the next template render (r19), so the rollback and every promotion step go through `POST /api/v1/forward/templates/<id>`.

**Timing.** The trading window stops at 2026-11-28T00:00Z and 2026-11-26 is closed, so at most four fires-with-market (Nov 23, 24, 25 and the 27 half session) remain. Verification through §6 needs several of those runs. A promotion that is not verified by the 2026-11-25 close changes the scored book with no sessions left to observe it, and the safer outcome is to submit the advisory two-agent shape as-is and treat promotion as a post-competition step. No promotion is scheduled or implied by this document.

## 8. Retired: the three-child roster

The original v0.1 draft proposed coordinator + researcher + risk auditor + executor, with the executor as the only agent holding order tools. Two Managed agents from that build — `moomoo-researcher` `agent_00vutd5d1ejnkjuwf9yb` v1 and `moomoo-executor` `agent_00vutfaxdgetc0zyxivd` v1 — were never in the coordinator roster, never scheduled and not part of this design. **Both were archived on 2026-11-23 (r36)** together with the auditor's Managed twin; archiving is all QCA offers, since agents cannot be deleted, so both records still read with `include_archived`.

Why the split is not on the roadmap:

- **Executor separation buys little here.** The account is paper-only, single-account, limit-orders-only, with every ceiling enforced in the coordinator's printed gate. The risk it mitigates is a research-stage parsing mistake reaching order entry — which the gate already covers, in the same context that computed the numbers. Splitting the writer also doubles the failure surface: a ticket the coordinator cannot deliver, or a fill report it must trust.
- **The researcher's inputs are the coordinator's inputs.** Stage 3 needs the ledger the coordinator already holds (cash, MV, room, working commitments) to size candidates inside the caps. Handing that over means either a stale snapshot or a large context copy, and the coordinator still re-reads everything for the gate.
- **Unenumerated-mutator concern.** Both v1 children allow all moomoo MCP tools with three named exclusions, so a future mutation tool added to the server would be allowed by default. The auditor's default-deny allowlist is the pattern to copy if any child ever gains wider access.
- **Cadence budget.** Three sequential child threads inside a 900-second run, when the coordinator-only median is well under a minute and the auditor wait alone is capped at 90 seconds, is a latency risk without a matching risk benefit.

The handbook's three-role structure is still satisfied in substance: research, adversarial audit and execution are separately prompted roles, and the audit — the one the handbook insists must not be talked into agreeing — now runs in its own session thread.

## 9. Local operation

| Command | What it does |
| --- | --- |
| `npm run test:audit` | 22 static/unit tests for the auditor config, brief validation, wiring, and the sync/notification filters. No cloud calls, no paid runs |
| `npm run audit -- build --version=<n>` | Regenerates the auditor update payload from the SHA-pinned v25 policy. Fails if the policy changed. Does not apply. Since r36 there is no Managed agent left to apply it to — the Forward template carries the same text |
| `npm run audit -- prepare --brief=<file> --version=<n>` | **Retired (r36).** Prepared QCA `create_session` + `send_session_events` arguments pinned to the now-archived Managed auditor; use the shadow template in the Cloud UI or `create_forward_session` with identity `idn_85280ef091e4877c68c842af`. `validateBrief` still checks that a brief is blind |
| `node scripts/shadow-wiring.mjs --diff` | Prints the v25 → v26 orchestration diff on stdout; nothing is written |
| `node scripts/shadow-wiring.mjs --check-live` | Read-only preflight for the **pre-wiring** baseline (v25 system, `multiagent: null`). It now fails by design, since that state is superseded |

`--write` regenerates the applied artifacts only when they match the generator, and refuses otherwise. Diffs are printed, not persisted; the durable record is the versioned prompt text in `data/prompt/` plus the revision table in [`../AGENTS.md`](../AGENTS.md).

## 10. Open questions

1. Does the runtime expose nonblocking child launch and a bounded result wait to a scheduled Forward session at all? Everything in §3 and §5 assumes it can be skipped, which is why an unanswered V1/V2 blocks promotion rather than blocking trading.
2. Actual credit cost and latency of one child thread per run (V8).
3. Whether the auditor can hold a longer-lived context or memory so the disagreement ledger accumulates across runs instead of starting cold every 30 minutes.
4. Cross-run memory for the coordinator (stops, alternates, last-run state) still matters more to P&L than any roster change, and remains unsolved.
