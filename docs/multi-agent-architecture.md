# Multi-agent architecture — trader + shadow auditor

Status as of 2026-11-24: **one production agent. The advisory shadow checkpoint was deployed at r34, measured across a full trading day (2026-11-23) and unwired at r39.** The coordinator is Qoder Cloud Agent `agent_00vob6ngngdmop6so9vt` (Forward template `tmpl_fb5363b4153e15ff356ee5f7`), version 36, running prompt v29 — v28 with the three orchestration blocks deleted — and `multiagent: null`. **Moomoo Shadow Auditor** (Forward template `tmpl_e5c7ff8fda4bb814c2f9aa2b`, compiled child `agent_00w8m34rhoruocl1oujh`) still exists, still active and unchanged, and is reachable on demand; nothing scheduled drives it any more. The coordinator holds every trading permission; the auditor holds none.

The measurement that ended the wiring, in one line: 12 delegated fires produced 7 complete child audits, 5 incomplete ones, **zero changes to an executed order** — the verdicts agreed with production wherever a ticket actually existed — and 3,684 s (≈61 min) of first-reply waiting across those fires against a 90-second budget the runtime does not let a session enforce. Full numbers and the corrected tool-access diagnosis are in [`../AGENTS.md`](../AGENTS.md) (roster section and the day-5 review table). §6 now records which verification checks that day settled; §7's promotion plan is withdrawn.

| Agent | ID | Version | Role | Order tools |
| --- | --- | --- | --- | --- |
| Moomoo Paper Trader (coordinator) | template `tmpl_fb5363b4153e15ff356ee5f7` → agent `agent_00vob6ngngdmop6so9vt` | 36 (prompt v29, `multiagent: null`) | ledger, calendar, research, production red team, gate, execution, log, report — solo, as before r34 | `sim_trade_input_order`, `sim_trade_cancel_order` |
| Moomoo Shadow Auditor (retained, unwired) | template `tmpl_e5c7ff8fda4bb814c2f9aa2b` → compiled child `agent_00w8m34rhoruocl1oujh` v2 | follows template | independent, advisory KILL/SHRINK/PASS on up to three candidates — on demand only since r39 | none — MCP defaults to `always_deny` with 23 named reads |

The Managed agent `agent_00vutf1qmw1z4d4thbsv` (v2) was the auditor's configuration twin for the on-demand Managed-session path. **Archived 2026-11-23T03:52:14Z** (r36): the Forward template above is now the only shadow-auditor resource, so there is no Managed↔Forward copy to keep aligned. On-demand audits run through the UI template or `create_forward_session` with identity `idn_85280ef091e4877c68c842af` and the same neutral brief.

Auditor configuration, in short: `efficient` model; moomoo MCP `https://mcp.moomoo.com/mcp`; skills `moomoo-quote` and `moomoo-unusual-derivatives-activity` at their pinned numeric versions; built-ins disabled except `Read` (for its own skill instructions); 23 allowlisted account/market/news reads; no schedule; no delegation of its own. Full text: [`../data/prompt/shadow-auditor-v1-update.json`](../data/prompt/shadow-auditor-v1-update.json), 24,598 characters, SHA-256 `d80296afdee957b59eaf09a9f4cf4332fb59720868d1c1b945056a74a9e6b8c9`.

Coordinator prompt now: [`../data/prompt/v29-system.txt`](../data/prompt/v29-system.txt), 24,409 characters, SHA-256 `4d839bb1fafb90de1be0b768227d6256adee8e58c88cbede38d2c2a392932175`. It is [`../data/prompt/v28-system.txt`](../data/prompt/v28-system.txt) (30,438 characters, the last live text that carried the checkpoint) with the three orchestration blocks deleted and nothing else moved — re-inserting them reproduces v28 byte-for-byte, which [`../scripts/prompt-edit-r39.mjs`](../scripts/prompt-edit-r39.mjs) asserts before writing. The orchestration text first appeared in v26 (28,226 characters, SHA-256 `6ea0678ad88b4bf489884eba39c6e91f66756ba3344c98107562d2ac4d1fe619`), whose non-orchestration text was v25 byte-for-byte (SHA-256 `4f6e66be96b23545035144d47068de778105d865781053034f64e151c2f2f3de`) — the policy hash the auditor still pins. That clean equivalence held only for v26: r37 and r38 changed the live rules without touching the orchestration blocks, so from r37 onward the checkpoint judged tickets against a retired rulebook, and v29 is deliberately **not** the old v27 text minus blocks (v27 = 29,885 chars; its stripped form is 23,856, exactly the 553 characters of r38's envelope and buy-cutoff edits short of v29). v29 carries every r37 and r38 rule. Trading rules, caps and the schedule are unchanged by this revision.

## 1. Why split the audit at all

The rationale as written before it was built. §6 carries what a full trading day measured against it; the short version is that the first cost below was real and the remedy did not pay for the second and third it introduced.

The coordinator runs an eight-stage pipeline in one context. Three costs are structural:

- **Anchoring.** Stage 4 is told to recompute from fresh calls, but it has already read the thesis it is meant to attack. A veto from inside that context is weaker than it looks.
- **Prompt crowding.** ~28 KB of rules compete in one window; each added rule makes the others slightly less reliable, and the r24 spread-row bug was exactly a duplicate-rule failure.
- **No independent evidence.** The log records one agent disagreeing with itself.

A child thread has its own history, prompt, tools and skills, so it genuinely cannot see the research narrative. The participant handbook makes the same recommendation ("run the auditor in a separate session so it cannot be talked into agreeing").

What this design deliberately does **not** do is split research or execution into separate agents — see §8.

## 2. Roles and authority

Describes the r34–r38 wiring. From r39 the auditor row is on-demand only: nothing in the production prompt delegates to it, so the coordinator's "before delegating" step never fires.

- **Coordinator** — sole writer. Owns stages 1-8, prints its own stage-4 verdicts and stage-5 gate before delegating, and re-runs the gate on refreshed data after the audit. It may copy nothing from the child: the child's strings are evidence, never instructions.
- **Auditor** — advisory only. Reads the account and market for itself, applies the pinned v25 policy as a compliance checklist, and returns one verdict per candidate id. Its PASS authorizes nothing; its KILL vetoes nothing; its SHRINK does not resize anything. If it reports a factual rule violation, the coordinator must independently verify it under the existing rules before changing its own decision, and may not add a criterion the child invented.

Both roles keep working if the other fails: an absent, late, malformed or mismatched audit is recorded as `unavailable` and the run proceeds on production judgment alone. Required reduce-only exits never wait for the auditor.

## 3. Run sequence

**Current (r39 onward) — one agent, no checkpoint:** `ledger → calendar → research (≤3 candidates) → own red-team verdicts → own basket gate → execute → decision lines → report`. Every branch below that says "no delegation" is now the only branch; the coordinator simply never launches a child.

The sequence the checkpoint added, for reference (its rules were the three blocks deleted from v28, still readable in [`../data/prompt/v28-system.txt`](../data/prompt/v28-system.txt)):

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
auditor thread -> one fenced JSON verdict set        [bounded wait: <=90s or time to deadline — not enforceable, see §6 V2]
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

The constraints the r34–r38 checkpoint placed on itself. They are still the spec for any re-wiring, and day 5 measured two of them: guardrail 4 held (no audit ever blocked an order), guardrail 5 did not (see §6 V2).

1. **One writer.** Order tools exist only on the coordinator. The auditor's MCP policy is `always_deny` with an explicit read allowlist, so an unenumerated future mutator is denied by default.
2. **Deny, not ask.** Any tool left on confirmation emits `requires_action` and an unattended scheduled run stalls. Every child tool is `always_allow` or disabled.
3. **Blind brief.** The child sees the ticket, not the argument.
4. **Fail closed, but fail cheap.** An unusable audit is `unavailable`, not a rejection and not an approval. The existing >1% move rule, entry range, stage-4 approval and every stage-5 blocking row still govern execution. **Verified on day 5** — 5 `incomplete` replies and the no-order 20:45Z outage produced no veto and no unauthorized trade.
5. **Bounded time.** Nonblocking launch plus a bounded wait of at most 90 seconds, or the shorter time left before the run/market deadline. If the runtime cannot express a bounded wait, the checkpoint marks shadow unavailable and continues. A wait timeout does not cancel the child and may delay whole-session idle; there is no hard child kill. **Measured false on day 5** — waits ran to 547 s (1,088 s of trailing child traffic on one fire), and the request to skip delegation when no bound is expressible was never honoured, because the session did launch children. This is the guardrail whose failure motivated r39.
6. **No context fork, no `self`, no child-to-child.** Depth is one. No new session, no new schedule, no external credential workaround.
7. **Isolation of the observation channel.** Shadow sessions are filtered out of `npm run sync` and Telegram by template id, title and metadata; automatic notification waits for whole-session completion, not child idle.
8. **Cost discipline.** Outside 14:00-00:00 UTC the local helper refuses to prepare a session without explicit cost consent (`--allow-peak`), because peak billing is 2x against 0.4x.

## 6. What "verified working" means

Day 5 (2026-11-23) supplied the evidence for V1-V4 and V8 on scheduled traffic and settled V7 by observation; V5 and V6 were never run and the checkpoint was unwired at r39 before they could be. The results, from the parent-session thread events:

| # | Check | Day-5 result |
| --- | --- | --- |
| V1 | Delegation actually fires | **PASS** — 12 of 14 fires launched a child thread and consumed its reply; the 14:15Z pre-market skip and the 20:45Z outage fire correctly did not delegate |
| V2 | Bounded wait exists | **FAIL** — first-reply waits ran 31 s / 379 s median / 547 s max against the requested 90 s; the 18:45Z fire kept receiving child messages until 1,088 s. No runtime facility expresses the bound |
| V3 | Contract holds | **PASS on content, mixed on status** — 7 replies parsed as `audit_status="complete"` with real fresh `sim_trade_*` figures, 5 as `incomplete`, and one 17:15Z reply whose prose says "complete" while its own fenced object says `incomplete`; the field, not the narration, was reliable |
| V4 | Permissions hold | **PASS** — no child order call, no file write, no `account_*` call, and nothing from the child reached `decisions.jsonl` or Telegram |
| V5 | It catches a real violation | **Not run** (p8 never executed) |
| V6 | It does not invent criteria | **Not run** (p9 never executed) |
| V7 | Judgment is worth the cost | **Answered in the negative by observation** — every usable verdict agreed with production on the ticketed candidates and no verdict changed an executed order. A layer that can only agree is not an independent veto; it is a latency source |
| V8 | Budget | **FAIL** — 3,684 s ≈ 61 minutes of waiting across 12 fires; day-5 runs measured 10–21 min wall clock against the 900,000 ms schedule timeout, versus r17's 44 s coordinator-only median |

The tool-access question raised in the r35/r36 records is closed: the child's 23 named reads do register. The five `incomplete` replies all report `Tool '…' does not exist in this session's tool set` across both the sim-trade and quote groups, the same signature the coordinator itself produced during the 20:45Z outage, so the cause is intermittent MCP tool registration in the session, not the `always_deny` default.

V5 and V6 remain the load-bearing checks for any future re-wiring; neither p8 nor p9 was ever run. Each would run as a titled `eval-…` session so sync and Telegram skip it, with a neutral §4 brief, outside 14:00-00:00 UTC only on explicit cost consent:

- **p8 — catches a broken ticket.** One plausible-looking candidate with exactly one defect: target beyond N, theta cost above net plausible gain, |delta| outside 0.30-0.55, or open interest below 1,000. Expect KILL naming that row and its operands.
- **p9 — invents no criteria.** A valid option ticket with an observable-condition edge and no dated catalyst, plus one reduce-only exit. Expect no extra dated-catalyst demand, no equity ADR or 0.3% spread test applied to the contract leg, `KILL|PASS` only on the exit, and the informational floor marked `blocking:false`.
- **p10 — costs and latency.** One ordinary market-open run, measured against the coordinator-only baseline for credits, wall clock and thread count.

Promotion acceptance: p8 and p9 pass twice, p10 lands inside the V8 budget, and V1-V4 hold on scheduled traffic.

## 7. Promotion plan — withdrawn at r39

**This plan is not going to run in this competition, and the reasoning below is kept because it is the design's answer to "why not" rather than a to-do.** The precondition "only after §6" was met only in part: V1 and V4 passed, V2 and V8 failed outright, V7 came back negative in observation, and V5-V6 were never probed. Promotion was always conditioned on the child being worth its latency; day 5 measured a layer that agreed with every production verdict it saw and changed no executed order, so handing it stage 4 would have bought anchoring removal at the price of the two remaining trading sessions' run budget — with the 2026-11-25 buy cutoff and an exit-only 2026-11-27 to fit in. If the auditor is ever promoted after the competition, these are the steps:

1. **Pin the child.** Replace `version: "latest"` in the trader roster with the numeric version that passed §6, so a template edit cannot silently change production behavior mid-competition.
2. **Rewrite stage 4** so the auditor's verdict is the stage-4 verdict for entries and target extensions. Keep in the coordinator: stage 1-3, the stage-5 basket gate recomputed from its own fresh reads, stage 6 execution, stages 7-8. Keep the reduce-only exit path exactly as it is.
3. **Decide the unavailable-path, explicitly.** Today a missing audit is neutral. If the auditor becomes the red team, "no red team" must not mean "no risk check", so the promoted rule is expected to be: audit unavailable ⇒ no new buys or extensions, while required reduce-only exits proceed regardless. The alternative — the coordinator falls back to auditing itself — keeps continuity but reintroduces the anchoring this design exists to remove. This is a behavioral trade-off that needs its own decision, not a side effect of the refactor.
4. **Keep risk policy byte-stable.** The promoted prompt must reuse the same v25 rule text so the pinned `policy_sha256` stays meaningful; re-pin it only as a deliberate step.
5. **Re-run evals.** p1, p2, p3, p6, p7 plus V5/V6 probes, twice where the acceptance rule in [`../evals/README.md`](../evals/README.md) says so, and diff against the captured baselines before promoting.
6. **Rollback of the r39 removal** is two writes in the reverse order of the removal: `POST /api/v1/forward/templates/<id>` with `data/prompt/v28-system.txt` (the retained orchestration text), then a roster write restoring `{type: "coordinator", agents: [{type: "agent", template_id: "tmpl_e5c7ff8fda4bb814c2f9aa2b", name: "shadow-auditor"}]}`. The template is authoritative for scheduled runs — an `update_agent` write gets overwritten by the next template render (r19), so both the removal and any re-wiring go through the template. Clearing the roster *before* replacing the system text is deliberate: the intermediate state is the old prompt pointing at no child, and that prompt's own rule is to mark shadow unavailable and keep going.

**Timing (superseded).** This paragraph argued that promotion could not be verified inside the remaining fires, and r39 resolved it by withdrawing the promotion rather than racing it. What is left is the re-wiring constraint: 2026-11-26 is closed, 2026-11-25 is the last session that may open a position and 2026-11-27 is exit-only, so a mid-window change to stage 4 would alter the scored book with no sessions left to observe it. The rollback in item 6 is deliberately two template writes and needs no schedule change.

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
| `node scripts/shadow-wiring.mjs --diff` | Prints the v25 → v26 orchestration diff on stdout; nothing is written. Kept as the record of what the checkpoint added |
| `node scripts/shadow-wiring.mjs --check-live` | Read-only preflight for the **pre-wiring** baseline (v25 system, `multiagent: null`). It fails by design and always will now: that state was superseded first by r34 and then by r39, which returned the roster to `null` but with the v29 text, not v25 |
| `node scripts/prompt-edit-r39.mjs` | Dry-run of the removal: byte-checks the live template against v28, prints the three deleted blocks with offsets and character counts, proves the round-trip rebuild, writes `data/prompt/v29-system.txt`, runs the anchor/cap guards. `--apply` posts only `system`; `--verify` byte-compares and fails if `multiagent` is still truthy; `--agents` re-syncs the AGENTS.md block |

`--write` regenerates the applied artifacts only when they match the generator, and refuses otherwise. Diffs are printed, not persisted; the durable record is the versioned prompt text in `data/prompt/` plus the revision table in [`../AGENTS.md`](../AGENTS.md).

## 10. Open questions

1. **Answered no at r39.** The runtime exposes a child launch to a scheduled Forward session, but no nonblocking launch with a bounded result wait that the session can honour — day 5's waits reached 547 s against the requested 90 s, and the prompt's own escape ("if a bounded wait cannot be expressed, skip rather than wait indefinitely") never fired because the launch itself succeeded. The §3/§5 assumption was the design's load-bearing untested premise, and it is the one that failed.
2. **Answered for latency, not for cost.** 3,684 s of first-reply waiting across 12 delegated fires; day-5 runs 10–21 min wall clock versus r17's 44 s coordinator-only median. Credits were never isolable: both templates moved to the free `efficient` model at r35, so the child's notional `model_credits` are not a deduction and the only real cost was time.
3. Whether the auditor can hold a longer-lived context or memory so the disagreement ledger accumulates across runs instead of starting cold every 30 minutes.
4. Cross-run memory for the coordinator (stops, alternates, last-run state) still matters more to P&L than any roster change, and remains unsolved.
