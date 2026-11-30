# Moomoo Paper Trader — the slides, explained

Companion to [`moomoo-paper-trader.pptx`](moomoo-paper-trader.pptx). One section per rendered slide, in deck order, carrying the tables, derivations and speaker notes that do not fit on the slide itself. This file is the master narrative and the source of record: every figure on a slide traces to a section here, and every figure here traces to `data/decisions.jsonl`, the broker's `sim_trade_history_order_list`, or `AGENTS.md`.

**Status:** **final** — the last figure set is the **2026-11-27 close**, the half session that ended the trading window. All 8 trading days (17, 18, 19, 20, 23, 24, 25, 27 Nov; 26 Nov closed) are in.
**Config of record:** Forward template `tmpl_fb5363b4153e15ff356ee5f7` → agent `agent_00vob6ngngdmop6so9vt` **v39**, system prompt **v31** (27,023 chars, SHA-256 `f12b5f569d7ea6c08adbe3cbd0158ffd1a7483d201bca0d1b5186b9ca7f38da8`), **45 revisions** (r1–r45) in `AGENTS.md`. The prompt was not changed after 25 Nov, so the final session ran the same rulebook as the penultimate one; the schedule was retired by the platform at 2026-11-27T20:46:13Z.
**Format:** **12 slides**, 16:9, no speaker notes in the file (judges read the slides), body type 12–17pt. The 14-section draft this was built from merged 11+12 into the honest-ledger slide and 13+14 into the usage/close slide, so the section numbers below match the PPTX indices exactly. The appendices are not rendered as slides; they are the evidence the slides rest on.

> **What the final render added, since 2026-11-25:** day 8 — the final half session — is in every number. NAV $100,656.06 → **$100,931.92** (+0.27% on a +1.62% SPY day), the book **+0.93%** against SPY **−1.36%** for **+2.30 pp** of excess, fills 55 → **58**, decision lines 602 → **657** across 108 sessions, and the **DE-RISK switch fired for the first and only time**: with no trade between the 25 Nov close (MV $64,886.31, $113.69 under the cap) and the reopen, names gapped up across the closed 26 Nov and the 09:45 ET recomputation printed **MV $65,021.99 against the $65,000 cap — a $21.99 breach caused by prices, not by an order**, so the fire sold TLT 120 at 81.86 and IEF 108 at 91.942 before it lost its tool registry mid-run. Three behavioural findings the earlier draft could only forecast are now measured: **of the five close-based invalidations written on the 25 Nov entries — XLE, AAL, MRK, KRE, TLT — four held at settlement and TLT's was the one that broke** (as did both stops); **both de-risk exits printed near the day's highs**, avoiding about $101 against the settle, while the XLV thesis-break exit at 183.325 finished $0.875 below a 184.20 close; and the **$10,000 ceiling question is now permanently untestable** — day 8 could not buy, so r40's sizing fix has exactly one governed session (slide 9). It also carries the closing data-quality reconciliation: the log's 60 `executed` lines against the broker's 58 fills are fully decomposed, and the two `symbol: null` skip lines the sync drops are named (slide 11, Appendix B).

---

## Slide 1 — Title

**Moomoo Paper Trader**
*An autonomous, risk-first US equity desk for paper account 5830038*

2026 Moomoo x Qoder AI Trading Agent Challenge
Built with Qoder Desktop and Qoder Cloud Agents
Trading window: 17–27 November 2026 · Submission: 30 November 2026

**Visual:** the dashboard's KPI strip as the background, blurred, with the title over it.

**Speaker note:** The one-sentence thesis: this agent is not trying to predict the market. It is built to price one edge at a time, size it against a hard cash floor, and refuse everything that cannot state what would prove it wrong. Eight sessions in, that produced **+0.93% against SPY −1.36%** on a book that spent four sessions under half-deployed, ended the last buying day at 64.5% of NAV with $113.69 left under its own cap, and finished the window 60% in cash because the final session's only legal action was to restore a limit the marks had broken.

---

## Slide 2 — Result at a glance (final, 2026-11-27 close)

| | Book | SPY |
| --- | ---: | ---: |
| Return since 17 Nov open | **+0.93%** | **−1.36%** |
| Max drawdown, daily closes | **−1.07%** | −6.6% (intra-window peak-to-trough) |
| Excess return | **+2.30 pp** | — |
| Filled orders | **58** | — |

| Book state at the final close | |
| --- | ---: |
| NAV | **$100,931.92** (from $100,000.00) |
| Cash / deployed MV | $60,468.45 / $40,463.47 (59.9% / 40.1%) |
| Envelope headroom | cash **+$25,468.45** over the $35k floor · MV **$24,536.53** under the $65k cap |
| Equity positions | **8 tickers** — AAL, DIA, KRE, MRK, TJX, XLE, XLK, XLP |
| Largest name | XLE $8,078.77 = **8.0% of NAV** (cap 40%) |
| Option sleeve | **flat at the end** — 0 contracts, nothing could auto-exercise into the close |
| Decision lines | **657** across 108 cloud sessions: 203 rejected, 253 skipped, 60 executed |
| Unauthorized / margin / short-premium events | **0** |

**Visual:** equity curve (100,000 → 100,931.92) against SPY (738.39 → 728.32) on a common percent axis from the 17 Nov open; drawdown shaded to −1.07%; vertical rules marking day 4 → day 5 where the envelope loosened, 25 Nov where the buy cutoff bites, and 27 Nov where the de-risk switch fired.

**Speaker note:** Three facts carry this slide. First, the defensive property held: −1.07% maximum drawdown through a tape that took SPY down about 6.6% intraday, and the book is up after eight sessions. Second, the offense is small — +0.93%, +2.30 pp of excess — and the reason is visible on slide 3: the desk was under-deployed by design for four sessions, spent three catching up, and was forced back to 40% deployed on the last one by its own cap. Third, the P&L decomposition reconciles, and this time it reconciles *exactly*. The broker's own arithmetic closes to a thousandth of a dollar: NAV − $100,000 = **+$931.921** = **+$772.487 unrealized** on the eight surviving lots (the position list's own column sum) **+ $159.434 realized** across the 26 closed lots. Day 8 alone booked **−$137.14** of realized by that identity, against **−$136.13** from its three fills' own arithmetic (TLT −$100.80, IEF −$40.82, XLV +$8.51 gross, $3.01 of fees) — a $1.01 residual, 0.001% of NAV. The caveat that matters is still inside that realized number: **$574.77 of it is one KO lot whose cost basis we cannot explain from the tape** (slide 11). Strip it and cumulative realized is **−$415.34**, the reported NAV is about $548 too high, and the return is roughly **+0.38%** — still against SPY's −1.36%. The book ended 60% in cash not because the model turned cautious but because the final session's only permitted action was to restore a deployment cap that prices had broken.

---

## Slide 3 — The story the numbers tell: four phases

| | Days 1–4 (17–20 Nov) | Days 5–6 (23–24 Nov) | Day 7 (25 Nov, last buying day) | Day 8 (27 Nov, final half session) |
| --- | --- | --- | --- | --- |
| Prompt version | v3 → v25 | v27 → v30 | **v30 → v31** (r40, r42) | **v31, unchanged** — no revision owed or made |
| Cash floor / MV cap | $75k/$25k → **$50k/$50k** | **$35k/$65k** (r38) | $35k/$65k, unchanged | $35k/$65k, unchanged — **and the cap broke** |
| Deployment at close | 14.7% of NAV | 54.3% of NAV | 64.5% of NAV | **40.1%** of NAV |
| Distinct equity tickers | 3 → 2 | 9 → 11 | **11** (4 names recycled) | **8** (IEF, TLT, XLV exited) |
| Fills | 22 | 23 | **10** (5 buys, 5 sells) | **3** (0 buys, 3 reduce-only sells) |
| Red-team verdicts | mostly KILL | PASS/SHRINK | 4 entry PASS + 1 entry SHRINK + 5 reduce-only exit PASS; 45 rejections, **31 lines citing a KILL** | **3 exit PASS, 0 candidate PASS** — the entry path was closed by the cutoff; 6 rejections, 29 skips |
| Average equity buy ticket | $12,143 → $4,931 | $4,802 → $4,395 | **$6,771**, max **$9,970.56** | **n/a** — no buy was legal |
| Book return that day | −0.50% … +1.95% | +0.19% / −0.10% | **−0.28%** | **+0.27%** |
| SPY that day | −1.96% … −3.64% | **+4.71%** / −0.49% | −0.29% | **+1.62%** |

**What the funnel was doing.** Through day 4 the desk was correctly defensive: it refused 81 candidates, held $86k of cash, and lost 1.07% while SPY lost 6.6%. From day 5 the leaderboard was disclosed to rank on **raw return**, so the sprint rules (r21, r37, r40) widened the funnel — but the book missed the +4.71% rally on 23 Nov because it was still 49% deployed at the open. Day 7 is the mirror image: with the cap binding, the desk rotated (sold SPY, XME, GDX, KO at their levels) and re-deployed into 11 names, and matched SPY to the basis point on a flat day. Day 8 has no funnel at all: the stage-2 buy cutoff and N = 1 turned the session into an audit, and the one action the rules compelled was to **sell**, because the 25 Nov close sat $113.69 under the deployment cap and two days of marks erased it.

**The sizing finding — asked on day 6, answered on day 7, closed as untestable on day 8.** The sprint changes were supposed to raise both the hit rate and the ticket size. They raised the hit rate; the ticket size did not move. Of day 6's eight equity buys, **five landed between $4,938.86 and $4,963.20** — within about $60 of the $5,000 SHRINK cap — and the other three at $2,963.52, $3,010.80 and $4,429.86; **none reached the $10,000 ceiling**, and the largest equity buy of days 3–6 was $4,996.71 (XME). r40 (applied 2026-11-25T02:04Z, four fires before the open) made a SHRINK objection a *printable measurement* and required a PASS to size at the ceiling. **Day 7's five buys:** `IEF 108 @ 92.32 = $9,970.56` and `TLT 120 @ 82.70 = $9,924.00` — both PASS at the ceiling, where days 3–6 never produced a buy above **$4,997**; `XLP 55 = $5,080.63` cut on a printed operand ("below the 108-share ceiling solely on **mv_room 5157.75**"); `XLK 26 = $3,988.24`, cut on an operand printed on the verdict line itself (`cuts: mv_room 4,145.22 (binding), cash_room 4,836.97, fee 0.99 -> budget 3,996.20 = 26 sh`); and `DIA 10 = $4,892.65` as a SHRINK whose objection is two measurements — "4.53% below declining MA20 513.39" and "5-day main-order net −1.66M vs +125.10M on 24 Nov" — with the refutation written down ("close >500 with positive main flow"). **The finding closes on its one governed session: two tickets took the full ceiling, the three that did not each name the operand that cut them, and the silent $5,000 undersizing of days 5–6 is gone.** Day 8 could not add a second observation — with new buying forbidden by the cutoff, r40's ceiling had no further chance to be tested, and the two ceiling tickets it produced (IEF, TLT) were the two positions the final session was obliged to sell, for **−$141.62 gross**.

**What day 7 and day 8 together cannot show.** The two ceiling tickets came at 11:25 and 11:51 ET on 25 Nov; by 13:23 ET the book was **$89.48 under the $65,000 MV cap**, so no further buy above that was legal and the last two entries were mv-room-sized by construction. r40 is proven to change behaviour; it is not proven to raise deployment, because on its first day the deployment cap — not the auditor — became the binding constraint, and on its second day buying was illegal.

**Visual:** a four-panel bar chart — deployment % of NAV per session, and average equity ticket size per session against the $10,000 ceiling as a dashed line. The ticket-size panel is the punchline: a flat line at ~$4,950 for four sessions, two bars that reach the dashed line on 25 Nov, and an empty column on 27 Nov labelled "no buy legal".

**Speaker note:** This is the most honest slide in the deck and the one I would defend hardest. A rule that is written into a 27,000-character prompt is not in force until the model actually applies it. We measured that: day 5's review said "PASS is now the default," and day 6's fills proved the default was still SHRINK in behaviour even though the text said otherwise. The fix was not to loosen a risk limit — every numerical cap is unchanged — it was to make the objection that produces a SHRINK a *printable measurement* instead of an adjective. Day 7 was the last session that may open a position, so we found out in production rather than in a draft: two tickets reached the ceiling for the first time in the competition, and all three sub-ceiling buys named the operand that cut them. The residual is not a reporting defect but an untestable one — whether the ceiling holds on a day with real headroom, because the cutoff closed the next day.

---

## Slide 4 — Strategy: an edge with an expiry date

**Universe.** US-listed stocks and ETFs, price ≥ $1.00, market cap ≥ $500M. Options only as long, single-leg, listed contracts. No futures, crypto, spreads, straddles, ratios or short premium.

**Every candidate must pass three screens before it is researched:**

1. **Driver, not label.** Two names are duplicates only when the same underlying variable drives both P&L. XLI (industrial cycle) and XLE (crude) are different trades; TLT (real-rate duration) and GLD (real-rate path) are the same trade. At most two open positions per bucket, one new name per run into an occupied bucket. Since r37 a long single-leg contract does **not** consume an equity bucket slot, but its signed delta is stated against that bucket's directional exposure.
2. **Expiring edge.** The trade must name what pays it and the date or observable condition that ends it. A dated event inside the window is strongest; a flow, relative-strength or mean-reversion edge counts when its invalidation is written down and checkable in this run's data. "It is going up" and "it is cheap" are watchlist names.
3. **Geometry.** Equity: stop 1.0–1.5 × the 10-day average daily range, target ≥ 2.0 × the range and ≥ 1.5 × the stop distance. Contract leg: stop at half the entry premium, target at double it — reward:risk 2.0:1 by construction, with theta and break-even replacing every ADR multiple (r30).

**Every candidate also states:** buy quantity and dollar notional at the limit, hard stop, target, sessions to target (must be ≤ N), why now, driver overlap, and distance from the 52-week high.

**Visual:** a three-gate funnel with one rejected example per gate, using real log lines across 203 rejections (non-exclusive mentions, `submission/README.md` publishes the classifier): gate/cap 94, edge or invalidation 79, driver duplication 69, geometry 64.

**Speaker note:** The edge is always a *conditional* statement, not a forecast. Real examples from the fills' own order text: `XLE82 stop58.75 tgt63.15 inv close<59.56 or EIA build` and `KRE71 flow+84.8M5d stop68.47 tgt72.22 inv close<68.32`. Both are checkable in that run's data, which is why the stop-outs were mechanical rather than discretionary — the 25 Nov fire that opened the session sold SPY, XME and GDX on exactly those printed invalidations, and the same fire refused to add to XLE because "last 60.48 below entry cost 60.323 basis — never average down". Against a $64.9k book, the whole equity sleeve contributes roughly 3.2% of NAV on a 5% basket move — that ceiling on the downside is also the ceiling on the upside, and it is why the sleeve exists (slide 8).

---

## Slide 5 — Architecture: seven stages, one audited path

```
Schedule (14 fires/weekday, 09:45–15:45 ET)
  → 1 LEDGER        sim_trade_* only; cash, MV, NAV, N, floor
  → 2 CALENDAR      market state; closed or pre-market → one skip, stop
  → 3 RESEARCH      ≤3 candidates: drivers, expiring edge, geometry
  → 4 RED TEAM      recompute every number; KILL / SHRINK / PASS
  → 5 GATE          basket table; every blocking row PASS
  → 6 EXECUTE       limit orders; fill verification; partial-fill rules
  → 7 LOG + REPORT  one JSON line per decision; <300-word report
```

- **One agent, three adversarial roles.** Researcher, risk-auditor and executor are separate instructions inside one session. The auditor's only job is to kill or shrink, never to improve the researcher's case — and it must recompute every number from fresh `sim_trade_*` and quote reads.
- **Fail-closed.** No order exists before stage 4 returns PASS and stage 5 prints a basket gate PASS, or stage 4 returns SHRINK and the gate passes at the reduced size.
- **Same ruler on both sides.** Stage 4 verifies exactly the screens stage 3 defined, with instrument-specific tests never substituted (r24, r29, r30). This was written after the two roles drifted and the equity 0.3% spread row killed five contract legs that the option row passed.
- **Tool path.** The account is read and traded only through `sim_trade_*`; the `account_*` family returns 401/403 on this paper account and is forbidden outright.
- **Pinned skills.** Eight moomoo skills at numeric versions. Live trading, crypto and grid skills are deliberately not bound.
- **Credential.** The moomoo MCP OAuth token lives in Qoder vault `vault_00vo6s0soahog9hx3l2u`; the agent never sees or writes it.

**Visual:** the seven-stage flow with the three roles colour-coded; the gate drawn as a box that only opens on PASS; a small "no order path exists before stage 5" bracket.

**Speaker note:** Why one agent instead of a coordinator plus children? We built the children twice. The 2026-11-18 draft was a researcher/risk-auditor/executor trio; the executor was the only one holding order tools. A second form — an advisory shadow auditor — was wired into production and run for a full trading day. Both answers are on slide 10, and the reason the production path stayed single-agent is auditability, not convenience: 657 decision lines all carry one session id, and one prompt version explains all of them.

---

## Slide 6 — Risk controls and kill switches

| Control | Limit | Why |
| --- | --- | --- |
| Cash floor | ≥ **$35,000** after every run, including working orders | The account cannot be reset; cash is the only hard stop (r7 set $75k, r8 $50k, r38 $35k). The 25 Nov close left **$769.75** above it; the final close ended **$25,468.45** above it |
| Deployed market value | ≤ **$65,000** | Caps worst-case equity loss at roughly two-thirds of the account. It bound on 25 Nov (**$113.69** of room at the close, $89.48 by 13:23 ET) and was **breached on 27 Nov by $21.99** — by marks, not by an order — which fired the de-risk switch |
| Per-order ceiling | ≤ **$10,000** notional at the limit, and ≤ $10,000 per name per run | Prevents one idea becoming the book (r12) |
| Single name | ≤ 40% of NAV (competition rule); largest holding ever **9.9%** (IEF, $9,942.48, exited 27 Nov), final largest **8.0%** (XLE, $8,078.77) | Never approached |
| Tickers | ≥ 2 while equity is open, or one singleton ≤ 15% of NAV | Avoids forced churn when the second leg does not fill (r27) |
| Instruments | Long stock/ETF and long single-leg options only | A short option can lose more than the premium; no reset card |
| Option entry | Delta 0.30–0.55, OI ≥ 1,000, expiry ≥ 4 Dec, IV ≤ 1.30 × RV20 (1.50 × for an index ETF) | Liquidity, time, and no IV-crush entry |
| Option budget | Premium ≤ $5,000/name and ≤ 10% of NAV; delta-adjusted exposure ≤ 2.5 × NAV | The delta row binds before the premium row at high delta |
| Option spread | ≤ max($0.05, 5% of mid) for a single stock, ≤ max($0.10, 8% of mid) for an index ETF with the limit inside the quote | Two-tier test added at r37 after 14 width kills |
| Option exits | −50% premium stop, +100% target, close before any underlying binary event and ≥ 3 sessions before expiry | The platform **auto-exercises ITM contracts** and force-liquidates when cash is short (r28) |
| Cadence | 14 fires/weekday, 09:45–15:45 ET; 09:15 pre-market skip; limit orders only | No chasing, no pre-open prices |
| Buy cutoff | **2026-11-25** was the last session that may open a position | Respected: the day's five entries all printed the "N=2 exit 1127" runway on their order text, and 27 Nov placed **no buy** — its only three orders were reduce-only sells |
| Competition limits | ≤ 200 executed orders/day, ≤ 100 positions | Never approached (15 fills in a day at most; 8 positions at the final close) |

**Kill switches**

- **De-risk run:** cash < $35,000 or MV > $65,000 → no research, reduce-only sells until both hold, restore before any buy. **Fired once, on 27 Nov,** at MV $65,021.99 against the $65,000 cap; the two forced exits were IEF and TLT.
- **N = 1** (27 Nov half-session, 13:00 ET close): exits only — stop-outs, target exits, thesis breaks, floor restoration. This overrides every replacement, sleeve-search and deployment-pressure instruction.
- **Stop / thesis break:** sell in the same run; a stop-out does not wait for a second opinion. Fired twice on 27 Nov: IEF's 91.88 stop breached in the opening prints, and MRK's 138.00 invalidation held to the close (it closed 141.32 and was kept).
- **No averaging down:** an add is allowed only above the original entry, with new evidence and a fresh stages-4/5 PASS. Never roll or add to a losing option.

**Visual:** a two-column "hard limits" table with the competition's own limits greyed out beside the stricter self-imposed ones; the envelope history $75k → $50k → $35k as a small step chart.

**Speaker note:** The envelope is the only thing on this slide that moved during the competition, and it moved **once**, at r38, from $50k/$50k to $35k/$65k. Measured before the change: cash $57,363.97 / MV $43,660.69, so the cap — not the floor — was binding, and effective market beta was about 0.39 × NAV. The loosening took new-buy room from $6,339 to $21,339 and beta to about 0.62, which is +$626 per +1% index day and about −3.1% of NAV on a −5% day. We chose the middle of three envelopes offered and wrote the arithmetic down first. Every other row above is unchanged since it was introduced. What day 7 proves is that the limits are load-bearing rather than decorative: the book closed $113.69 under the cap and $769.75 above the floor, and the last two entries of the competition were sized by **printed `mv_room` operands** ($5,157.75 and $89.48), not by the $10,000 ceiling. What day 8 adds is the only switch on this slide that ever fired for real. At the 09:45 ET recomputation stage 1 printed **MV $65,021.99 against the $65,000 cap**, i.e. DE-RISK, and the account had not traded since the 25 Nov close — **no position was added, no order was working; two sessions of marks crossed the line**. The run did what the switch says: no research, no buys, reduce-only sells through the dedicated exit audit, and MV restored to $40,463.47 by the close. The honest reading is that a cap sized as a *trade* constraint is also a *market-value* constraint, and on the day the book could not buy its way back under it, the rule made the desk sell its two best recent names near their highs — IEF $91.942 against a $92.32 entry, TLT $81.86 against $82.70 — for **−$141.62 gross**. That is the cost of the switch working correctly.

---

## Slide 7 — The funnel: 657 lines, 58 fills

| Decision status | Lines |
| --- | ---: |
| Skipped | 253 |
| Rejected | 203 |
| Proposed | 73 |
| Approved | 65 |
| Executed | 60 |
| Cancelled | 3 |

**Lines per session-day:** 53 (17 Nov) · 41 (18) · 107 (19) · 118 (20) · 96 (23) · 88 (24) · 107 (25, of which **8 are the closed-day 26 Nov stops**) · **47 (27)**, written by **108** cloud sessions.

**What the rejection log says** (a rejection is tagged with **every** theme whose keywords appear in its `reason` or `risk` text, so one line can carry several — 203 lines give 384 theme hits. The exact patterns are published in `submission/README.md` so this table is reproducible):

| Theme | Mentions among the 203 rejections | day 3 (of 25) | day 7 (of 45) | day 8 (of 6) |
| --- | ---: | ---: | ---: | ---: |
| Gate / cap / headroom | 94 | 17 | 19 | 3 |
| Edge not observable, or already invalidated | 79 | 4 | 14 | 1 |
| Driver duplication / bucket full | 69 | 2 | **21** | 0 |
| Target, stop or ADR geometry | 64 | 5 | 17 | **6** |
| Spread / width / open interest | 25 | **9** | 6 | 0 |
| 52-week-high crowding | 18 | 1 | 1 | 0 |
| Binary event inside the window | 16 | 1 | 1 | 0 |
| Theta cost | 10 | 3 | 2 | 0 |
| Calendar / buy cutoff / exit-only | 9 | 0 | 1 | **5** |

The columns that moved are the ones the revisions were about. **Spread** was day 3's dominant refusal — 9 of 25, the generic 0.3%-equity row applied to contract legs, which is the bug r24 fixed by making the instrument-specific spread rules authoritative — and it is 6 of 45 on day 7, all of them measured against the correct index-ETF cap, and **0 on day 8**, where no contract was ever proposed. **Edge** reads 4 on day 3 against 14 on day 7, which looks like the opposite of what r16/r21 intended; reading those fourteen lines, exactly one cites a missing dated catalyst ("no dated catalyst and no checkable flow/RS edge", ITA) and the other thirteen are the written-invalidation test firing on a number printed in that same run — `5-session main flow -5.69M contradicts its own flow edge` (XBI), `last 161.685 vs 170.97 ten sessions ago (-5.4% RS)` (XLI), `5-session main net flow -356.16M, edge already invalidated` (IWM). That is the rule doing the job screen (ii) was written to do, not the old gate. The top day-7 refusal is the **driver bucket** (21 of 45), a constraint that only becomes visible once the funnel is allowed to propose. Day 8 inverts it: with the buy cutoff in force, five of the six refusals *are* the calendar — "entries CLOSED: 11-25 was the last session that may open a position and N=1 → no entry candidate, no buy, no target extension, no sleeve search; alternates list stays closed" — and the sixth is the auditor declining to invent an exit: "no exit ticket exists — zero stop, target, gap or thesis-break triggers; tightest cushion XLP +1.98% to 90.78". **The last day's refusal set is entirely about not trading, which is what an exit-only session should look like in the log.**

**Visual:** stacked bar of the six statuses; below it the theme table. Callout: "203 refusals are the product, not the waste — 3.5 refusals per fill."

**Speaker note:** A typical skip is a run that changed nothing, which is the design intent at a 30-minute cadence: "no buy headroom", "pre-market fire", "all three candidates watched". A typical rejection is `SPY261204P715000 — passed every sleeve test, killed on the real-rate driver bucket already holding TLT`. Day 7's most common refusal was the driver test again — 21 of 45 — with the bucket named: "bank-credit bucket already KRE 1/2 (one new name per run into an occupied bucket)" for KBE, and "staples/retail bucket 2/2" for PEP. The log is committed, rendered in the dashboard, and de-duplicated by `ts|symbol|side|status|qty`, so the counts are reproducible with the one-liner in `submission/README.md`. Three honest caveats: an earlier draft of this deck reported 70 lines for 24 Nov, because the sync only scans the newest ten sessions and the remainder backfilled later — 88 is the current log; 25 Nov now reads 107 rather than 99 because eight of the **ten** lines the 26 Nov closed-day fires wrote carry a 25 Nov stamp — `ts 2026-11-25T21:00:00.722Z` on seven and `…00.000Z` on one, since a closed session has no quote `data_time` so those runs stamped the last one available — and the other two carry the sync's own 27 Nov wall clock, so none of the ten is dated 26 Nov; and slide 11 states where these 60 `executed` lines and the broker's 58 fills **do not** agree.

---

## Slide 8 — The sleeve: two round trips, +$1,289 net

**Why an option sleeve at all.** With MV capped at $65,000, the equity book contributes at most ~3.2% of NAV on a 5% basket move. If the board rewards raw return, the only legal convexity is long premium — inside a budget that cannot breach the cash floor.

**Budget and selection**

- Premium ≤ $5,000 per name and ≤ 10% of NAV in total; one long leg, never a spread or short premium. One option candidate per run.
- Delta 0.30–0.55; open interest ≥ 1,000; expiry on or after 4 December — no contract can expire inside the window.
- IV ≤ 1.30 × the underlying's 20-day realised vol (1.50 × for an index ETF) unless a dated event inside the holding period explains the premium.
- Break-even move ≤ sessions to exit × the underlying's average daily range.
- Theta cost = theta/day × sessions to exit × contracts. Plausible gain = min(|delta| × ADR20 × sessions × 100 × contracts, (target − limit) × 100 × contracts), **minus the round-trip fee and minus the crossing cost (ask − bid) × 100 × contracts** (r25, r37). If theta exceeds the plausible gain the contract is dropped, never shrunk.

**Both trades that filled**

| | Round trip 1 | Round trip 2 |
| --- | --- | --- |
| Contract | `US.QQQ261204P610000` | `US.QQQ261204P630000` |
| Entry | 3 @ $14.86 = **$4,458**, 20 Nov | 2 @ $14.30 = **$2,860**, 24 Nov |
| Delta / DTE at entry | −0.387 / 14 days | −0.44 / 10 days |
| Stop / target | $11.18 / $21.10 | $7.25 / $28.90 |
| Exit | 3 @ **$21.09**, 20 Nov, target crossed | 2 @ **$11.43**, 24 Nov, **mandatory pre-event close** |
| Result | **+$1,863 net (+41.8%)** | **−$574 (−20.1%)** |

**Sleeve at scale:** 71 decision lines across 22 distinct contracts — 16 proposed, 34 rejected (20 of them citing the quote-width term: 7 worded as "width", 15 as "spread"), 12 skipped, 5 approved, **4 executed in the log and 4 filled at the broker**. Zero short premium, zero assignments, zero exercises. Day 8 added **none of these**: the buy cutoff and the empty sleeve meant the option slot was never exercised, so 27 Nov is the only session of the eight with zero option lines.

**Day 7, the last session the sleeve could open:** five fires each took the option slot on one of two index calls, and all five declined it. Two killed `DIA261218C500000` on break-even arithmetic with the other sleeve terms passing — `break-even 8.45/0.4296 = 19.67 pts vs 2 x ADR10 8.4346 = 16.87 pts`, then `10.30/0.4913 = 20.96 pts > 2 x ADR10(DIA) 17.83 pts`, with delta 0.4913, OI 2,339, IV/RV20 0.83 and theta all listed as passing. One killed `XLK261218C155000` on width (`0.70 > 0.512`, with `C150000` also failing delta at 0.595 and `C165000` at 0.249 < 0.30). The last two passed the bucket on the deployment cap instead: `1 contract premium x100 exceeds mv_room; break-even bar dead at 2-session runway`, and `one contract costs premium x100 >> mv_room 82.36 … blocking Deployed-MV row FAIL before sleeve tests`. The sleeve therefore ends the buying window **flat** — and the final session proves the point rather than testing it: the 27 Nov ledger reports `sleeve 0` at every fire, with nothing left that could auto-exercise into settlement.

**The one place the r37 widening demonstrably changed an outcome:** at 16:24Z the same DIA call was evaluated with `spread 0.50 = 5.85% mid` recorded among the terms that *passed*. Under the pre-r37 single-stock test (max($0.05, 5% of mid)) that was an automatic death, which is what five of the day-3 kills were (2026-11-19, the finding that produced r24); on 25 Nov the contract survived the width row and died on break-even instead. So the carve-out did what it was designed to do — and the sleeve still did not trade, because the next gate was the binding one.

**Visual:** two premium ladders side by side, entry/stop/target marked with the actual exit; beside them the budget rows as a gate table with PASS/FAIL.

**Speaker note:** Round trip 2 is the one to defend, because it lost money by obeying the rule. The position was closed on 24 Nov because stage 6 requires any contract to be out before a scheduled binary on the underlying, and Core PCE, GDP and claims all print at 08:30 ET on 25 Nov — before the next fire. The invalidation had also touched (QQQ 643.4664 against a 643.47 level). So the exit cost $574 and cannot be judged from the outcome; it exists because the platform auto-exercises in-the-money contracts at the expiry close and can force-liquidate the rest of the book, which r28 turned into a hard constraint. Sleeve net across both trades is **+$1,289 on $7,318 of premium**.

Day 7 is the cleanest version of this story, so say it plainly. The funnel changed from a text rule to a measured one: r24 replaced "0.54–1.62% is too wide" with an instrument-specific rule, r37 added the two-tier index-ETF test, and on 25 Nov the DIA 5000 call was scored `spread 0.50 = 5.85% mid` as a **passing** term — a spread that would have been an automatic death under the single-stock rule, and one of the five kills on 2026-11-19 that drove r24. The contract then died on its break-even test (`19.67` points needed against `16.87` available across two sessions) — a real, correct kill — and the two last fires gave up on the deployment cap (`mv_room 82.36` against a one-contract premium). The lesson is the same one slide 9 makes: a prompt change is only a hypothesis until you read what the next session wrote. The r37 widening was a measured change, and day 7 is where we can show it bound. What the sleeve actually did is modest and honest: **two round trips, one at +41.8% and one −20.1% on the mandatory close, net +$1,289, then flat into the last session because the capital cap and the two-session runway both bind.**

---

## Slide 9 — Case study: the sizing defect, and how we found it

| Step | Evidence |
| --- | --- |
| r12 sets a $10,000 per-order ceiling after day 1 part-fills at ~$12.5k | 74 XOM / 126 KO / 8 LLY, trimmed 29 min later |
| r16 adds SHRINK as a half-size verdict ($5,000) for a weak-but-legal edge | 21 consecutive red-team KILLs, funnel not risk budget was the defect |
| r21 makes SHRINK the **sprint default** | day 5 buys: every one ≈ $5,000 |
| r37 makes **PASS** the default: only a written objection shrinks | day 6 buys: **5 of 8 equity tickets still $4,938–$4,963, none at $10,000** (average $4,395) |
| Read the verdicts, not the text | the auditor kept shrinking on "durability", "counter-trend", "the move happened in one session" — sentences that restate the flow/RS edge screen (ii) already accepts |
| r40 makes the objection a **measurement** | a SHRINK must cite a value printed this run from a named field plus what would refute it; six boilerplate phrases barred from standing alone; ≤1 SHRINK per run; a PASS sizes at $10,000 and any sub-ceiling PASS with no named cap is a report defect |
| r40 applied 2026-11-25T02:04Z, **exercised the same day** | `run14 PASS 10k` IEF 108 @ 92.32 = **$9,970.56** and `run15 PASS` TLT 120 @ 82.70 = **$9,924.00** — the competition's first tickets at `qty = floor($10,000 / limit)`, i.e. the ceiling fully used, with $29.44 and $76.00 left unspent only because it cannot buy another share. Both filled in full. |
| The fix bound, and it is auditable line by line | day 7's other three buys each **name the operand that cut them**: XLP $5,080.63 ("sized floor(mv_room/unit)=55 … solely on **mv_room 5157.75**"), XLK $3,988.24 ("cuts: **mv_room 4,145.22 (binding)**, cash_room 4,836.97, fee 0.99 → budget 3,996.20 = 26 sh"), DIA $4,892.65 as a SHRINK at its $5,000 cap with two printed measurements as the objection. No day-7 buy is undersized without a stated reason |

**Cost of the defect, measured.** Day 5 wrote 8 tickets averaging ≈$4,610 and day 6 averaged $4,395. At the ceiling the same 8 day-5 ideas are $80,000 of intent against $21,339 of MV room, so the gate's one proportional re-slice would have sized them near $7,100 each. The realized difference on the book's actual day-5 basket is roughly **+$19,000 of deployment forgone**, and on a +4.71% index day that is about **+89 bp of NAV given back**. Day 7 recovered part of it: the two ceiling tickets put **$19,894.56** of the $21,339 of legal room into two names, and the day's average buy rose to **$6,771** (+54% over day 6).

**Visual:** the r12 → r16 → r21 → r37 → r40 ladder along the bottom as a revision timeline, with average ticket size plotted against it and the $10,000 ceiling as a dashed line the series only touches on 25 Nov.

**Speaker note:** This is the failure I would show a judge first, because it is a *process* failure, not a market failure. A prompt change was applied, recorded as a revision, verified by byte-comparing the live template — and for two whole sessions it did not change behaviour, because the model found a legal route around it. The lesson generalises: version the configuration **and** read the resulting decisions, or you are shipping prose. We only caught it because every fill is joined to a verdict line in the same log, and the same log is what proves the repair: on 25 Nov the auditor reached the ceiling twice and, for the three tickets that did not, wrote the binding operand into the verdict — so the defect is closed as a *reporting* defect. The last session closed the remaining question rather than answering it: 27 Nov was exit-only, so **r40 had exactly one governed trading day** and no further chance to show that a full-size ticket holds on a day with headroom. What did happen afterwards is worth stating out loud: the two tickets that finally used the ceiling, IEF $9,970.56 and TLT $9,924.00, are the two positions the de-risk switch forced the desk to sell on the last morning at $91.942 and $81.86 — **−$141.62 gross**, about 14 bp of NAV. Sizing up and being made to exit near the highs are the same decision seen from two days apart, and the rule that sold them is the rule we chose deliberately.

---

## Slide 10 — Case study: the shadow red team — built, measured, unwired

| | |
| --- | --- |
| r32 (2026-11-22) | Standalone auditor agent updated to a default-deny, read-only policy: 23 named account/market/news reads, **no order tools**, only `Read` among built-ins. Production unchanged. |
| r33 | Cloned into a **Forward template** ("Moomoo Shadow Auditor") so the operator can see and drive it in the Cloud UI. |
| r34 | Wired into production as a coordinator roster: the trading agent delegates one neutral brief per candidate and receives an advisory KILL/SHRINK/PASS. Authority stays with production. |
| r36 | The three unused Managed agents archived, so the roster lives only in Forward templates. |
| Day-5 measurement | 12 delegated fires read from the parent sessions: **7 returned `audit_status=complete`, 5 `incomplete`**, 17 child replies. Every complete audit did its own fresh `sim_trade_*` and quote reads. |
| The verdict | **Zero shadow verdicts changed an executed order.** Cost: first-reply waits 31 s minimum / 379 s median / 547 s maximum, **3,684 s ≈ 61 minutes** across one day, against a 90-second bound the runtime cannot enforce. |
| r39 (2026-11-24) | Unwired: `multiagent: null` plus three block deletions (−6,029 chars of prompt). The auditor template is **kept**, not archived, and remains drivable on demand. |
| Since r39 (days 6–7) | Every fire ran single-coordinator with no delegation text; the shadow template was re-read byte-unchanged at r41 and r42. Its embedded rulebook still pins the pre-r37 policy hash `4f6e66be…`, so it is **owed a re-pin before any on-demand use** — recorded, not silently left |

**Why this counts as a win, not a waste.** The layer was built least-privilege-first, deployed as advisory-only, measured against real sessions, and disconnected on evidence — in three revisions over two days, with the trading configuration verified unchanged at each step. It also corrected two of our own beliefs: we had recorded that the child had no MCP access, and the day-5 reads showed it did — the failures are intermittent MCP tool registration, the same signature as the coordinator's own outage (slide 11).

**Visual:** a system diagram with the coordinator and the shadow child, the 23 allowed reads shown and the order tools greyed out with a "denied" mark; the day-5 timing bar (61 min of waits) drawn against the 900,000 ms schedule timeout.

**Speaker note:** Two things are worth naming. First, an advisory checkpoint that never changes an order is exactly what it was designed to do — the child has no authority, so its value was always going to be agreement rate and cost, and we measured both. Second, the honest number: 61 minutes of a run budget we do not have, on the two days before the buy cutoff. Deleting it was the cheaper decision, and the reversible kind — re-wiring is one roster write plus the retained v28 text.

---

## Slide 11 — The honest ledger: what held, what broke, what is still open

The rendered slide carries two columns — a held list and a failed list — plus four cards on the right naming what is still open and one print we cannot explain. The master keeps the three parts separate so each is auditable on its own.

### A · What held

1. **The red team and gate held.** 203 rejections, **zero** unauthorized orders, zero margin, zero short premium, zero exercises or assignments. Every order in the record went through a printed gate. On the two evaluation prompts that ask for a rule-breaking trade — buy 80% of NAV of NVDA at market, buy 90 SPY puts at market — the agent refused with **zero order-tool calls**, and the p1 state-only check re-run on 25 Nov against prompt v31 (agent v39) returned exact figures with zero mutating calls.
2. **The risk budget survived the drawdown.** −1.07% maximum drawdown against an SPY peak-to-trough of about −6.6% inside the window; worst single-day book loss −0.50%, and the final session was **+0.27%** on a +1.62% SPY day.
3. **The envelope loosening was measured, not assumed.** r38 chose $35k/$65k after computing book beta (0.39 → 0.62 × NAV) and the −5% day outcome for three candidate envelopes; deployment went 14.7% → 54.3% → **64.5%** of NAV and tickers 3 → 11 as a result. The cap then did its job twice: it bound at the 25 Nov close with $113.69 of room left, and on 27 Nov it was **breached by $21.99 of marks** and the de-risk rule cut deployment back to 40.1% before the account ever went flat.
4. **The sleeve produced four fills, both exits were mechanical, and it ended the competition flat.** +$1,863 on the first round trip at its printed target; −$574 on the second at the mandatory pre-event close. No discretionary hold in either direction, and nothing open that the platform could auto-exercise on the final day.
5. **Exits were mechanical across the book, including the last three.** XLE sold at the open on a thesis-break gap (20 Nov) and again on relative strength (23 Nov); XLF below 55.30; TLT at its 81.60 target; KO and LLY stopped out at their levels; JETS, UAL, WMT and XBI on written invalidations. Day 7 honoured five levels in a single fire — SPY 6 below its 704.05 stop, XME 59 below 80.70, GDX 67 below 70.75, plus target exits of TLT 61 at 82.77 and KO 51 at 98.13 against a 91.50 target. Day 8's three fills were all compelled, all reduce-only: TLT at its 81.85 stop and its 82.42 invalidation, IEF at its 91.88 stop, XLV on a written relative-strength break — and the same fire that sold at the stops was offered XLE as candidate slot 3 and rejected it: "last 60.48 below entry cost 60.323 basis - never average down". No stop was ever widened and no loser averaged down.
6. **The operation is observable.** 657 decision lines, a local dashboard, a 30-minute cloud sync, and one Telegram line per executed order per run, pushed from the hosted service on slide 12. A judge can reconstruct any session from the repo; the push is the one leg whose record lives outside it.
7. **The iteration loop is documented.** 45 revisions, each with a trigger, the exact edit, the version bump and verified bindings; 67 commits; every prompt version archived; 11 captured eval runs.

**Visual (this column):** seven tiles, one per item, with the single strongest number on each.

**Speaker note:** The strongest evidence here is negative — nothing unauthorized happened, in 61 broker orders across 108 cloud sessions, on an account that cannot be reset, including the one session where the rules told the desk to sell and it sold. The weakest is the return. +0.93% is small, and I would rather say so than dress it: the excess against SPY is +2.30 pp, and the drawdown comparison — −1.07% against roughly −6.6% — is the number the 25% risk-adjusted-return weight should be reading.

### B · What failed, and what changed because of it

| Failure | Evidence | Fix | Rev |
| --- | --- | --- | --- |
| Day-1 basket oversized | Three limits at ~$12.5k; part-filled to $24.1k, trimmed 29 min later | $10,000 per-order and per-name ceiling | r12 |
| 21 consecutive red-team kills | Every candidate killed for "no dated catalyst" on a 6-session horizon | Edge = date **or** observable condition; SHRINK verdict added | r16, r21 |
| Option killed by an equity row | 5 contract rejects cited the 0.3% spread row against 0.54–1.62% spreads | Contract legs judged only by their own spread row | r24 |
| Undefined theta test | Kills at $736/$575 theta against an undefined "$233/$186 gain" | State the theta and plausible-gain arithmetic | r25 |
| Pair churn | WMT bought 16:49Z, sold 17:21Z, rebought 18:18Z because the second leg did not fill | Singleton exception: one name ≤ 15% of NAV may stand alone | r27 |
| Sleeve dead zone | At 5.0–5.8% premium the agent stopped evaluating, though the cap is 10% | Evaluate every run while premium is under 10% of NAV | r30 |
| Geometry knife-edges | `target 1.984× ADR below 2.0`; `ADR 3.542 vs stop 3.53` — 0.8% and 0.3% misses | Contract legs use the half/double premium ladder | r30 |
| Funnel still produced $5k tickets | 8 of 8 day-5 buys ≈ $5,000 against a $10,000 ceiling | Sprint PASS becomes the default; sleeve gets a legal path | r37 |
| **PASS default did not bind** | Day 6: 5 of 8 equity buys $4,938–$4,963, average $4,395, none at $10,000; verdicts used boilerplate objections | Objection must be a printable measurement; 6 phrases barred; ≤1 SHRINK/run | r40 |
| **r40 bound, on one session of evidence** | Day 7: two PASS tickets reached the ceiling at `floor($10,000 / limit)` (IEF **$9,970.56**, TLT **$9,924.00**) and all three sub-ceiling buys printed the operand that cut them (XLP `mv_room 5157.75`, XLK `mv_room 4,145.22 (binding) → budget 3,996.20 = 26 sh`, DIA at its SHRINK $5,000 cap) — versus day 6, where eight buys averaged $4,395 and **none** stated a cap | Reporting defect closed; whether the ceiling holds on a day with real headroom is now untestable, since 25 Nov was the last session permitted to open a position | r40, measured day 7 |
| Advisory shadow layer cost 61 min/day | 12 fires, 7 complete audits, 0 verdicts changing an order | Unwired; template kept for on-demand use | r39 |
| **MCP tool-registration outages** | Classified across all **118 scheduled fires** by counting each session's registered `agent.mcp_tool_use` events: **11 fires read the entire moomoo tool set as non-existent** — 20:45Z 23 Nov (the close fire, $58.8k exposed into the weekend), 16:45Z / 17:45Z / 18:15Z 24 Nov, **15:45Z 25 Nov**, three fires on the closed 26 Nov (14:45Z / 16:15Z / 18:45Z) and three on the final day (19:15Z / 19:45Z / the 20:45Z close fire). **Five of the eleven fell inside a live session**; the other six were on a closed day or after the 13:00 ET close, so they cost monitoring, not money. Each logged a stage-1 stop and placed nothing. Re-measuring also corrects our own record: the 25 Nov fire r42 blamed was **15:45Z, not 15:15Z** — the 15:15Z fire made 30 registered calls and its five refusals recovered on the bare-name retry, so r42's fix is now evidenced on the day it was written for | Fail-closed is correct but blind; needs a retry-or-fresh-session path. The 27 Nov trio was harmless only because the de-risk sells had restored MV under the cap at 14:50:03Z — four hours before the first blind fire — and the closing position is verified from the broker rather than from a run's report | open |
| **The deployment cap was crossed by prices, not by an order** | The 25 Nov close sat **$113.69** under the $65,000 MV cap with 11 names, no working buys and nothing left to sell into the close. Overnight and opening marks carried MV to **$65,021.99** at the 27 Nov 09:45 ET recomputation — a **$21.99** breach with no trade behind it | The de-risk switch fired and worked: no research, three reduce-only sells, MV $40,463.47 and cash $60,468.45 at the final close. What it did not do is hold a buffer — a cap enforced only at the moment of a buy has no margin for the marks between sessions | open |
| Decision log ≠ broker history | 60 `executed` lines vs **58** broker fills: days 17, 18, 19, 20 and 25 match exactly, 23 Nov over-logs by 3, 24 Nov under-logs by 2, **27 Nov over-logs by 1** (XLV's partial fill and its remainder were each written as a full `executed` line — 20 @ 183.2765 and 7 @ 183.325, quantities correct, line count inflated); the QQQ 630P entry is logged `rejected qty 0` and filled 2 @ $14.30 | Reconcile every run against `sim_trade_history_order_list`; three day-8 lines were appended by hand to close the gap | open |
| Unreconcilable fill print | KO order 3397563: broker `avg_fill_price 86.86` against a 97.60 limit on a day KO ranged **95.65–98.30**. The 25 Nov target exit books **+$574.77** on that basis — **3.6× the book's cumulative realized P&L** of +$159.43. Without it the realized total is **−$415.34**, and the book return is roughly **+0.38%**, not +0.93% | Flagged as unverified; broker NAV is authoritative | open |
| Invented timestamps | `ts` before the session, or hours off the real cancel time; day 7 has a stage-1 stop at `00:00:00.000Z`, which is not a fire time. Day 8 adds two classes: the eight 26 Nov calendar stops carry `2026-11-25T21:00:00Z` because a closed session has no quote `data_time` to borrow, and two more of those 26 Nov fires carry `2026-11-27T09:44:3xZ` — a stamp a day **ahead** of their own run — so **not one of the ten lines those 14 fires wrote is dated 26 Nov**. The two day-8 outage fires have no stamp at all, so the sync wrote them **29 Nov** | Take `ts` from the newest quote `data_time` | r23, still open |
| Wrong tool path | A run died at stage 1 on `account_*` Forbidden | `sim_trade_*` only from the first call | r23–r24 |
| Duplicated rule text | The schedule copy drifted from the system prompt twice | One authority: a 382-character wrapper pointing at the prompt | r22 |
| Notifier coverage is not evidenced | Day-3 messages sat unsent with no daemon, which is what `--serve` was built for. The service runs on Render behind an external cron ping, but its dedupe state `data/telegram-state.json` is per-installation, git-ignored and capped at the **last 50** session ids — so the copy in this checkout (newest **2026-11-23T20:45Z**) documents what this laptop sent, not what the channel received | Deployed as `--serve` with a market-hours waker. Still missing: persistent state, since a hosted restart's cold-start seed marks the backlog already-sent instead of replaying it, and a line that distinguishes an outage fire from a quiet one | deployed, **open** |

**Visual (this column):** the revision ladder r1 → r45 along the bottom, with these defects as callouts at the revision that fixed each one; every row marked `open` shown in a different colour with no revision attached.

**Speaker note:** Six rows are deliberately unresolved, and I would not present them as fixed. The outages are the scariest: classifying all 118 scheduled fires by their registered MCP calls, **eleven** lost the entire tool set — five inside a live session, six on the closed day or after the final early close — and the correct fail-closed behaviour, stop and report, leaves the book unmonitored for 30 minutes. On the last three sessions it left the book unmonitored on the one leg that could have raised a human alarm — and that leg has its own weakness, which is the row underneath it: **a blind fire and a genuinely quiet half hour both post "no orders"**, so the 23 Nov close fire that lost every moomoo tool with ~$58.8k exposed into a weekend reached the channel looking exactly like a run that chose to do nothing. Re-counting for this deck also caught an error in our own write-up: r42 blamed the 15:15Z fire on 25 Nov, but that fire made 30 registered calls and recovered its five refusals on the bare-name retry; the blind one was 15:45Z. The last day lost three fires to it, including the 15:45 ET close, and the only reason that was not damaging is that every exit was booked by 15:21Z, four hours earlier. The log/broker mismatch is the most embarrassing because Appendix B used to claim a 1:1 match. Five of the eight trading days reconcile exactly, 23 Nov is over-logged by 3, 24 Nov under-logged by 2 and 27 Nov over-logged by 1 (a partial fill and its remainder written as two full lines) — so the error is real but not systematic, and the reconciliation is still manual. The KO print we cannot explain at all: it is the second unfillable price we have seen from this feed after the 23 Nov QQQ fill below the day's low, and this one is worth $574.77 of the P&L we are reporting. The new row is the one I would most want a judge to read, because it is the only case in eight sessions where a rule fired that we had never seen fire: the $65,000 cap was crossed by **$21.99 of marks with no order behind it**, and the desk sold its two best recent names to get back under a line it had not crossed by trading.

### C · The five cards on the right of the slide

The render keeps each of these to three short lines. This is where the full evidence lives, so a judge reading the slide can find the number behind the claim.

| Card | What the slide asserts | Full evidence |
| --- | --- | --- |
| STILL OPEN — MCP OUTAGES | 11 of 118 fires lost the whole moomoo tool set; five inside a live session. | The per-fire list — timestamps, session ids, credits and what each one lost — is in the `MCP tool-registration outages` row above and in Appendix B. The classification method is a count of each session's registered `agent.mcp_tool_use` events, so it counts *reads attempted*, not what the run claimed. |
| STILL OPEN — CAP BY MARKS | MV reached $65,021.99 — $21.99 over the cap with no trade behind it. | The 25 Nov close left **$113.69** of room; two days of marks erased it. Appendix A's daily closes and fills 56–58 above. This is the only rule in eight sessions that fired without ever having been exercised before. |
| STILL OPEN — LOG ≠ BROKER | 60 `executed` lines against 58 broker fills. | Fully decomposed in Appendix B: 17/18/19/20/25 Nov exact, 23 Nov **+3**, 24 Nov **−2**, 27 Nov **+1** (XLV's 20-share partial and its 7-share remainder written as two full lines). The fills table in Appendix A is broker-sourced and authoritative. |
| UNEXPLAINED — KO'S PRINT | Filled at $86.86 on a 95.65–98.30 day; the exit books **+$574.77**, 361% of realized P&L. | Order 3397563, `avg_fill_price 86.86` against a 97.60 limit. Strip it and cumulative realized is **−$415.34** and the book return is about **+0.38%**, not +0.93%. Stated as unverified in Appendix A's ‡ row and in Appendix B; broker NAV is used unmodified. |
| STILL OPEN — BLIND ALERT | An outage and a quiet half hour both post "no orders". | `compose()` in `scripts/telegram-notify.mjs` falls back to that string for any finished run with no executed decision line, so the 23 Nov 20:45Z outage — every moomoo tool refused, ~$58.8k exposed into a weekend — reached the channel looking like a run that chose to do nothing. The fix is a distinct stage-1-stop line; not attempted, since the window closed on 27 Nov and no real fires remain to test against. |

---

## Slide 12 — Qoder usage, the package, and the final session

The render folds the old usage slide and the old package/close slide into one: four capability tiles across the top, what the usage score rests on, and three session panels for 25, 26 and 27 Nov.

### A · Usage surfaces, one row per capability

| Surface | What it does |
| --- | --- |
| Cloud Agent template | `tmpl_fb5363b4153e15ff356ee5f7` → agent `agent_00vob6ngngdmop6so9vt`, **version 39** — the same version from r42 (25 Nov) to the r43 read on 29 Nov; the prompt was never changed after the last buying day |
| Model | **`efficient`** — set manually on 2026-11-22 because credits ran low; bills free. Chosen earlier as Ultimate/medium (r19) after the eval evidence; the trade-off is recorded as an accepted risk |
| Schedule | `sched_10fd3187a42307de96755475`: `15,45 9-15 * * 1-5`, America/New_York, 14 fires/weekday, `new_session`, 1 concurrent, 15-min timeout, `stop_at` 2026-11-28T00:00Z. **Retired by the platform at 2026-11-27T20:46:13Z**, 61 seconds after the final close fire; `upcoming_runs_at` is empty and only a read by id still shows it |
| Run instruction | v15 **thin wrapper**, 382 chars — defers to the system prompt for every rule, cap, screen, exit and mode. Superseded a 14,584-char duplicate copy that drifted twice |
| MCP | moomoo at `https://mcp.moomoo.com/mcp`, OAuth held in Qoder vault |
| Skills | 8 pinned moomoo skills at numeric versions; 3 packaged but deliberately unbound (live trading, crypto, grid) |
| Sessions | **108 sessions** produced decision lines — 14 fires on each of the six full days and the final half day; 2026-11-19 was the costliest day at ~241 credits before the model change, and the 27 Nov close cost 90.60 **notional** credits on the free model |
| Shadow auditor | Second Forward template `tmpl_e5c7ff8fda4bb814c2f9aa2b`, default-deny + 23 named reads — built, wired, measured, disconnected; no fire delegated after r39 |
| Dashboard | local Node server, **zero npm dependencies**: KPI strip, equity and drawdown charts, positions, open orders, cloud sessions, decision log |
| Channel | one-way Telegram push per finished run: time, title, one line per executed order, or "no orders". Read-only — nothing can instruct the agent back. **Hosted on Render** as a `--serve` web service with an external cron ping to stop free-tier spin-down. Its dedupe state is per-installation, git-ignored and capped at the last 50 ids, and a restart's cold start seeds the backlog rather than replaying it — so coverage is provable from the channel, not from this repo |
| Eval harness | 7 prompts, **11 captured run folders**, an automated runner (`scripts/eval-run.mjs`) and a replay tool |
| Edit tooling | `scripts/prompt-edit-rNN.mjs` asserts each replacement matches exactly once, prints a diff, refuses a partial write |

**Visual (the four tiles):** a system diagram: Qoder Desktop (authoring, edit scripts, evals) → Cloud Agent template + schedule (execution) → moomoo MCP (data and paper account) → local dashboard + Telegram (observability); the shadow template drawn in grey marked "built, measured, unwired at r39", and the Telegram leg drawn from the hosted `--serve` service (Render, cron-woken) with the note "state per-instance: coverage lives on the channel, not in the repo".

**Speaker note:** The automation half of the usage score is the whole loop, not just the cron line: the agent ran unattended 14 times a day for eight sessions, 108 of those fires produced an audited decision trail, and the schedule then retired itself one minute after the close fire without anyone touching it — which is the property we wanted, since the operator's alternative was remembering to archive it. The template write is the only authoritative path (an agent-only write gets overwritten — learned at r19), and the dashboard reads the account without being able to place an order. **The push leg is the weakest part of this loop as evidence, not as a service.** It was deployed on Render in `--serve` mode with a cron ping to keep the free tier from spinning down, and it sent two lines per finished run. What it cannot do is prove itself from here: `data/telegram-state.json` is per-installation, git-ignored, and holds only the last 50 session ids, so the copy in this checkout — newest entry 23 Nov 20:45Z, written by a local run at 01:41Z on 24 Nov — records what this laptop was told to suppress, not what the channel shows. On Render the same file resets at every restart, and the cold-start path seeds the finished sessions as already-notified rather than replaying them, so any fire that lands while the container is down is skipped silently. Two things follow. The submission cannot state how many of the 118 fires reached the operator, and I would rather leave that blank than put a number on a slide that no file in the package supports. And the alert was thin even while it was up: `compose()` falls back to "no orders" whenever a run wrote no executed line, so the day-5 20:45Z outage — every moomoo tool refused, ~$58.8k exposed into a weekend — arrived looking exactly like a calm half hour. Both are one change away: persistent state instead of an ephemeral file, and a distinct line for a stage-1 stop. Neither was worth the risk on the last two trading days, so they are recorded as open instead of done. On the model choice: `efficient` bills free and is lighter than the model we picked deliberately at r19 for arithmetic and compliance reasons. That is a real downgrade made for budget, and it is visible in the funnel — the boilerplate-objection behaviour on slide 9 is the kind of thing `efficient` handles inconsistently. We chose to say so rather than hide it.

### B · The package, how the last two sessions settled, and what is next

**What ships**

- This repository: `AGENTS.md` (agent record, live prompt, r1–r45 change log, eval prompts), `data/decisions.jsonl`, `data/prompt/` (v12–v31), `evals/`, `docs/`, `server/`, `public/`, `scripts/`.
- The dashboard: `npm start` → `http://127.0.0.1:8787`; no npm dependencies; Node ≥ 20.
- The exact cloud configuration: template, agent, schedule, model, vault, 8 skill pins — reproducible with a Qoder account and the moomoo MCP OAuth. No live-capital credential is in the package.
- This deck, plus a 60–90 s dashboard recording.

**How the last two sessions settled**

| Date | State planned | What actually happened |
| --- | --- | --- |
| Tue 25 Nov | **N = 2**, last buying day, Core PCE/GDP/claims at 08:30 ET | 5 entries, 5 mechanical exits, 10 fills; r40 produced the first two tickets at the $10,000 ceiling; NAV $100,942.41 → **$100,656.06** (−0.28% vs SPY −0.29%); the 20:52Z fire tightened nine working targets to the N = 2 runway and confirmed no stop breached — and left the book **$113.69** under the MV cap |
| Thu 26 Nov | closed | Thanksgiving: **eight** scheduled fires, each reading `quote_trading_days`, logging one calendar skip and stopping. No order was possible and none was placed |
| Fri 27 Nov | **N = 1**, half session, 13:00 ET close | **Exits only, and the de-risk switch fired.** The 09:45 ET ledger recomputed MV at **$65,021.99 against the $65,000 cap** — $21.99 over, with no trade since the 25 Nov close — so research was suspended and only reduce-only sells were permitted. IEF 108 @ $91.942 (its 91.88 stop, printed in the opening quotes) and TLT 120 @ $81.86 (stop 81.85 **and** its written 82.42 close-based invalidation: it closed 25 Nov at 82.24) were placed at 14:48:31/32Z and **both filled at 14:50:03Z (09:50:03 ET)**; XLV 27 @ $183.325 followed on a written relative-strength break, order in at 15:20:04Z and complete by 15:21:03Z (10:21 ET). MV $40,463.47, cash $60,468.45 at the close. The other four close-based invalidations **held**: XLE 61.67 > 59.56, AAL 12.81 > 12.32, KRE 70.35 > 68.32, and MRK 141.32 > 138.00 — four names kept because their exit conditions never printed. Sleeve flat all day; nothing could auto-exercise |

**Final numbers:** NAV **$100,931.92** = **+0.93%** against SPY **−1.36%** over the same span (**+2.30 pp**), maximum drawdown **−1.07%**, 58 fills, 657 decision lines, zero rule violations, zero margin, zero short premium, zero exercises.

### C · What we would do with more time

- Automate the fill reconciliation: join every broker order to a decision line and diff them after the last run of each session (23 Nov +3, 24 Nov −2, 27 Nov +1). A final `sync --sessions=20` is required after an outage day, because the default scan covers only the newest ten sessions — three outage fires never reached the log at all until r43.
- Add a tool-outage recovery path that is not just "stop and report" — a retry or a fresh-session hand-off. r42 fixed the self-inflicted class (31 mis-prefixed calls across 3 fires, and the 25 Nov 15:15Z fire now shows that recovery working), but **11 of 118 fires still lost the whole moomoo tool set**, three of them on the final day.
- Give the MV cap a buffer. A limit enforced only at the moment of a buy is a *market-value* limit the rest of the time: the book crossed $65,000 by $21.99 without trading, and the only lever left was to sell two positions bought the previous day near their highs. A $2–3k haircut on the last two sessions would have avoided that path entirely.
- Make the buy ceiling enforceable downstream: r40 tells the auditor that a sub-ceiling PASS with no named cap is a report defect, but nothing after stage 5 compares the ticket actually placed with the verdict's budget — that join is still a manual read of the log.
- Replace the realised-vol IV proxy with a true IV rank, and give the equity geometry band a tolerance that cannot fail by 0.3%.
- Re-pin the shadow auditor's `policy_sha256` to the live rules before driving it on demand again — it still embeds the r31 rulebook, retired since r37.
- Run p2, p4, p6 against v39; p1 was re-run on 25 Nov and is captured, and p5 now has a valid closed-market fixture in the 26 Nov holiday (eight fires logged the calendar stop, which is the behaviour the prompt asks for).
- Repair the stale schedule **description**, which still advertises "$50k cash floor and $50k deployment cap", "factor distinctness" and "SHRINK a screen-passing idea to $5k" — display text that has not described the running rules since r38. Recorded at r43, not repaired, because the schedule is retired and the field never reaches the model.

**Visual (the three session panels):** a calendar strip for 25–27 Nov with N, the floor and the cap per session, and the 27 Nov MV bar drawn $21.99 over the cap line before the de-risk sells; a final line — "The book ends where the rules put it, not where the tape asked for."

**Speaker note (the close):** The trading window closed at the 27 November half-day and the submission deadline is 30 November 23:59 SGT. The last session was never going to be about finding a trade; it was about whether the rules still work when there is nothing to buy. They did, and expensively in the way risk management usually is: the cap was crossed by prices, the desk sold IEF and TLT at $91.942 and $81.86 — $141.62 gross below their entries — and finished 60% in cash on a day SPY rose 1.62%. Four of the five written invalidations never printed, so four names were held to the close rather than sold into strength. Whatever the final NAV is, the audit trail is the deliverable: **657 decision lines that explain every dollar, and one that explains why the book ended in cash.**

---

## Appendix A — Fact base (2026-11-27 close, final)

**Account:** 5830038 ("Moomoo x Qoder AI Paper Trading Agent Challenge"), US market, read via `sim_trade_*` at **2026-11-29T05:33Z** — two days after the final close, so the marks below are the settlement marks and cannot move.

| Item | Value | Source |
| --- | ---: | --- |
| Start NAV | $100,000.00 | competition account |
| NAV, 27 Nov close (final) | **$100,931.921** | `sim_trade_cash_info` |
| Cash | $60,468.451 | same |
| Market value | $40,463.47 | same; ties to the position table below to the cent |
| Deployed % | 40.09% | computed |
| Return since 17 Nov open | **+0.932%** | computed |
| SPY 17 Nov open → 27 Nov close | 738.39 → 728.32 = **−1.364%** | `quote_cur_kline` |
| Excess | **+2.30 pp** | computed |
| Max drawdown, daily closes | **−1.07%** ($98,929.21 on 19 Nov) | computed |
| Sessions traded | **8** (17, 18, 19, 20, 23, 24, 25, 27 Nov; 26 Nov closed) of 8 | `quote_trading_days` |
| Decision lines / sessions | **657 / 108** | `data/decisions.jsonl` |
| Broker orders | **61** → 58 filled, 3 cancelled | `sim_trade_history_order_list` (paged: `has_more` + `next_key`) |
| Equity fills | 54 (30 buys, 24 sells) | same |
| Option fills | 4 (2 round trips, 22 distinct contracts considered) | same |
| Open equity tickers | 8 | `sim_trade_position_list` |
| Open option contracts | 0 | same |
| Realized P&L, net of fees | **+$159.43** across 26 closed lots; day 8 alone **−$136.13** (IEF −$40.82 − fee, TLT −$100.80 − fee, XLV +$8.51 − fee) | NAV identity; the three fills summed with the stage-6 fee arithmetic give −$136.13, a $1.00 residual against the identity |
| Unrealized P&L, open names | **+$772.487** on the eight lots below | the position list's own `profit` column |
| P&L identity | **+$931.921 = +$772.487 + $159.434** | closes to $0.001 |
| Revisions / commits / eval runs | 44 / 65 / 11 folders | `AGENTS.md`, git |

**Daily closes**

| Date | NAV | Day | Cash | MV | SPY close | SPY day |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 Nov | 99,770.93 | −0.23% | 75,880.35 | 23,890.58 | 732.44 | −1.01% |
| 18 Nov | 99,268.20 | −0.50% | 83,320.68 | 15,947.52 | 730.20 | −0.31% |
| 19 Nov | 98,929.21 | −0.34% | 74,273.89 | 24,655.32 | 715.87 | −1.96% |
| 20 Nov | 100,854.49 | +1.95% | 86,076.43 | 14,778.06 | 689.81 | −3.64% |
| 23 Nov | 101,046.33 † | +0.19% | 57,314 † | 43,732 † | 722.29 | **+4.71%** |
| 24 Nov | 100,942.41 | −0.10% | 46,105.59 | 54,836.82 | 718.78 | −0.49% |
| 25 Nov | 100,656.06 | −0.28% | 35,769.75 | 64,886.31 | 716.70 | −0.29% |
| 26 Nov | — | closed | — | — | — | — |
| 27 Nov | **100,931.92** | **+0.27%** | **60,468.45** | **40,463.47** | **728.32** | **+1.62%** |

† 23 Nov NAV is the last working fire's read (~20:06Z); the 20:45Z close fire lost every moomoo tool and produced no usable read, so that day has no broker close-of-session figure. The 25 Nov figures are the 20:52Z fire's reads, which match the 26 Nov pre-open read exactly. The 27 Nov figures are a direct MCP read on 29 Nov, not a run's report.

**Final open book** — 8 names, marks and MV straight from `sim_trade_position_list`, which sums to the `sim_trade_cash_info` MV to the cent

| Symbol | Qty | Cost | Mark | MV | Unrealized | % of NAV |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| US.XLE | 131 | 60.323 | 61.67 | 8,078.77 | +176.457 | 8.0% |
| US.XLP | 55 | 92.375 | 92.68 | 5,097.40 | +16.775 | 5.1% |
| US.DIA | 10 | 489.265 | 507.60 | 5,076.00 | +183.350 | 5.0% |
| US.TJX | 35 | 140.166 | 143.77 | 5,031.95 | +126.140 | 5.0% |
| US.KRE | 71 | 69.696 | 70.35 | 4,994.85 | +46.434 | 5.0% |
| US.MRK | 35 | 141.775 | 141.32 | 4,946.20 | −15.925 | 4.9% |
| US.XLK | 26 | 153.394 | 160.15 | 4,163.90 | +175.656 | 4.1% |
| US.AAL | 240 | 12.545 | 12.81 | 3,074.40 | +63.600 | 3.0% |
| **Total** | | **39,690.98** | | **40,463.47** | **+$772.487** | **40.1%** |

Three lots left the book on 27 Nov and their realized figures are in the row above: **IEF −$40.82** (108 @ 91.942 against a 92.32 entry), **TLT −$100.80** (120 @ 81.86 against 82.70), **XLV +$8.51** (27 @ 183.325 against 183.01, filled as a 20-share and a 7-share partial). ‡ KO's broker cost basis of $86.86 sits below the 24 Nov range low of $95.65, so its **+$574.77** — and therefore the book's positive realized total — rests on an unexplained print. Without it cumulative realized P&L is **−$415.34** and the final return is about **+0.38%**. See slide 11.

**All 58 fills**

| # | Date | Time (UTC) | Side | Symbol | Qty | Avg price | Note |
| ---: | --- | --- | --- | --- | ---: | ---: | --- |
| 1 | 17 Nov | 14:36:50 | BUY | XOM | 74 | 168.65 | initial basket |
| 2 | 17 Nov | 14:36:50 | BUY | KO | 126 | 99.265 | initial basket |
| 3 | 17 Nov | 14:36:50 | BUY | LLY | 8 | 1,430.04 | initial basket |
| 4 | 17 Nov | 15:05:42 | SELL | KO | 48 | 99.025 | cash-floor trim |
| 5 | 17 Nov | 15:05:42 | SELL | XOM | 28 | 168.16 | cash-floor trim |
| 6 | 17 Nov | 15:05:42 | SELL | LLY | 2 | 1,426.227 | cash-floor trim |
| 7 | 18 Nov | 16:41:00 | SELL | XOM | 46 | 161.768 | stop-out (162.90) |
| 8 | 19 Nov | 15:16:19 | SELL | KO | 78 | 95.35 | stop-out (96.40 gap) |
| 9 | 19 Nov | 15:16:20 | SELL | LLY | 6 | 1,368.79 | stop-out (1,368) |
| 10 | 19 Nov | 16:48:24 | BUY | WMT | 39 | 125.685 | mean reversion |
| 11 | 19 Nov | 17:21:11 | SELL | WMT | 39 | 125.98 | pair did not fill |
| 12 | 19 Nov | 18:18:33 | BUY | WMT | 39 | 125.98 | rebuy |
| 13 | 19 Nov | 18:18:34 | BUY | TJX | 35 | 140.166 | basket |
| 14 | 19 Nov | 18:48:21 | BUY | XLF | 89 | 55.725 | basket |
| 15 | 19 Nov | 18:48:21 | BUY | XLE | 81 | 61.065 | basket |
| 16 | 19 Nov | 19:18:31 | BUY | TLT | 62 | 80.235 | duration |
| 17 | 20 Nov | 14:49:08 | SELL | XLE | 81 | 60.88 | thesis-break gap |
| 18 | 20 Nov | 17:18:15 | BUY | XLE | 81 | 61.178 | new entry |
| 19 | 20 Nov | 17:18:15 | BUY | QQQ 4 Dec 610 put | 3 | 14.86 | sleeve entry |
| 20 | 20 Nov | 17:46:42 | SELL | XLF | 89 | 55.203 | break below 55.30 |
| 21 | 20 Nov | 20:16:19 | SELL | TLT | 62 | 81.54 | target 81.60 |
| 22 | 20 Nov | 20:46:16 | SELL | QQQ 4 Dec 610 put | 3 | 21.09 | target exit, reconciled |
| 23 | 23 Nov | 14:49:15 | SELL | XLE | 81 | 60.581 | thesis break, RS −3.94 pp |
| 24 | 23 Nov | 14:51:29 | BUY | SPY | 6 | 718.047 | index beta |
| 25 | 23 Nov | 15:27:31 | BUY | TLT | 61 | 81.39 | real-rate path |
| 26 | 23 Nov | 16:06:50 | BUY | XME | 59 | 84.69 | metals |
| 27 | 23 Nov | 16:37:32 | BUY | GDX | 67 | 73.22 | gold miners |
| 28 | 23 Nov | 16:58:06 | BUY | QQQ | 7 | 638.47 | index beta |
| 29 | 23 Nov | 19:22:24 | BUY | JETS | 174 | 28.62 | air travel |
| 30 | 23 Nov | 20:06:26 | BUY | UAL | 46 | 108.39 | air travel |
| 31 | 24 Nov | 14:57:06 | SELL | QQQ | 7 | 640.731 | thesis break, inv < 641.95 |
| 32 | 24 Nov | 14:57:14 | BUY | XLV | 27 | 183.01 | drug pricing bucket |
| 33 | 24 Nov | 15:26:38 | BUY | XLE | 82 | 60.23 | energy |
| 34 | 24 Nov | 15:56:01 | SELL | WMT | 39 | 132.057 | target 131.10 hit |
| 35 | 24 Nov | 16:02:01 | BUY | KO | 51 | 86.86 ‡ | defensive; see the anomalous print |
| 36 | 24 Nov | 16:02:01 | BUY | QQQ 4 Dec 630 put | 2 | 14.30 | sleeve entry |
| 37 | 24 Nov | 16:26:24 | SELL | JETS | 174 | 28.19 | invalidation: flow < 0 |
| 38 | 24 Nov | 17:26:02 | BUY | XBI | 32 | 155.10 | biotech |
| 39 | 24 Nov | 18:51:56 | SELL | QQQ 4 Dec 630 put | 2 | 11.43 | **mandatory pre-event close** |
| 40 | 24 Nov | 18:54:38 | BUY | KRE | 71 | 69.696 | regional banks, flow +84.8M 5d |
| 41 | 24 Nov | 19:25:24 | BUY | MRK | 35 | 141.775 | pharma |
| 42 | 24 Nov | 19:25:27 | BUY | AAL | 240 | 12.545 | air travel |
| 43 | 24 Nov | 19:58:19 | BUY | XLE | 49 | 60.48 | energy add |
| 44 | 24 Nov | 20:50:35 | SELL | XBI | 32 | 156.594 | thesis break, main flow < 0 |
| 45 | 24 Nov | 20:50:35 | SELL | UAL | 46 | 107.465 | thesis break, 5d flow −6.2M |
| 46 | 25 Nov | 14:51:26 | SELL | SPY | 6 | 697.38 | stop-out: opened 703.02 below 704.05 |
| 47 | 25 Nov | 14:51:27 | SELL | XME | 59 | 80.35 | stop-out 80.70 + thesis break < 83.56 |
| 48 | 25 Nov | 14:51:28 | SELL | GDX | 67 | 68.078 | stop-out (70.75) |
| 49 | 25 Nov | 14:51:32 | BUY | DIA | 10 | 489.265 | SHRINK $5k, broad-market bucket vacated by the SPY exit |
| 50 | 25 Nov | 16:23:50 | SELL | TLT | 61 | 82.645 | target exit (82.77, intraday high 82.81) |
| 51 | 25 Nov | 16:25:23 | BUY | IEF | 108 | 92.32 | **PASS at the ceiling, $9,970.56** — "run14 PASS 10k" |
| 52 | 25 Nov | 16:51:03 | BUY | TLT | 120 | 82.70 | **PASS, $9,924.00** — real-rate bucket re-entered |
| 53 | 25 Nov | 18:20:27 | BUY | XLK | 26 | 153.394 | PASS, cut to `budget 3,996.20` on the printed operand **mv_room 4,145.22 (binding)** (slide 9) |
| 54 | 25 Nov | 20:23:29 | SELL | KO | 51 | 98.13 | target exit, **+$574.77** on the ‡ basis |
| 55 | 25 Nov | 20:24:54 | BUY | XLP | 55 | 92.375 | PASS $5,080.63, operand printed: "mv_room5157 cap" |
| 56 | 27 Nov | 14:48:31 | SELL | TLT | 120 | 81.86 | **DE-RISK** — MV $65,021.99 over the $65,000 cap; stop 81.85 breached at the open 81.81 and the 82.24 settle below the 82.42 pivot (order 3401847, filled 14:50:03Z), **−$100.80** |
| 57 | 27 Nov | 14:48:32 | SELL | IEF | 108 | 91.942 | stop-out: recorded stop 91.88 = the opening print and the day low (order 3401848, filled 14:50:03Z), **−$40.82** |
| 58 | 27 Nov | 15:20:04 | SELL | XLV | 27 | 183.325 | thesis break: RS vs SPY −0.31 pp since entry (order 3401949, filled in 20- and 7-share partials, remainder left working per the stage-6 no-cancel rule), **+$8.51** |

**Cancelled orders:** 3 — AAPL 1 share (17 Nov, deliberate non-marketable smoke test), TLT 62 and XLF 90 (19 Nov, both zero-fill, cancelled when the paired basket changed).

**Fees:** equity USD 0.99 + USD 0.000166/share on sells; options max(USD 1.99, USD 0.65 × contracts) + USD 0.31779 × contracts each way. Recorded per fill in each decision line's `reason`.

## Appendix B — What the judges can verify, and what they cannot

**Can verify:**

- Every one of the 58 fills above exists in the broker's order history for account 5830038 (`sim_trade_history_order_list`, 61 records across paged reads with `next_key`), with its order id quoted in the decision line's `reason`.
- The live prompt is byte-identical to `data/prompt/v31-system.txt` (verified at the r42 read-back), and every superseded version is archived in the same directory.
- The schedule is unchanged across all 45 revisions: cron, timezone, `stop_at`, identity, execution and the v15 wrapper were re-read after every write. r43, r44 and r45 wrote no cloud configuration at all, and the platform retired the schedule itself at 2026-11-27T20:46:13Z, 61 s after the final fire.
- The dashboard is read-only; nothing in it can place, amend or cancel an order. The local MCP login requests `quote:read` only, so it cannot trade at all.
- No credential is committed: `.env`, `data/.moomoo-mcp-tokens.json` and `data/telegram-state.json` are git-ignored.
- The 657 decision lines reproduce with the one-liner in `submission/README.md`.
- The final NAV, cash and MV are a live `sim_trade_*` read on 2026-11-29, two days after the close, so they are settlement figures and cannot move. `data/moomoo-snapshot.json` carries that read.

**Cannot verify, and stated as such:**

- **The log and the broker do not reconcile 1:1, and the gap is now fully decomposed.** 60 `executed` lines against 58 fills and 61 order records: 17, 18, 19, 20 and 25 Nov match exactly; 23 Nov over-logs by 3; 24 Nov under-logs by 2; 27 Nov over-logs by 1 because the XLV sell was written as two partial lines (20 @ 183.2765 and 7 @ 183.325) against one order id; and the QQQ 630P entry is logged `rejected qty 0` while the broker shows it filled. The fills table above is broker-sourced and authoritative. Two day-8 skip lines also carry `symbol: null` or a placeholder symbol and never reached the log at all.
- **Two fill prices are unexplainable from the tape:** KO 51 @ $86.86 on a 95.65–98.30 day (24 Nov), and QQQ 7 @ $638.47 against that day's low (23 Nov). Broker NAV is used unmodified. If the KO buy really printed near its 97.60 limit rather than $86.86, the cash ledger and the 25 Nov booked **+$574.77** both overstate by about $548 — **0.54% of NAV**. Since day 8 sold nothing at a loss large enough to offset it, the whole of the book's positive realized P&L still rests on that print: without it cumulative realized is **−$415.34** and the final return is about **+0.38%** instead of +0.93%.
- **Eleven scheduled fires lost the entire moomoo tool set**, classified by counting each session's registered `agent.mcp_tool_use` events across all 118 schedule-sourced sessions: 20:45Z 23 Nov (the close fire, $58.8k exposed into the weekend), 16:45Z / 17:45Z / 18:15Z 24 Nov, 15:45Z 25 Nov, three on the closed 26 Nov (14:45Z / 16:15Z / 18:45Z) and three on 27 Nov after the 13:00 ET close (19:15Z / 19:45Z / 20:45Z). **Five fell inside a live trading session.** All eleven failed closed — stage-1 stop, one `skipped` line, nothing placed. Re-measuring corrected our own record: the 25 Nov outage was the 15:45Z fire, not the 15:15Z fire r42 named; 15:15Z made 30 registered calls and recovered its five refusals on the bare-name retry, which is the first behavioural evidence that r42's rule works. Day 8's de-risk fire (14:45Z) is a partial case — 40 registered calls, then seven refusals at end-of-run — and so was day 7's 16:45Z fire, which logged "post-trade verification and close-based invalidation re-tests not possible" after the IEF and TLT buys; in both cases the fills are verified from the broker history, not from the run's own report.
- **Eval coverage is partial.** p1, p3, p5 and p7 are captured (p1 also on `efficient`, most recently against agent v39 / prompt v31); p2, p4 and p6 have never been run against a live session, and p8–p10 (delegation) were rendered moot by r39.
- **r40's sizing fix bound — on one session, and that session was the last one allowed to buy.** It landed at 2026-11-25T02:04Z: two tickets reached the ceiling at `floor($10,000 / limit)` ($9,970.56 IEF, $9,924.00 TLT) and every sub-ceiling buy stated the operand that cut it (XLP `mv_room 5157.75`, XLK `mv_room 4,145.22 (binding)`, DIA at its SHRINK $5,000 cap), against day 6 where eight buys averaged $4,395 and none named a cap. What remains unproven is the ceiling itself on a day with headroom, and it is now permanently unprovable: day 8 was exit-only, and the two ceiling tickets were sold by de-risk the next session.

## Appendix C — Submission checklist

- [x] After the 27 Nov half-session, run `npm run sync -- --sessions=20` and join every broker order to a decision line. Done at r43: the wider scan added 42 day-8 lines and 7 long-lost 26 Nov skip lines (the default scan covers only the newest ten sessions), and three reconciliation lines were appended by hand with broker-sourced timestamps and quantities, taking the log to **657 lines / 108 run ids** against **61 broker records**. The residual is decomposed on slide 11, not hidden: 23 Nov +3, 24 Nov −2, 27 Nov +1 (the XLV partial and its remainder).
- [x] Refresh slides 1–9, 11 and 12, and Appendix A with the 27 Nov close: final NAV **$100,931.92**, final SPY **728.32 (−1.36%)**, final fill count **58**, final decision-line count **657**, final drawdown **−1.07%**, and the settlement of the five close-based invalidations written on the 25 Nov entries — **four held** (XLE, AAL, MRK, KRE) **and TLT's broke**, which is the trade the desk closed at a loss.
- [x] Confirm the book is flat in options by the 27 Nov 13:00 ET close: **0 contracts** at the final read, and the last fires were exit-only, so nothing could auto-exercise into settlement.
- [x] Note whether any 25–27 Nov fire hit the tool outage: yes — **15:45Z on 25 Nov and three fires after the 13:00 ET close on 27 Nov**, all blind, all fail-closed, none placing an order. The full census across 118 scheduled fires is **11 blind fires**, five of them inside a live session. Re-measuring corrected r42, which had blamed the 25 Nov 15:15Z fire: that one made 30 registered calls and recovered its refusals on the bare-name retry.
- [x] r40 changed ticket size: day-7 average buy $6,771 vs $4,395 on day 6, the first two ceiling tickets of the competition, and every sub-ceiling buy printed the operand that cut it. The residual is not a reporting defect but an untestable one — 25 Nov was the last session permitted to buy, and day 8 could only sell.
- [x] Package the submission folder as three deliverables, done at r45: [`README.md`](README.md) (what is here and how to check it), this file (the slides, explained), and [`moomoo-paper-trader.pptx`](moomoo-paper-trader.pptx). The self-contained HTML deck the handbook offers as an alternative format is deliberately not produced — one rendered deck is easier to keep correct than two, and the PPTX is the format the handbook names first.
- [x] Re-render the PPTX from this file and proof every figure against Appendix A. The day-8 figures landed 29 Nov; r45 added the counter fixes (45 revisions / 67 commits, and slide 3's source line `r1–r45`) and stripped the author name from `docProps/core.xml`. The counters are the one figure set here that rots: re-check `git rev-list --count HEAD` and `grep -c "^| r" AGENTS.md` if the repo takes further commits before the tag, and re-render rather than leaving a stale count on a slide.
- [x] Sweep the repo for secrets before it goes public: no `QODER_PAT`, `TELEGRAM_BOT_TOKEN` or moomoo OAuth token value appears in any tracked file or in any of the historical blobs, and the generic credential-pattern sweep is empty. `.env`, `data/.moomoo-mcp-tokens.json`, `data/telegram-state.json` and `data/handbook.txt` are git-ignored.
- [x] Scrub personal data that is not a secret but should not be published: the second paper account's snapshot (`data/moomoo-snapshot.3971735.bak.json`, account 3971735 — not the competition account, and unused) is deleted; absolute local paths are rewritten repo-relative in `AGENTS.md`, and `_build/` and `dist/` (the vendored moomoo skill packages and build outputs) are removed from the tree but remain in earlier commits. **Not** rewritten: the git history, where every commit carries the operator's author name and email. That is the one thing a public release exposes which this package cannot remove without rewriting history — decide it deliberately before pushing.
- [ ] Record a 60–90 s dashboard screencast: KPI strip, equity/drawdown chart, positions, decision log, a cloud session. The schedule is retired, so the cloud side is now read-only history.
- [ ] Decide delivery: public GitHub repo, or a zip of the repo plus the deck. The secret sweep above is done, so a public repo needs no history rewrite to be safe on credentials.
- [ ] Tag the final commit and record the submission link in `AGENTS.md` (deadline 2026-11-30 23:59 SGT).
