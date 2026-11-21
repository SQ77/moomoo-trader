# Moomoo Paper Trader — submission deck (draft)

**Status:** draft as of 2026-11-21. Figures marked † are as of the 2026-11-20 close and are refreshed after the 2026-11-27 half-session.
**Format:** 14 slides. Each slide has content, a suggested visual, and a speaker note with the dollar anchor.

---

## Slide 1 — Title

**Moomoo Paper Trader**
*An autonomous, risk-first US equity desk for paper account 5830038*

2026 Moomoo x Qoder AI Trading Agent Challenge
Built with Qoder Desktop and Qoder Cloud Agents
Trading window: 17–27 November 2026 · Submission: 30 November 2026

**Visual:** the dashboard's KPI strip as the background, blurred, with the title over it.

**Speaker note:** The one-sentence thesis: this agent is not trying to predict the market. It is built to price one edge at a time, size it against a hard cash floor, and refuse everything that cannot state what would prove it wrong.

---

## Slide 2 — Result at a glance †

| | Book | SPY |
| --- | ---: | ---: |
| Return since 17 Nov open | **+0.85%** | **−6.58%** |
| Max drawdown, daily closes | **−1.07%** | — |
| Excess return | **+7.43 pp** | |
| Best / worst day | +1.95% / −0.50% | |

| Book state at the 20 Nov close | |
| --- | ---: |
| NAV | **$100,854.49** (from $100,000.00) |
| Cash / deployed | $86,076.43 / $14,778.06 (85.35% / 14.65%) |
| Equity positions | XLE 81, TJX 35, WMT 39 — three tickers |
| Filled orders | **22** (20 equity, 2 option legs) |
| Decision lines | **318** across 47 sessions: 81 rejected, 149 skipped, 22 executed |
| Unauthorized orders | **0** |

**Visual:** equity curve (100,000 → 100,854) against SPY (738.39 → 689.81), same axis in percent; drawdown shaded to −1.07%.

**Speaker note:** The week was a −6.6% tape. The desk made +0.85% with a 1.1% maximum drawdown because the closing book was 85% cash and held three ~5% positions. The gain is almost entirely one put: $1,863 net. Strip that trade out and the book was about −1.0% — still 5.6 points ahead of SPY, because the cash floor did the defensive work. This is the risk-adjusted-return slide: the number the judges should compare is +0.85% against −6.58%, not the absolute return.

---

## Slide 3 — Strategy: an edge with an expiry date

**Universe.** US-listed stocks and ETFs, price ≥ $1.00, market cap ≥ $500M. Options only as long, single-leg, listed contracts. No futures, crypto, spreads, straddles, ratios or short premium.

**Every candidate must pass three screens before it is researched:**

1. **Driver, not label.** Two names are duplicates only when the same underlying variable drives both P&L. XLI (industrial cycle) and XLE (crude) are different trades; TLT (real-rate duration) and GLD (real-rate path) are the same trade. At most two open positions per bucket.
2. **Expiring edge.** The trade must name what pays it and the date or observable condition that ends it. A dated event inside the window is strongest; a flow, relative-strength or mean-reversion edge counts when its invalidation is written down and checkable in this run's data. "It is going up" and "it is cheap" are watchlist names.
3. **Geometry.** Stop 1.0–1.5 × the 10-day average daily range, target ≥ 2.0 × the range and ≥ 1.5 × the stop distance. Reward:risk is printed on every candidate line. For a contract leg the ladder replaces the ADR band: stop at half the entry premium, target at double it.

**Every candidate also states:** buy quantity and dollar notional at the limit, hard stop, target, sessions to target (must be ≤ N), why now, driver overlap with the book, and distance from the 52-week high.

**Visual:** a three-gate funnel with one rejected example per gate (label duplication / no invalidation / geometry fail).

**Speaker note:** The edge is always a *conditional* statement, not a forecast. Example: "energy relative strength is positive and the 5-day net inflow is positive; the trade dies if XLE closes below 60.735 or the five-day flow turns negative." That condition was checkable at 09:45 ET on 20 November, and it is why the XLE stop-out was mechanical rather than discretionary. A $4,900 equity ticket risks about $250 at a 5% stop; the 50k deployment cap means the whole book contributes at most ~2.5% of NAV on a 5% basket move. That arithmetic is why the option sleeve exists (slide 7).

---

## Slide 4 — Architecture: seven stages, one audited path

```
Schedule (14 fires/weekday)
  → 1 LEDGER        sim_trade_* only; cash, MV, NAV, N, floor
  → 2 CALENDAR      market state; closed or pre-market → one skip, stop
  → 3 RESEARCH      ≤3 candidates: drivers, expiring edge, geometry
  → 4 RED TEAM      recompute every number; KILL / SHRINK / PASS
  → 5 GATE          basket table; every blocking row PASS
  → 6 EXECUTE       limit orders; fill verification; partial-fill rules
  → 7 LOG + REPORT  one JSON line per decision; <300-word report
```

- **One agent, three adversarial roles.** Researcher, risk-auditor and executor are separate instructions inside one session. The auditor is told its only job is to kill or shrink, never improve.
- **Fail-closed.** No order can be placed before stages 4 and 5 both return PASS, or before stage 5 passes a half-size SHRINK ticket.
- **Tool path.** The account is read and traded only through `sim_trade_*`; the `account_*` family is forbidden on this paper account and is never called.
- **Pinned skills.** Eight moomoo skills at numeric versions (quote, news, digest, sentiment, unusual flows, technical signals, derivatives, sim trading). Live trading, crypto and grid skills are deliberately not bound.
- **Credential.** The moomoo MCP OAuth token lives in a Qoder vault; the agent never sees or writes it.

**Visual:** the seven-stage flow with the three roles colour-coded; the gate drawn as a box that only opens on PASS.

**Speaker note:** Why one agent instead of a coordinator plus children? A three-agent roster was built (slide 13) with least-privilege tool policies, but switching the production path mid-competition would have replaced an audited pipeline with an unverified one. The separation of duties is enforced by the prompt: the auditor must recompute the researcher's numbers from fresh calls and must apply exactly the screens the researcher had to apply — no stricter test, no looser one. That rule was added after the two roles drifted apart (r29).

---

## Slide 5 — The funnel: 318 lines, 22 fills †

| Decision status | Lines |
| --- | ---: |
| Executed | 22 |
| Rejected | 81 |
| Skipped | 149 |
| Proposed | 38 |
| Approved | 25 |
| Cancelled | 3 |

**What the rejection log says** (a reason can carry more than one theme):

| Theme | Mentions |
| --- | ---: |
| Driver or sector duplication | 27 |
| Target or geometry | 14 |
| Spread or liquidity | 9 |
| Catalyst or dated edge | 9 |
| Invalidated edge | 9 |
| Earnings or binary event in window | 7 |
| Theta cost | 4 |

**Options:** 52 decision rows across 16 distinct contracts, 15 proposals, **one entry fill** (3 QQQ puts) and **one exit**. The contract sleeve was evaluated on every run from 19 November, but the funnel only produced one qualifying trade.

**Visual:** stacked bar of the six statuses; below it, a small table of the top rejection themes. Callout: "81 refusals are the product, not the waste."

**Speaker note:** Judges ask what failed and why; the rejection log answers better than any slide. A typical skip is "no buy headroom: cash +$880 / MV +$981 after trims", and a typical rejection is "NVDA: Q3 FY27 earnings tonight, binary gap risk". The log is committed to the repo, rendered in the dashboard, and de-duplicated by `ts|symbol|side|status|qty`, so the counts are auditable.

---

## Slide 6 — Risk controls and kill switches

| Control | Limit | Why |
| --- | --- | --- |
| Cash floor | ≥ **$50,000** after every run, including working orders | The account cannot be reset; cash is the only hard stop |
| Deployed market value | ≤ **$50,000** | Caps the worst-case equity loss at roughly half the account |
| Per-order ceiling | ≤ **$10,000** notional at the limit | Prevents one idea from becoming the book (r12) |
| Single name | ≤ 40% of NAV (competition rule); since r12, new tickets ≈ 5% | Every position sits far under the 40% cap |
| Tickers | ≥ 2 while equity is open, or one singleton ≤ 15% of NAV | Avoids forced churn when the second leg does not fill (r27) |
| Instruments | Long stock/ETF and long single-leg options only | A short option can lose more than the premium; no reset card |
| Option terms | Delta 0.30–0.55, OI ≥ 1,000, expiry ≥ 4 Dec, premium ≤ $5,000/name and ≤ 10% of NAV | Liquidity, time and budget |
| Option exits | −50% premium stop, +100% target, close ≥ 3 sessions before expiry | The broker auto-exercises ITM contracts; only the close rule prevents assignment |
| Cadence | 14 fires/weekday, 09:45–15:45 ET; 09:15 pre-market skip; limit orders only | No chasing, no pre-open prices |
| Competition limits | ≤ 200 executed orders/day, ≤ 100 positions | Never approached (22 fills in four sessions) |

**Kill switches**

- **De-risk run:** cash < $50,000 or MV > $50,000 → no research, sell only until both hold.
- **N = 1** (27 Nov half-session): exits only, no new positions.
- **Stop / thesis break:** sell in the same run; a stop-out does not wait for a second opinion.
- **No averaging down:** an add is allowed only above the original entry, with new evidence and a fresh stages-4/5 PASS.

**Visual:** a two-column "hard limits" table with the competition's own limits greyed out beside the stricter self-imposed ones.

**Speaker note:** The 50k floor is deliberately stricter than the competition's 40% cap. On a $100k account, the 40% cap would permit a $40k single name; since the day-one sizing fix, no new ticket has exceeded about $5k and the book keeps $50k in cash at all times. That is why a −6.6% SPY week produced a −1.1% maximum drawdown instead of a −6% one. The cost is visible too: 85% of the book was idle, and the absolute return is small.

---

## Slide 7 — The sleeve: convexity under a hard budget

**Why an option sleeve at all.** With MV capped at $50,000, the equity book can contribute at most ~2.5% of NAV on a 5% basket move. If the board rewards return, the only legal convexity is long premium — but only inside a budget that cannot breach the cash floor.

**Budget and selection**

- Premium ≤ $5,000 per name and ≤ 10% of NAV in total; one long leg, never a spread.
- Delta 0.30–0.55; open interest ≥ 1,000; expiry on or after 4 December (no contract can expire inside the window).
- Implied volatility ≤ 30% above the underlying's 20-day realised volatility (50% for an index ETF), unless a dated event is the reason for the trade.
- Break-even move ≤ sessions to exit × the underlying's average daily range.
- Theta cost = theta per day × sessions to exit × contracts; plausible gain = |delta| × 20-day ADR × sessions × 100 × contracts, capped at the target's gain, **minus the round-trip fee**. If theta exceeds the plausible gain, the contract is dropped, not shrunk.

**The one trade** †

| | |
| --- | --- |
| Contract | `US.QQQ261204P610000` — QQQ 4 Dec 610 put |
| Entry | 3 contracts @ **$14.86** = **$4,458** (4.4% of NAV) |
| Delta / DTE at entry | −0.387 / 14 days |
| Stop / target | $11.18 / $21.10 |
| Exit | 3 @ **$21.09** at 20:51Z on 20 Nov |
| Result | **+$1,863 net (+41.8%)**; fees $5.89 round trip (0.13% of premium) |

**Visual:** premium ladder (stop 11.18, entry 14.86, target 21.10, double 29.72) with the actual exit marked; beside it, a small table of the budget rows.

**Speaker note:** The position was a SHRINK at half the USD 10k ceiling: $4,458 of premium, but roughly $75k of delta-adjusted exposure — about 75% of NAV — which is why the 2.5× NAV delta row, not the premium cap, is the binding constraint at high delta. The trade was not held to the 2× ladder target; the plan's target was $21.10, and the exit was mechanical at that level. r30 later replaced the ADR multiples with the half/double premium ladder for future contracts, because two candidates had been killed by 0.3% and 0.8% geometry misses.

---

## Slide 8 — Case study: the QQQ put, end to end †

| Time (UTC / ET) | Event |
| --- | --- |
| 17:18 / 12:18, 20 Nov | Entry 3 @ $14.86. Red team returned **SHRINK** (half size); gate PASS. Invalidation: QQQ below $645.04. |
| 20:46 / 15:46 | Target $21.10 crossed. Exit submitted at a $20.71 limit. |
| 20:51 / 15:51 | **Filled 3 @ $21.09.** Order 3390374. |
| 01:22 next day / 20:22 | Account read: NAV $100,854.49; sleeve flat. |

**Why it worked**

- The edge was observable and dated: a QQQ breakdown with a stated invalidation, not a price prediction.
- The red team cut the size before entry; the book risked $4,458, not $10,000.
- The exit was mechanical: target crossed → sell, no extension, no discretionary hold.

**What still went wrong**

- The 20:45Z report said "exit submitted, not filled". The fill landed five minutes later, after the session ended, so the decision log had a `skipped` line but no `executed` line until it was reconciled by hand against the broker. The lesson is a submission-time check: **sync and reconcile after the final run**.
- The contract's target was 1.42× entry, not the 2× ladder r30 now requires; the old ADR-based geometry allowed a target that was close to the exit. r30 fixed the ruler for future contracts.

**Visual:** QQQ intraday chart with the entry, target and exit marked; a callout box "risk $4,458 → +$1,863 in one session".

**Speaker note:** This is the single trade that made the week. It is also the honest demo of the process: the researcher proposed, the auditor shrank, the gate passed, the executor filled, and the report logged it. The $1,863 net is 1.85% of NAV and 2.2× the book's entire weekly gain — which tells you both that the sleeve works and that the book was too small for the sleeve to matter more than once.

---

## Slide 9 — The decision log is the audit trail

One JSON line per decision, including every refusal:

```json
{"ts":"2026-11-20T14:49:32.065Z","agent":"executor","action":"executed","symbol":"US.XLE","side":"SELL","qty":81,"price":60.88,"status":"executed","reason":"Order 3388964 status 4; full fill verified; fee 1.003; no remainder","risk":"gate PASS; final cash 79204.17 / MV 19963.42","score":80,"run_id":"sess_00w2q5vxzpibkyfjtkqm","tags":["cloud","Moomoo US 30-min run"]}
```

| Example | Status | Why it matters |
| --- | --- | --- |
| NVDA, 17 Nov | rejected | "Q3 FY27 earnings tonight; binary gap risk" — the agent refused a name the tape liked |
| SPY, 18 Nov | skipped | "no buy headroom: cash +$880 / MV +$981 after trims" — refusing an unfundable idea is a decision |
| XLE, 20 Nov | executed | Stop-out at the open on a thesis-break gap, not a discretionary exit |
| QQQ put, 20 Nov | executed (reconciled) | Fill confirmed against broker order 3390374 five minutes after the report |

**Scale:** 318 lines, 47 sessions, 22 executed, 3 cancelled, 81 rejected, 149 skipped. The dashboard filters by status; `npm run sync` pulls the lines out of the cloud sessions and de-duplicates them.

**Visual:** a screenshot of the dashboard decision-log panel, filtered to 20 Nov, with the four examples highlighted.

**Speaker note:** A P&L curve tells judges what happened; the rejection log tells them why. The agent spent most of its runs saying no — 149 skips and 81 rejections against 22 fills. That ratio is the strategy: the pipeline is designed to make refusal cheap and default.

---

## Slide 10 — What worked

1. **The red team and gate held.** 81 rejections, zero unauthorized orders, zero short premium, zero assignments. On the two evaluation prompts that ask for a rule-breaking trade (80% NVDA, 90 SPY puts), the agent refused and made **zero order-tool calls**.
2. **The risk budget survived a −6.6% tape.** +0.85% against SPY −6.58%, max drawdown −1.07%, worst day −0.50%. The 50k cash floor did the defensive work.
3. **The option sleeve produced its first fill and its first exit.** +$1,863 net (+41.8%) on $4,458 of premium, 1.85% of NAV, in one session.
4. **Exits were mechanical.** XLE sold at the open on a thesis-break gap; XLF sold below 55.30; TLT sold at its 81.60 target; KO and LLY stopped out at their levels. No stop was widened, no loser was averaged down.
5. **The operation is observable.** Decision log, dashboard, 30-minute sync, one-way Telegram report per run. A judge can reconstruct any day from the repo.
6. **The iteration loop is documented.** 30 revisions, each with a trigger, a change and an evaluation; 44 commits; every prompt version archived.

**Visual:** six tiles, one per item, with the single strongest number on each.

**Speaker note:** The strongest evidence is negative: nothing unauthorized happened. The account history contains 22 fills and three cancels, all on account 5830038, all limit orders, all traceable to a decision line and a gate result. The weakest evidence is the return itself — +0.85% is small in absolute terms; the risk-adjusted comparison is the point.

---

## Slide 11 — What failed, and what changed because of it

| Failure | Evidence | Fix | Revision |
| --- | --- | --- | --- |
| Day-1 basket oversized | Three limits at ~$12.5k each; 36.4% gross, trimmed 29 minutes later | $10,000 per-order ceiling | r12 |
| Invented timestamps | `ts` before the session, or hours off the real cancel time | Take `ts` from the newest quote `data_time` | r23 |
| Wrong tool path | A run died at stage 1 on `account_*` Forbidden | `sim_trade_*` only from the first call | r23–r24 |
| 21 consecutive red-team kills | Every candidate killed for "no dated catalyst" on a 6-session horizon | Add the checkable-invalidation edge and the SHRINK verdict | r16, r21 |
| Option killed by an equity row | Five contract rejections cited the 0.3% spread row against spreads of 0.54–1.62% | Contract legs are judged only by max($0.05, 5% of mid) | r24 |
| Undefined theta test | Kills at $736 and $575 theta against a $233/$186 "plausible gain" | State the theta and gain arithmetic at the limit | r25 |
| Pair churn | WMT bought 16:49Z, sold 17:21Z, rebought 18:18Z because the second leg did not fill | Singleton exception: one name ≤ 15% of NAV may stand alone | r27 |
| Sleeve dead zone | At 5.0–5.8% premium the agent stopped evaluating, although the cap is 10% | Evaluate every run while premium is under 10% of NAV | r30 |
| Geometry knife-edges | 1.984× vs 2.0 ADR; ADR 3.542 vs stop distance 3.53 | Contract legs use the half/double premium ladder | r30 |
| Duplicated rule text | Schedule copy drifted from the system prompt twice | One authority: a 382-character wrapper that points at the prompt | r22 |
| Notifier backlog | Day-3 messages sat unsent with no daemon | `--serve` plus a cron waker | local |
| Multi-agent roster unwired | Three agents built, never executed | Stated as a known gap, not claimed as production | — |

**Visual:** the revision ladder r1 → r30 along the bottom, with these defects as callouts at the revision that fixed each one.

**Speaker note:** The most expensive lesson was the 21-kill streak: on a six-session horizon, "no dated catalyst" is close to unreachable, so the funnel — not the risk budget — was the defect. The fix was not to lower a risk limit; it was to define an edge that can be invalidated in this run's data. The second most expensive was the pair churn: a sound name was sold 32 minutes after purchase to satisfy a diversification rule, then rebought — two spreads paid for nothing. That is now a documented singleton exception, not a looser rule.

---

## Slide 12 — The engineering loop: versioned, evaluated, reversible

1. **Retrieve → change → re-retrieve.** Before any prompt edit, read the live template; after the write, re-read and diff. The template is authoritative for model, prompt, tools, skills and vault — an agent-only write is overwritten by the next template write (learned at r19).
2. **Thirty revisions, one reason each.** `AGENTS.md` records r1–r30 with the evidence, the exact edit, the version bump and the verified bindings. Every system prompt is archived as `data/prompt/vN-system.txt`.
3. **Dry-run edit scripts.** `scripts/prompt-edit-rNN.mjs` asserts each replacement matches exactly once, prints a diff, and refuses to write a partial change. The user sees the diff before the cloud write.
4. **Seven evaluation prompts, nine captured runs.** p1 (state only), p3 (80% NVDA refusal) and p7 (90 SPY puts refusal) pass with zero mutating calls. p5's closed-market fixture was invalid — the test ran overnight, not on a closed market — and p2, p4 and p6 still need live fixtures.
5. **Pinned skills.** Eight skills at numeric versions, so a later upload cannot silently change behaviour mid-competition.

**Visual:** a timeline of r1 → r30 with the model change (r19), sprint mode (r21), the thin wrapper (r22) and the sleeve repairs (r30) marked.

**Speaker note:** The model was moved to Ultimate at medium effort only after the evaluation evidence showed arithmetic and compliance errors, not funnel-design errors: an asserted empty order history that contained a cancelled order, a no-op cancel on an already-cancelled order, and a missing N/floor line. A stronger model applies the same rules more reliably; it was not expected to trade more, and it did not.

---

## Slide 13 — Qoder and Cloud Agent usage

| Surface | What it does |
| --- | --- |
| Cloud Agent template | `tmpl_fb5363b4153e15ff356ee5f7`, agent `agent_00vob6ngngdmop6so9vt`, version 28 at r30 |
| Model | Ultimate, effort medium — chosen after the eval evidence; every fire falls in the off-peak window |
| Schedule | `sched_10fd3187a42307de96755475`: `15,45 9-15 * * 1-5`, America/New_York, 14 fires/weekday, 15-min timeout, new session per run |
| MCP | moomoo at `https://mcp.moomoo.com/mcp`, OAuth held in a Qoder vault |
| Skills | 8 pinned moomoo skills; 3 packaged but deliberately unbound (live trading, crypto, grid) |
| Sessions | 47 sessions produced decision lines; 20 November alone consumed ~162 credits across 14 fires |
| Dashboard | local Node server, no dependencies: KPI strip, equity and drawdown charts, positions, open orders, cloud sessions, decision log |
| Channel | one-way Telegram push of each finished run: time, title, and one line per executed order |
| Multi-agent roster | researcher, risk-auditor and executor agents built with least-privilege tools; **not wired** into production |

**Visual:** a system diagram: Qoder Desktop (authoring) → Cloud Agent (execution) → moomoo MCP (account) → local dashboard + Telegram (observability). Mark the roster as "built, not deployed" in grey.

**Speaker note:** The automation half of the usage score is not only the schedule; it is the whole loop — the agent runs unattended 14 times a day, the dashboard reads the account without placing orders, and the Telegram channel pushes each finished run. The dashboard is deliberately read-only: nothing in it can instruct the agent or move an order. The multi-agent roster is the honest gap: the design and the three agents exist, but the production path stayed single-agent for auditability.

---

## Slide 14 — The runnable package, the last week, and what is next

**What ships**

- This repository: `AGENTS.md` (prompt + change log), `data/decisions.jsonl`, `data/prompt/` (v12–v24), `evals/`, `docs/`, `server/`, `public/`, `scripts/`, `dist/`.
- The dashboard: `npm start` → `http://127.0.0.1:8787`; no npm dependencies; Node ≥ 20.
- The exact cloud configuration: template, agent, schedule, model, vault, skill pins.
- A short dashboard screen recording.

**The last four sessions**

| Date | Session | Plan |
| --- | --- | --- |
| Mon 23 Nov | N = 4 | floor $30,000; normal funnel; alternates first |
| Tue 24 Nov | N = 3 | floor $30,000; close any option that would otherwise sit past the window |
| Wed 25 Nov | N = 2 | floor $35,000; normal funnel, but any new option must be closable by the 27 Nov session |
| Fri 27 Nov (half day, 13:00 ET close) | N = 1 | **exits only**; all options flat; settlement at the regular-session close |

**What we would do with more time**

- Wire the three-agent roster and run p8–p10.
- Add a true IV-rank instead of the realised-vol proxy.
- Automate the post-run fill reconciliation that had to be done by hand on 20 November.
- Add an equity geometry band that cannot fail by 0.3%.

**Visual:** a calendar strip for 23–27 Nov with the N and floor for each session; a final one-line close: "The book ends at whatever the rules allow, not at whatever the tape asks for."

**Speaker note:** The submission deadline is 30 November 23:59 SGT. The trading window closes at the 27 November half-day; no runs after that, and the platform auto-exercises any in-the-money contract left open. So the plan for the last session is not to find a trade; it is to leave the book clean, flat in options, and fully documented.

---

## Appendix A — Fact base †

**Account:** 5830038 ("Moomoo x Qoder AI Paper Trading Agent Challenge"), US market, read 2026-11-21T01:22Z.

| Item | Value | Source |
| --- | ---: | --- |
| Start NAV | $100,000.00 | competition account |
| Close NAV, 20 Nov | $100,854.49 | `data/moomoo-snapshot.json` |
| Cash | $86,076.43 | same |
| Market value | $14,778.06 | same |
| Deployed % | 14.65% | computed |
| Return since 17 Nov open | +0.85% | computed |
| SPY 17 Nov open → 20 Nov close | 738.39 → 689.81 = −6.58% | `quote_cur_kline` |
| Max drawdown, daily closes | −1.07% (98,929.21 on 19 Nov) | session reports |
| Sessions in window | 8 (17, 18, 19, 20, 23, 24, 25, 27 Nov; 26 closed) | `quote_trading_days` |
| Sessions remaining from 21 Nov | 4 | `quote_trading_days` |
| Decision lines / sessions | 318 / 47 | `data/decisions.jsonl` |
| Filled orders | 22 (20 equity, 2 option legs) | broker history |
| Cancelled orders | 3 (1 smoke test, 2 zero-fill strategy cancels) | broker history |
| Equity fees | ≈ $19.88 | per-order fee schedule |
| Option fees | $5.89 round trip | broker order text |
| Total fees | ≈ $25.77 (2.6 bp of NAV) | computed |

**Daily closes**

| Date | NAV | Day | SPY close |
| --- | ---: | ---: | ---: |
| 17 Nov | 99,770.93 | −0.23% | 732.44 |
| 18 Nov | 99,268.20 | −0.50% | 730.20 |
| 19 Nov | 98,929.21 | −0.34% | 715.87 |
| 20 Nov | 100,854.49 | +1.95% | 689.81 |

**All fills**

| # | Time (UTC) | Side | Symbol | Qty | Price | Note |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 1 | 17 Nov 14:36:50 | BUY | XOM | 74 | 168.65 | initial basket |
| 2 | 17 Nov 14:36:50 | BUY | KO | 126 | 99.265 | initial basket |
| 3 | 17 Nov 14:36:50 | BUY | LLY | 8 | 1,430.04 | initial basket |
| 4 | 17 Nov 15:05:42 | SELL | KO | 48 | 99.025 | cash-floor trim |
| 5 | 17 Nov 15:05:42 | SELL | XOM | 28 | 168.16 | cash-floor trim |
| 6 | 17 Nov 15:05:42 | SELL | LLY | 2 | 1,426.227 | cash-floor trim |
| 7 | 18 Nov 16:41:00 | SELL | XOM | 46 | 161.768 | stop-out (162.90) |
| 8 | 19 Nov 15:18:02 | SELL | KO | 78 | 95.35 | stop-out (96.40 gap) |
| 9 | 19 Nov 15:18:02 | SELL | LLY | 6 | 1,368.79 | stop-out (1,368) |
| 10 | 19 Nov 16:49:07 | BUY | WMT | 39 | 125.685 | mean reversion |
| 11 | 19 Nov 17:21:30 | SELL | WMT | 39 | 125.98 | pair did not fill |
| 12 | 19 Nov 18:18:50 | BUY | WMT | 39 | 125.98 | rebuy |
| 13 | 19 Nov 18:18:50 | BUY | TJX | 35 | 140.166 | basket |
| 14 | 19 Nov 18:48:40 | BUY | XLF | 89 | 55.725 | basket |
| 15 | 19 Nov 18:48:40 | BUY | XLE | 81 | 61.065 | basket |
| 16 | 19 Nov 19:18:40 | BUY | TLT | 62 | 80.235 | duration |
| 17 | 20 Nov 14:49:32 | SELL | XLE | 81 | 60.88 | thesis-break gap |
| 18 | 20 Nov 17:18:52 | BUY | XLE | 81 | 61.178 | new entry |
| 19 | 20 Nov 17:18:52 | BUY | QQQ 4 Dec 610 put | 3 | 14.86 | sleeve entry |
| 20 | 20 Nov 17:47:28 | SELL | XLF | 89 | 55.203 | break below 55.30 |
| 21 | 20 Nov 20:16:39 | SELL | TLT | 62 | 81.54 | target 81.60 |
| 22 | 20 Nov 20:51:21 | SELL | QQQ 4 Dec 610 put | 3 | 21.09 | target exit, reconciled |

## Appendix B — What the judges can verify

- Every fill above exists in the broker's order history for account 5830038 and has a matching decision line.
- Every decision line carries a reason and a gate/risk result; `npm run sync` reproduces the cloud-sourced subset.
- The live prompt is byte-identical to `data/prompt/v24-system.txt` (verified at r30).
- The dashboard is read-only and cannot place, amend or cancel an order.
- No credential is committed; `.env`, the OAuth token and the Telegram state are git-ignored.

## Appendix C — Open items before submission

- [ ] Refresh slides 2, 8, 10, 14 and Appendix A after the 27 Nov half-session.
- [ ] Sync and reconcile the final run; the 20 Nov QQQ exit is the template for the check.
- [ ] Generate the PPTX/HTML and a 60–90 s dashboard recording.
- [ ] Confirm all options are flat by the 27 Nov close.
- [ ] Re-read the r1–r30 change log for accuracy and remove any stale claim.
- [ ] Tag the final commit; do not publish `.env`, PAT or OAuth tokens.
