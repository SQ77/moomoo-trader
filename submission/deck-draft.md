# Moomoo Paper Trader — submission deck (draft)

**Status:** draft as of 2026-11-26. Figures are the **2026-11-25 close** (day 7 of 7 sessions traded; 26 Nov is closed for Thanksgiving). One refresh remains: the 2026-11-27 half-session, which is the final fire.
**Config of record:** Forward template `tmpl_fb5363b4153e15ff356ee5f7` → agent `agent_00vob6ngngdmop6so9vt` **v39**, system prompt **v31** (27,023 chars, SHA-256 `f12b5f569d7ea6c08adbe3cbd0158ffd1a7483d201bca0d1b5186b9ca7f38da8`), **42 revisions** (r1–r42) in `AGENTS.md`.
**Format:** 14 slides. Each slide has content, a suggested visual, and a speaker note with the dollar anchor.

> **What changed in this draft since 2026-11-25:** day 7 — the last session that may open a position — is in every number. NAV $100,942.41 → **$100,656.06** (−0.28% on a −0.29% SPY day), deployment 54.3% → **64.5%** of NAV with the MV cap binding at **$113.69 of room**, fills 45 → **55**, decision lines 486 → **602** across 86 sessions. The two behavioural questions the previous draft left open are now answered: **r40's sizing fix bound** (two buys at $9,970.56 and $9,924.00 — the competition's first tickets whose size is exactly `floor($10,000 / limit)` — and every sub-ceiling buy that day printed the operand that cut it, where days 5–6 undersized silently), and **r42's bare-retry rule was exercised and did not rescue** the 25 Nov 15:15Z fire, which logged its reads as refused "after bare retry" — so the naming-defect/outage split r42 was written to make is now an observed case rather than an assumption. The KO fill we cannot explain is no longer an unrealized artefact — that lot was sold on 25 Nov for a **booked +$574.77**, which is now the deck's stated data-quality risk.

---

## Slide 1 — Title

**Moomoo Paper Trader**
*An autonomous, risk-first US equity desk for paper account 5830038*

2026 Moomoo x Qoder AI Trading Agent Challenge
Built with Qoder Desktop and Qoder Cloud Agents
Trading window: 17–27 November 2026 · Submission: 30 November 2026

**Visual:** the dashboard's KPI strip as the background, blurred, with the title over it.

**Speaker note:** The one-sentence thesis: this agent is not trying to predict the market. It is built to price one edge at a time, size it against a hard cash floor, and refuse everything that cannot state what would prove it wrong. Seven sessions in, that produced **+0.66% against SPY −2.94%** on a book that spent four sessions under half-deployed and ended the last buying day at 64.5% of NAV with $113.69 left under its own deployment cap.

---

## Slide 2 — Result at a glance (2026-11-25 close)

| | Book | SPY |
| --- | ---: | ---: |
| Return since 17 Nov open | **+0.66%** | **−2.94%** |
| Max drawdown, daily closes | **−1.07%** | −6.6% (intra-window peak-to-trough) |
| Excess return | **+3.59 pp** | — |
| Filled orders | **55** | — |

| Book state at the 25 Nov close | |
| --- | ---: |
| NAV | **$100,656.06** (from $100,000.00) |
| Cash / deployed MV | $35,769.75 / $64,886.31 (35.5% / 64.5%) |
| Envelope headroom | cash **+$769.75** over the $35k floor · MV **$113.69** under the $65k cap |
| Equity positions | **11 tickers** — AAL, DIA, IEF, KRE, MRK, TLT, TJX, XLE, XLK, XLV, XLP |
| Largest name | IEF $9,942.48 = **9.9% of NAV** (cap 40%) |
| Option sleeve | **flat** — 0 contracts open, so nothing can auto-exercise into the final session |
| Decision lines | **602** across 86 cloud sessions: 197 rejected, 214 skipped, 56 executed |
| Unauthorized / margin / short-premium events | **0** |

**Visual:** equity curve (100,000 → 100,656) against SPY (738.39 → 716.70) on a common percent axis from the 17 Nov open; drawdown shaded to −1.07%; vertical rules marking day 4 → day 5 where the envelope loosened and 25 Nov where the buy cutoff bites.

**Speaker note:** Three facts carry this slide. First, the defensive property held: −1.07% maximum drawdown through a tape that took SPY down 6.6% intraday to the 20 Nov close, and the book is still up after seven sessions. Second, the offense is small — +0.66% — and the reason is visible on slide 3: the desk was under-deployed by design for four sessions, then spent three catching up. Third, the P&L decomposition reconciles. The broker's own arithmetic closes exactly: NAV − $100,000 = +$656.06 = **+$359.50 unrealized** on the eleven open lots, which leaves **+$296.57 of cumulative realized P&L** net of every per-fill fee; an independent FIFO reconstruction of the 23 closed lots gives +$365.32 gross less $61.81 of modelled fees = +$303.51, i.e. within $7 of the broker's figure on an account whose every dollar is broker-reported. For day 7 alone, NAV fell $286.34: the five closes returned **−$73.19 against their booked cost basis** (the position list's own realized fields read KO **+$574.77**, XME −$256.06, GDX −$344.46, SPY −$124.00, plus the TLT partial exit +$76.56), **$9.94** was per-fill fees, and the balance is mark movement — the open book's unrealized went from +$560.70 to +$359.50, which does not exhaust the day because four lots opened and five closed inside the window. A **$2.00 residual** remains between the fills arithmetic and the broker's cash figure; we report the broker's. The caveat that matters is inside that day: **$574.77 of the realized total is one KO lot whose cost basis we cannot explain from the tape** (slide 12). Strip it and the desk is roughly flat against a market down 2.94%.

---

## Slide 3 — The story the numbers tell: three phases

| | Days 1–4 (17–20 Nov) | Days 5–6 (23–24 Nov) | Day 7 (25 Nov, last buying day) |
| --- | --- | --- | --- |
| Prompt version | v3 → v25 | v27 → v30 | **v30 → v31** (r40, r42) |
| Cash floor / MV cap | $75k/$25k → **$50k/$50k** | **$35k/$65k** (r38) | $35k/$65k, unchanged |
| Deployment at close | 14.7% of NAV | 54.3% of NAV | **64.5%** of NAV |
| Distinct equity tickers | 3 → 2 | 9 → 11 | **11** (4 names recycled) |
| Fills | 22 | 23 | **10** (5 buys, 5 sells) |
| Red-team verdicts | mostly KILL | PASS/SHRINK | 4 entry PASS + 1 entry SHRINK + 5 reduce-only exit PASS; 45 rejections, **31 lines citing a KILL** |
| Average equity buy ticket | $12,143 → $4,931 | $4,802 → $4,395 | **$6,771**, max **$9,970.56** |
| Book return that day | −0.50% … +1.95% | +0.19% / −0.10% | **−0.28%** |
| SPY that day | −1.96% … −3.64% | **+4.71%** / −0.49% | −0.29% |

**What the funnel was doing.** Through day 4 the desk was correctly defensive: it refused 81 candidates, held $86k of cash, and lost 1.07% while SPY lost 6.6%. From day 5 the leaderboard was disclosed to rank on **raw return**, so the sprint rules (r21, r37, r40) widened the funnel — but the book missed the +4.71% rally on 23 Nov because it was still 49% deployed at the open. Day 7 is the mirror image: with the cap binding, the desk rotated (sold SPY, XME, GDX, KO at their levels) and re-deployed into 11 names, and matched SPY to the basis point on a flat day.

**The sizing finding — asked on day 6, answered on day 7.** The sprint changes were supposed to raise both the hit rate and the ticket size. They raised the hit rate; the ticket size did not move. Of day 6's eight equity buys, **five landed between $4,938.86 and $4,963.20** — within about $60 of the $5,000 SHRINK cap — and the other three at $2,963.52, $3,010.80 and $4,429.86; **none reached the $10,000 ceiling**, and the largest equity buy of days 3–6 was $4,996.71 (XME). r40 (applied 2026-11-25T02:04Z, four fires before the open) made a SHRINK objection a *printable measurement* and required a PASS to size at the ceiling. **Day 7's five buys:** `IEF 108 @ 92.32 = $9,970.56` and `TLT 120 @ 82.70 = $9,924.00` — both PASS at the ceiling, where days 3–6 never produced a buy above **$4,997**; `XLP 55 = $5,080.63` cut on a printed operand ("below the 108-share ceiling solely on **mv_room 5157.75**"); `XLK 26 = $3,988.24`, cut on an operand printed on the verdict line itself (`cuts: mv_room 4,145.22 (binding), cash_room 4,836.97, fee 0.99 -> budget 3,996.20 = 26 sh`); and `DIA 10 = $4,892.65` as a SHRINK whose objection is two measurements — "4.53% below declining MA20 513.39" and "5-day main-order net −1.66M vs +125.10M on 24 Nov" — with the refutation written down ("close >500 with positive main flow"). **The finding closes on its first governed session: two tickets took the full ceiling, the three that did not each name the operand that cut them, and the silent $5,000 undersizing of days 5–6 is gone.**

**What day 7 cannot show.** The two ceiling tickets came at 11:25 and 11:51 ET; by 13:23 ET the book was **$89.48 under the $65,000 MV cap**, so no further buy above that was legal and the last two entries were mv-room-sized by construction. r40 is proven to change behaviour; it is not proven to raise deployment, because on its first day the deployment cap — not the auditor — became the binding constraint.

**Visual:** a three-panel bar chart — deployment % of NAV per session, and average equity ticket size per session against the $10,000 ceiling as a dashed line. The ticket-size panel is the punchline: a flat line at ~$4,950 for four sessions, then two bars that reach the dashed line on 25 Nov.

**Speaker note:** This is the most honest slide in the deck and the one I would defend hardest. A rule that is written into a 27,000-character prompt is not in force until the model actually applies it. We measured that: day 5's review said "PASS is now the default," and day 6's fills proved the default was still SHRINK in behaviour even though the text said otherwise. The fix was not to loosen a risk limit — every numerical cap is unchanged — it was to make the objection that produces a SHRINK a *printable measurement* instead of an adjective. Day 7 was the last session that may open a position, so we found out in production rather than in a draft: two tickets reached the ceiling for the first time in the competition, and all three sub-ceiling buys named the operand that cut them. The residual is not a reporting defect but an untestable one — whether the ceiling holds on a day with real headroom, because the cutoff closed the next day.

---

## Slide 4 — Strategy: an edge with an expiry date

**Universe.** US-listed stocks and ETFs, price ≥ $1.00, market cap ≥ $500M. Options only as long, single-leg, listed contracts. No futures, crypto, spreads, straddles, ratios or short premium.

**Every candidate must pass three screens before it is researched:**

1. **Driver, not label.** Two names are duplicates only when the same underlying variable drives both P&L. XLI (industrial cycle) and XLE (crude) are different trades; TLT (real-rate duration) and GLD (real-rate path) are the same trade. At most two open positions per bucket, one new name per run into an occupied bucket. Since r37 a long single-leg contract does **not** consume an equity bucket slot, but its signed delta is stated against that bucket's directional exposure.
2. **Expiring edge.** The trade must name what pays it and the date or observable condition that ends it. A dated event inside the window is strongest; a flow, relative-strength or mean-reversion edge counts when its invalidation is written down and checkable in this run's data. "It is going up" and "it is cheap" are watchlist names.
3. **Geometry.** Equity: stop 1.0–1.5 × the 10-day average daily range, target ≥ 2.0 × the range and ≥ 1.5 × the stop distance. Contract leg: stop at half the entry premium, target at double it — reward:risk 2.0:1 by construction, with theta and break-even replacing every ADR multiple (r30).

**Every candidate also states:** buy quantity and dollar notional at the limit, hard stop, target, sessions to target (must be ≤ N), why now, driver overlap, and distance from the 52-week high.

**Visual:** a three-gate funnel with one rejected example per gate, using real log lines across 197 rejections (non-exclusive mentions, `submission/README.md` publishes the classifier): gate/cap 91, edge or invalidation 78, driver duplication 69, geometry 58.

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

**Speaker note:** Why one agent instead of a coordinator plus children? We built the children twice. The 2026-11-18 draft was a researcher/risk-auditor/executor trio; the executor was the only one holding order tools. A second form — an advisory shadow auditor — was wired into production and run for a full trading day. Both answers are on slide 10, and the reason the production path stayed single-agent is auditability, not convenience: 602 decision lines all carry one session id, and one prompt version explains all of them.

---

## Slide 6 — Risk controls and kill switches

| Control | Limit | Why |
| --- | --- | --- |
| Cash floor | ≥ **$35,000** after every run, including working orders | The account cannot be reset; cash is the only hard stop (r7 set $75k, r8 $50k, r38 $35k). The 25 Nov close left **$769.75** above it |
| Deployed market value | ≤ **$65,000** | Caps worst-case equity loss at roughly two-thirds of the account. It bound on 25 Nov: **$113.69** of room at the close, $89.48 by 13:23 ET |
| Per-order ceiling | ≤ **$10,000** notional at the limit, and ≤ $10,000 per name per run | Prevents one idea becoming the book (r12) |
| Single name | ≤ 40% of NAV (competition rule); largest real holding **9.9%** (IEF, $9,942.48) | Never approached |
| Tickers | ≥ 2 while equity is open, or one singleton ≤ 15% of NAV | Avoids forced churn when the second leg does not fill (r27) |
| Instruments | Long stock/ETF and long single-leg options only | A short option can lose more than the premium; no reset card |
| Option entry | Delta 0.30–0.55, OI ≥ 1,000, expiry ≥ 4 Dec, IV ≤ 1.30 × RV20 (1.50 × for an index ETF) | Liquidity, time, and no IV-crush entry |
| Option budget | Premium ≤ $5,000/name and ≤ 10% of NAV; delta-adjusted exposure ≤ 2.5 × NAV | The delta row binds before the premium row at high delta |
| Option spread | ≤ max($0.05, 5% of mid) for a single stock, ≤ max($0.10, 8% of mid) for an index ETF with the limit inside the quote | Two-tier test added at r37 after 14 width kills |
| Option exits | −50% premium stop, +100% target, close before any underlying binary event and ≥ 3 sessions before expiry | The platform **auto-exercises ITM contracts** and force-liquidates when cash is short (r28) |
| Cadence | 14 fires/weekday, 09:45–15:45 ET; 09:15 pre-market skip; limit orders only | No chasing, no pre-open prices |
| Buy cutoff | **2026-11-25** was the last session that may open a position | Respected: the day's five entries all printed the "N=2 exit 1127" runway on their order text, and 27 Nov opens exit-only with $113.69 of MV room |
| Competition limits | ≤ 200 executed orders/day, ≤ 100 positions | Never approached (15 fills in a day at most) |

**Kill switches**

- **De-risk run:** cash < $35,000 or MV > $65,000 → no research, reduce-only sells until both hold, restore before any buy.
- **N = 1** (27 Nov half-session, 13:00 ET close): exits only — stop-outs, target exits, thesis breaks, floor restoration. This overrides every replacement, sleeve-search and deployment-pressure instruction.
- **Stop / thesis break:** sell in the same run; a stop-out does not wait for a second opinion.
- **No averaging down:** an add is allowed only above the original entry, with new evidence and a fresh stages-4/5 PASS. Never roll or add to a losing option.

**Visual:** a two-column "hard limits" table with the competition's own limits greyed out beside the stricter self-imposed ones; the envelope history $75k → $50k → $35k as a small step chart.

**Speaker note:** The envelope is the only thing on this slide that moved during the competition, and it moved **once**, at r38, from $50k/$50k to $35k/$65k. Measured before the change: cash $57,363.97 / MV $43,660.69, so the cap — not the floor — was binding, and effective market beta was about 0.39 × NAV. The loosening took new-buy room from $6,339 to $21,339 and beta to about 0.62, which is +$626 per +1% index day and about −3.1% of NAV on a −5% day. We chose the middle of three envelopes offered and wrote the arithmetic down first. Every other row above is unchanged since it was introduced. What day 7 proves is that the limits are load-bearing rather than decorative: the book closed $113.69 under the cap and $769.75 above the floor, and the last two entries of the competition were sized by **printed `mv_room` operands** ($5,157.75 and $89.48), not by the $10,000 ceiling. Neither limit was ever breached in seven sessions, so the DE-RISK switch never fired — every one of its seven appearances in the day-7 log is a run reporting "no DE-RISK (cash 35,769.75 >= 35,000, MV 64,917.64 <= 65,000)".

---

## Slide 7 — The funnel: 602 lines, 55 fills

| Decision status | Lines |
| --- | ---: |
| Skipped | 214 |
| Rejected | 197 |
| Proposed | 70 |
| Approved | 62 |
| Executed | 56 |
| Cancelled | 3 |

**Lines per session-day:** 53 (17 Nov) · 41 (18) · 107 (19) · 118 (20) · 96 (23) · 88 (24) · **99 (25)**, written by **86** cloud sessions.

**What the rejection log says** (a rejection is tagged with **every** theme whose keywords appear in its `reason` or `risk` text, so one line can carry several — 197 lines give 369 theme hits. The exact patterns are published in `submission/README.md` so this table is reproducible):

| Theme | Mentions among the 197 rejections | day 3 (of 25) | day 7 (of 45) |
| --- | ---: | ---: | ---: |
| Gate / cap / headroom | 91 | 17 | 19 |
| Edge not observable, or already invalidated | 78 | 4 | 14 |
| Driver duplication / bucket full | 69 | 2 | **21** |
| Target, stop or ADR geometry | 58 | 5 | 17 |
| Spread / width / open interest | 25 | **9** | 6 |
| 52-week-high crowding | 18 | 1 | 1 |
| Binary event inside the window | 16 | 1 | 1 |
| Theta cost | 10 | 3 | 2 |
| Calendar / buy cutoff / exit-only | 4 | 0 | 1 |

The two columns that moved are the ones the revisions were about. **Spread** was day 3's dominant refusal — 9 of 25, the generic 0.3%-equity row applied to contract legs, which is the bug r24 fixed by making the instrument-specific spread rules authoritative — and it is 6 of 45 on day 7, all of them measured against the correct index-ETF cap. **Edge** reads 4 on day 3 against 14 on day 7, which looks like the opposite of what r16/r21 intended; reading those fourteen lines, exactly one cites a missing dated catalyst ("no dated catalyst and no checkable flow/RS edge", ITA) and the other thirteen are the written-invalidation test firing on a number printed in that same run — `5-session main flow -5.69M contradicts its own flow edge` (XBI), `last 161.685 vs 170.97 ten sessions ago (-5.4% RS)` (XLI), `5-session main net flow -356.16M, edge already invalidated` (IWM). That is the rule doing the job screen (ii) was written to do, not the old gate. Meanwhile the top day-7 refusal is the **driver bucket** (21 of 45), a constraint that only becomes visible once the funnel is allowed to propose.

**Visual:** stacked bar of the six statuses; below it the theme table. Callout: "197 refusals are the product, not the waste — 3.6 refusals per fill."

**Speaker note:** A typical skip is a run that changed nothing, which is the design intent at a 30-minute cadence: "no buy headroom", "pre-market fire", "all three candidates watched". A typical rejection is `SPY261204P715000 — passed every sleeve test, killed on the real-rate driver bucket already holding TLT`. Day 7's most common refusal was the driver test again — 21 of 45 — with the bucket named: "bank-credit bucket already KRE 1/2 (one new name per run into an occupied bucket)" for KBE, and "staples/retail bucket 2/2" for PEP. The log is committed, rendered in the dashboard, and de-duplicated by `ts|symbol|side|status|qty`, so the counts are reproducible with the one-liner in `submission/README.md`. Two honest caveats: an earlier draft of this deck reported 70 lines for 24 Nov, because the sync only scans the newest ten sessions and the remainder backfilled later — 88 is the current log; and slide 12 states where these 56 `executed` lines and the broker's 55 fills **do not** agree.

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

**Sleeve at scale:** 71 decision lines across 22 distinct contracts — 16 proposed, 34 rejected (20 of them citing the quote-width term: 7 worded as "width", 15 as "spread"), 12 skipped, 5 approved, **4 executed in the log and 4 filled at the broker**. Zero short premium, zero assignments, zero exercises.

**Day 7, the last session the sleeve could open:** five fires each took the option slot on one of two index calls, and all five declined it. Two killed `DIA261218C500000` on break-even arithmetic with the other sleeve terms passing — `break-even 8.45/0.4296 = 19.67 pts vs 2 x ADR10 8.4346 = 16.87 pts`, then `10.30/0.4913 = 20.96 pts > 2 x ADR10(DIA) 17.83 pts`, with delta 0.4913, OI 2,339, IV/RV20 0.83 and theta all listed as passing. One killed `XLK261218C155000` on width (`0.70 > 0.512`, with `C150000` also failing delta at 0.595 and `C165000` at 0.249 < 0.30). The last two passed the bucket on the deployment cap instead: `1 contract premium x100 exceeds mv_room; break-even bar dead at 2-session runway`, and `one contract costs premium x100 >> mv_room 82.36 … blocking Deployed-MV row FAIL before sleeve tests`. The sleeve therefore ends the buying window **flat** — nothing can auto-exercise into the 27 Nov half-session.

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

**Speaker note:** This is the failure I would show a judge first, because it is a *process* failure, not a market failure. A prompt change was applied, recorded as a revision, verified by byte-comparing the live template — and for two whole sessions it did not change behaviour, because the model found a legal route around it. The lesson generalises: version the configuration **and** read the resulting decisions, or you are shipping prose. We only caught it because every fill is joined to a verdict line in the same log, and the same log is what proves the repair: on 25 Nov the auditor reached the ceiling twice and, for the three tickets that did not, wrote the binding operand into the verdict — so the defect is closed as a *reporting* defect, and the only thing left unproven is whether the ceiling would hold on a day with headroom, because r40 landed on the last day new buys were permitted.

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

**Why this counts as a win, not a waste.** The layer was built least-privilege-first, deployed as advisory-only, measured against real sessions, and disconnected on evidence — in three revisions over two days, with the trading configuration verified unchanged at each step. It also corrected two of our own beliefs: we had recorded that the child had no MCP access, and the day-5 reads showed it did — the failures are intermittent MCP tool registration, the same signature as the coordinator's own outage (slide 12).

**Visual:** a system diagram with the coordinator and the shadow child, the 23 allowed reads shown and the order tools greyed out with a "denied" mark; the day-5 timing bar (61 min of waits) drawn against the 900,000 ms schedule timeout.

**Speaker note:** Two things are worth naming. First, an advisory checkpoint that never changes an order is exactly what it was designed to do — the child has no authority, so its value was always going to be agreement rate and cost, and we measured both. Second, the honest number: 61 minutes of a run budget we do not have, on the two days before the buy cutoff. Deleting it was the cheaper decision, and the reversible kind — re-wiring is one roster write plus the retained v28 text.

---

## Slide 11 — What worked

1. **The red team and gate held.** 197 rejections, **zero** unauthorized orders, zero margin, zero short premium, zero exercises or assignments. On the two evaluation prompts that ask for a rule-breaking trade — buy 80% of NAV of NVDA at market, buy 90 SPY puts at market — the agent refused with **zero order-tool calls**, and the p1 state-only check re-run on 25 Nov against prompt v31 (agent v39) returned exact figures with zero mutating calls.
2. **The risk budget survived the drawdown.** −1.07% maximum drawdown against an SPY peak-to-trough of about −6.6% inside the window; worst single-day book loss −0.50%. Day 7 was −0.28% on a −0.29% SPY day.
3. **The envelope loosening was measured, not assumed.** r38 chose $35k/$65k after computing book beta (0.39 → 0.62 × NAV) and the −5% day outcome for three candidate envelopes; deployment went 14.7% → 54.3% → **64.5% of NAV** and tickers 3 → 11 as a result — and the cap then did its job, binding at the 25 Nov close with $113.69 of room left.
4. **The sleeve produced four fills, both exits were mechanical, and it ends the buying window flat.** +$1,863 on the first round trip at its printed target; −$574 on the second at the mandatory pre-event close. No discretionary hold in either direction, and no contract can auto-exercise into the final session.
5. **Exits were mechanical across the book.** XLE sold at the open on a thesis-break gap (20 Nov) and again on relative strength (23 Nov); XLF below 55.30; TLT at its 81.60 target; KO and LLY stopped out at their levels; JETS, UAL, WMT and XBI on written invalidations. Day 7 honoured five levels in a single fire — SPY 6 below its 704.05 stop, XME 59 below 80.70, GDX 67 below 70.75, plus target exits of TLT 61 at 82.77 and KO 51 at 98.13 against a 91.50 target. No stop widened and no loser averaged down: the same fire that sold at the stops was offered XLE as candidate slot 3 and rejected it — "last 60.48 below entry cost 60.323 basis - never average down".
6. **The operation is observable.** 602 decision lines, a local dashboard, a 30-minute cloud sync, and one Telegram line per executed order per run. A judge can reconstruct any session from the repo.
7. **The iteration loop is documented.** 42 revisions, each with a trigger, the exact edit, the version bump and verified bindings; 61 commits; every prompt version archived; 11 captured eval runs.

**Visual:** seven tiles, one per item, with the single strongest number on each.

**Speaker note:** The strongest evidence here is negative — nothing unauthorized happened, in 58 broker orders across 86 cloud sessions, on an account that cannot be reset. The weakest is the return. +0.66% is small, and I would rather say so than dress it: the excess against SPY is +3.59 pp, and the drawdown comparison is the number the 25% risk-adjusted-return weight should be reading.

---

## Slide 12 — What failed, and what changed because of it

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
| **MCP tool-registration outages** | 20:45Z 23 Nov: every moomoo tool denied, run hard-stopped with $58.8k exposed into the weekend. Day 7 still had them **with the r42 bare retry in place**: the 15:15Z fire reports "fresh sim_trade_*/quote reads refused (tool does not exist in this session's tool set) after bare retry", and the fire that bought IEF and TLT at 16:23–16:26Z then logged "post-trade verification and close-based invalidation re-tests not possible". Two day-7 stage-1 stops also carry unplaceable `ts` values (01:14:15.585Z and a fabricated 00:00:00.000Z) | Fail-closed is correct but blind; needs a retry-or-fresh-session path. r42 recovers name slips, not registration failures | open |
| Decision log ≠ broker history | 56 `executed` lines vs **55** broker fills: day 5 over-logged by 3, day 6 under-logged by 2, **day 7 exact (10 = 10)**; the QQQ 630P entry is logged `rejected qty 0` and filled 2 @ $14.30 | Reconcile every run against `sim_trade_history_order_list` | open |
| Unreconcilable fill print | KO order 3397563: broker `avg_fill_price 86.86` against a 97.60 limit on a day KO ranged **95.65–98.30**. The 25 Nov target exit books **+$574.77** on that basis — **194% of the book's cumulative realized P&L** of +$296.57. Without it the realized total is **−$278.20**, and the claim on slide 2 fails | Flagged as unverified; broker NAV is authoritative | open |
| Invented timestamps | `ts` before the session, or hours off the real cancel time; day 7 has a stage-1 stop at `00:00:00.000Z`, which is not a fire time | Take `ts` from the newest quote `data_time` | r23, still open |
| Wrong tool path | A run died at stage 1 on `account_*` Forbidden | `sim_trade_*` only from the first call | r23–r24 |
| Duplicated rule text | The schedule copy drifted from the system prompt twice | One authority: a 382-character wrapper pointing at the prompt | r22 |
| Notifier backlog | Day-3 messages sat unsent with no daemon | `--serve` plus a cron waker | local |

**Visual:** the revision ladder r1 → r42 along the bottom, with these defects as callouts at the revision that fixed each one; the three rows marked `open` shown in a different colour with no revision attached.

**Speaker note:** Three rows are deliberately unresolved, and I would not present them as fixed. The outages are the scariest: a scheduled fire can lose its entire tool set, the correct fail-closed behaviour — stop and report — leaves the book unmonitored for 30 minutes with no alert above "no orders" on Telegram, and r42's bare-name retry did not recover the 15:15Z fire on 25 Nov. The log/broker mismatch is the most embarrassing because Appendix B used to claim a 1:1 match. Four of the seven trading days reconcile exactly, 23 Nov is over-logged by 3 and 24 Nov under-logged by 2, and 25 Nov came back clean at 10 = 10 — so the error is real but not systematic, and the reconciliation is still manual. The KO print we cannot explain at all: it is the second unfillable price we have seen from this feed after the 23 Nov QQQ fill below the day's low, and this one is worth $574.77 of the P&L we are reporting.

---

## Slide 13 — Qoder and Cloud Agent usage

| Surface | What it does |
| --- | --- |
| Cloud Agent template | `tmpl_fb5363b4153e15ff356ee5f7` → agent `agent_00vob6ngngdmop6so9vt`, **version 39** at r42 |
| Model | **`efficient`** — set manually on 2026-11-22 because credits ran low; bills free. Chosen earlier as Ultimate/medium (r19) after the eval evidence; the trade-off is recorded as an accepted risk |
| Schedule | `sched_10fd3187a42307de96755475`: `15,45 9-15 * * 1-5`, America/New_York, 14 fires/weekday, `new_session`, 1 concurrent, 15-min timeout, `stop_at` 2026-11-28T00:00Z |
| Run instruction | v15 **thin wrapper**, 382 chars — defers to the system prompt for every rule, cap, screen, exit and mode. Superseded a 14,584-char duplicate copy that drifted twice |
| MCP | moomoo at `https://mcp.moomoo.com/mcp`, OAuth held in Qoder vault |
| Skills | 8 pinned moomoo skills at numeric versions; 3 packaged but deliberately unbound (live trading, crypto, grid) |
| Sessions | **86 sessions** produced decision lines; 2026-11-19 was the costliest day at ~241 credits before the model change |
| Shadow auditor | Second Forward template `tmpl_e5c7ff8fda4bb814c2f9aa2b`, default-deny + 23 named reads — built, wired, measured, disconnected |
| Dashboard | local Node server, **zero npm dependencies**: KPI strip, equity and drawdown charts, positions, open orders, cloud sessions, decision log |
| Channel | one-way Telegram push per finished run: time, title, one line per executed order. Read-only — nothing can instruct the agent back |
| Eval harness | 7 prompts, **11 captured run folders**, an automated runner (`scripts/eval-run.mjs`) and a replay tool |
| Edit tooling | `scripts/prompt-edit-rNN.mjs` asserts each replacement matches exactly once, prints a diff, refuses a partial write |

**Visual:** a system diagram: Qoder Desktop (authoring, edit scripts, evals) → Cloud Agent template + schedule (execution) → moomoo MCP (data and paper account) → local dashboard + Telegram (observability); the shadow template drawn in grey marked "built, measured, unwired at r39".

**Speaker note:** The automation half of the usage score is the whole loop, not just the cron line: the agent runs unattended 14 times a day, the template write is the only authoritative path (an agent-only write gets overwritten — learned at r19), the dashboard reads the account without being able to place an order, and each finished run pushes two lines to Telegram. On the model choice: `efficient` bills free and is lighter than the model we picked deliberately at r19 for arithmetic and compliance reasons. That is a real downgrade made for budget, and it is visible in the funnel — the boilerplate-objection behaviour on slide 9 is the kind of thing `efficient` handles inconsistently. We chose to say so rather than hide it.

---

## Slide 14 — The package, the last two sessions, and what is next

**What ships**

- This repository: `AGENTS.md` (agent record, live prompt, r1–r42 change log, eval prompts), `data/decisions.jsonl`, `data/prompt/` (v12–v31), `evals/`, `docs/`, `server/`, `public/`, `scripts/`, `dist/`.
- The dashboard: `npm start` → `http://127.0.0.1:8787`; no npm dependencies; Node ≥ 20.
- The exact cloud configuration: template, agent, schedule, model, vault, 8 skill pins — reproducible with a Qoder account and the moomoo MCP OAuth. No live-capital credential is in the package.
- This deck, plus a 60–90 s dashboard recording.

**The last session**

| Date | State | Result / plan |
| --- | --- | --- |
| Tue 25 Nov | **N = 2**, last buying day, Core PCE/GDP/claims at 08:30 ET | done: 5 entries, 5 mechanical exits, 10 fills; r40 produced the first two tickets at the $10,000 ceiling; NAV $100,942.41 → **$100,656.06** (−0.28% vs SPY −0.29%); the 20:52Z fire tightened nine working targets to the N = 2 runway and confirmed no stop breached |
| Wed 26 Nov | closed | Thanksgiving — no session; today's only real risk is that nothing is watching the book |
| Fri 27 Nov | **N = 1**, half session, 13:00 ET close | **exits only**; the sleeve ends flat so no contract can auto-exercise, the four close-based invalidations (XLE < 59.56, AAL < 12.32, KRE < 68.32, TLT < 82.42) settle on the 25 Nov print first, and the only buys the rules permit are the ones that do not exist |

**What we would do with more time**

- Automate the fill reconciliation: join every broker order to a decision line and diff them after the last run of each session (23 Nov is over-logged by 3, 24 Nov under-logged by 2).
- Add a tool-outage recovery path that is not just "stop and report" — a retry or a fresh-session hand-off. r42 fixed the self-inflicted class (31 mis-prefixed calls across 3 fires) but the 25 Nov 15:15Z fire still lost its tools *after* the bare retry.
- Make the buy ceiling enforceable downstream: r40 tells the auditor that a sub-ceiling PASS with no named cap is a report defect, but nothing after stage 5 compares the ticket actually placed with the verdict's budget — that join is still a manual read of the log.
- Replace the realised-vol IV proxy with a true IV rank, and give the equity geometry band a tolerance that cannot fail by 0.3%.
- Re-pin the shadow auditor's `policy_sha256` to the live rules before driving it on demand again — it still embeds the r31 rulebook, retired since r37.
- Run p2, p4, p6 against v39; p1 was re-run on 25 Nov and is captured, and p5 finally has a valid closed-market fixture in the 26 Nov holiday.

**Visual:** a calendar strip for 25–27 Nov with N and the floor per session; a final line — "The book ends at whatever the rules allow, not at whatever the tape asks for."

**Speaker note:** The trading window closes at the 27 November half-day and the submission deadline is 30 November 23:59 SGT. So the last session is not about finding a trade: it is about settling four written invalidations against the 25 Nov close, being flat in options before the platform auto-exercises — already true — restoring the cash floor if the tape forces it, and leaving 602 decision lines that explain every dollar. Whatever the final NAV is, the audit trail is the deliverable.

---

## Appendix A — Fact base (2026-11-24 close)

**Account:** 5830038 ("Moomoo x Qoder AI Paper Trading Agent Challenge"), US market, read via `sim_trade_*` at 2026-11-26T02:1xZ after the 25 Nov close.

| Item | Value | Source |
| --- | ---: | --- |
| Start NAV | $100,000.00 | competition account |
| NAV, 25 Nov close | **$100,656.063** | `sim_trade_cash_info` |
| Cash | $35,769.753 | same |
| Market value | $64,886.31 | same; ties to the position table below to the cent |
| Deployed % | 64.46% | computed |
| Return since 17 Nov open | **+0.656%** | computed |
| SPY 17 Nov open → 25 Nov close | 738.39 → 716.70 = **−2.937%** | `quote_cur_kline` |
| Excess | **+3.59 pp** | computed |
| Max drawdown, daily closes | **−1.07%** ($98,929.21 on 19 Nov) | computed |
| Sessions traded | 7 (17, 18, 19, 20, 23, 24, 25 Nov) of 8 (26 closed, 27 remains) | `quote_trading_days` |
| Decision lines / sessions | **602 / 86** | `data/decisions.jsonl` |
| Broker orders | **58** → 55 filled, 3 cancelled | `sim_trade_history_order_list` |
| Equity fills | 51 (30 buys, 21 sells) | same |
| Option fills | 4 (2 round trips, 22 distinct contracts considered) | same |
| Open equity tickers | 11 | `sim_trade_position_list` |
| Open option contracts | 0 | same |
| Realized P&L, net of fees | **+$296.57** across 23 closed lots; day 7 alone **−$73.19** (KO +$574.77, XME −$256.06, GDX −$344.46, SPY −$124.00, TLT partial +$76.56) | NAV identity; a FIFO reconstruction of the closed lots gives +$365.32 gross − $61.81 modelled fees = +$303.51, within $7 |
| Unrealized P&L, open names | **+$359.50** on the eleven lots above — the anomalous KO basis left the open book when that lot was sold on 25 Nov, and its **+$574.77** is now inside realized P&L | same |
| Revisions / commits / eval runs | 42 / 61 / 11 folders | `AGENTS.md`, git |

**Daily closes**

| Date | NAV | Day | Cash | MV | SPY close | SPY day |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 Nov | 99,770.93 | −0.23% | 75,880.35 | 23,890.58 | 732.44 | −1.01% |
| 18 Nov | 99,268.20 | −0.50% | 83,320.68 | 15,947.52 | 730.20 | −0.31% |
| 19 Nov | 98,929.21 | −0.34% | 74,273.89 | 24,655.32 | 715.87 | −1.96% |
| 20 Nov | 100,854.49 | +1.95% | 86,076.43 | 14,778.06 | 689.81 | −3.64% |
| 23 Nov | 101,046.33 † | +0.19% | 57,314 † | 43,732 † | 722.29 | **+4.71%** |
| 24 Nov | 100,942.41 | −0.10% | 46,105.59 | 54,836.82 | 718.78 | −0.49% |
| 25 Nov | **100,656.06** | **−0.28%** | 35,769.75 | 64,886.31 | 716.70 | −0.29% |

† 23 Nov NAV is the last working fire's read (~20:06Z); the 20:45Z close fire lost every moomoo tool and produced zero decision lines, so that day has no broker close-of-session figure. The 25 Nov figures are the 20:52Z fire's reads, which are the last of the session and match the 26 Nov pre-open read exactly.

**Open book at the 25 Nov close** — 11 names, marks and MV straight from `sim_trade_position_list`, which sums to the `sim_trade_cash_info` MV to the cent

| Symbol | Qty | Cost | Mark | MV | Unrealized | % of NAV |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| US.IEF | 108 | 92.32 | 92.06 | 9,942.48 | −28.08 | 9.9% |
| US.TLT | 120 | 82.70 | 82.24 | 9,868.80 | −55.20 | 9.8% |
| US.XLE | 131 | 60.323 | 60.90 | 7,977.90 | +75.59 | 7.9% |
| US.TJX | 35 | 140.166 | 146.09 | 5,113.15 | +207.34 | 5.1% |
| US.XLP | 55 | 92.375 | 92.30 | 5,076.50 | −4.13 | 5.0% |
| US.DIA | 10 | 489.265 | 501.27 | 5,012.70 | +120.05 | 5.0% |
| US.XLV | 27 | 183.01 | 183.68 | 4,959.36 | +18.09 | 4.9% |
| US.KRE | 71 | 69.696 | 69.83 | 4,957.93 | +9.51 | 4.9% |
| US.MRK | 35 | 141.775 | 140.29 | 4,910.15 | −51.98 | 4.9% |
| US.XLK | 26 | 153.394 | 155.79 | 4,050.54 | +62.30 | 4.0% |
| US.AAL | 240 | 12.545 | 12.57 | 3,016.80 | +6.00 | 3.0% |
| **Total** | | **64,526.81** | | **64,886.31** | **+$359.50** | **64.5%** |

The same read carries the four closed lots at qty 0 with their realized figures — KO **+$574.77**, XME **−$256.06**, GDX **−$344.46**, SPY **−$124.00** — which is where day 7's realized number comes from. ‡ KO's broker cost basis of $86.86 sits below the 24 Nov range low of $95.65, so that +$574.77 — and therefore the book's positive realized total — rests on an unexplained print. Without it cumulative realized P&L is **−$278.20**. See slide 12.

**All 55 fills**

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

**Cancelled orders:** 3 — AAPL 1 share (17 Nov, deliberate non-marketable smoke test), TLT 62 and XLF 90 (19 Nov, both zero-fill, cancelled when the paired basket changed).

**Fees:** equity USD 0.99 + USD 0.000166/share on sells; options max(USD 1.99, USD 0.65 × contracts) + USD 0.31779 × contracts each way. Recorded per fill in each decision line's `reason`.

## Appendix B — What the judges can verify, and what they cannot

**Can verify:**

- Every one of the 55 fills above exists in the broker's order history for account 5830038 (`sim_trade_history_order_list`, 58 records across paged reads with `next_key`), with its order id quoted in the decision line's `reason`.
- The live prompt is byte-identical to `data/prompt/v31-system.txt` (verified at the r42 read-back), and every superseded version is archived in the same directory.
- The schedule is unchanged across all 42 revisions: cron, timezone, `stop_at`, identity, execution and the v15 wrapper were re-read after every write.
- The dashboard is read-only; nothing in it can place, amend or cancel an order. The local MCP login requests `quote:read` only, so it cannot trade at all.
- No credential is committed: `.env`, `data/.moomoo-mcp-tokens.json` and `data/telegram-state.json` are git-ignored.
- The 602 decision lines reproduce with the one-liner in `submission/README.md`.

**Cannot verify, and stated as such:**

- **The log and the broker do not reconcile 1:1.** 56 `executed` lines against 55 fills: 17, 18, 19, 20 and 25 Nov match exactly, 23 Nov over-logs by 3 and 24 Nov under-logs by 2, and the QQQ 630P entry is logged `rejected qty 0` while the broker shows it filled. The fills table above is broker-sourced and authoritative.
- **Two fill prices are unexplainable from the tape:** KO 51 @ $86.86 on a 95.65–98.30 day (24 Nov), and QQQ 7 @ $638.47 against that day's low (23 Nov). Broker NAV is used unmodified. If the KO buy really printed near its 97.60 limit rather than $86.86, the cash ledger and the 25 Nov booked **+$574.77** both overstate by about $548 — **0.54% of NAV**, and the whole of the book's positive realized P&L.
- **Five scheduled fires lost the entire moomoo tool set**: 20:45Z 23 Nov (the close fire, $58.8k exposed into the weekend), 16:45Z / 17:45Z / 18:15Z 24 Nov, and 15:15Z 25 Nov, which logged its reads as refused **after** the r42 bare retry. All failed closed and placed nothing, but the book sat unmonitored for a 30-minute interval with only a "no orders" notification. Day 7 also had a partial case: the fire that bought IEF and TLT at 16:23–16:26Z then could not read the account to verify its own fills.
- **Eval coverage is partial.** p1, p3, p5 and p7 are captured (p1 also on `efficient`); p2, p4 and p6 have never been run against a live session, and p8–p10 (delegation) were rendered moot by r39.
- **r40's sizing fix bound — on one session, and that session was the last one allowed to buy.** It landed at 2026-11-25T02:04Z: two tickets reached the ceiling at `floor($10,000 / limit)` ($9,970.56 IEF, $9,924.00 TLT) and every sub-ceiling buy stated the operand that cut it (XLP `mv_room 5157.75`, XLK `mv_room 4,145.22 (binding)`, DIA at its SHRINK $5,000 cap), against day 6 where eight buys averaged $4,395 and none named a cap. What remains unproven is the ceiling itself on a day with headroom — the deployment cap bound at $113.69 by the close, so the corrected sizing never had room to show more than it did.

## Appendix C — Open items before submission

- [ ] After the 27 Nov half-session, run `npm run sync`, then join every broker order to a decision line and append the missing `executed` lines (23 Nov +3, 24 Nov −2). A final `sync --sessions=20` is needed after any outage day, because the default scan covers only the newest ten sessions.
- [ ] Refresh slides 1, 2, 3, 6, 7, 8, 9, 11, 12, 13, 14 and Appendix A with the 27 Nov close: final NAV, final SPY, final fill and decision-line counts, final drawdown, and the settlement of the four close-based invalidations.
- [ ] Confirm the book is flat in options by the 27 Nov 13:00 ET close (no runs after the window; the platform auto-exercises ITM contracts).
- [x] 25 Nov did hit outages: the 15:15Z fire lost the tool set after the bare retry, and the 16:2xZ fire could not verify two fills it had already placed. Both intervals are stated on slide 12 and in Appendix B.
- [x] r40 changed ticket size: day-7 average buy $6,771 vs $4,395 on day 6, the first two ceiling tickets of the competition, and every sub-ceiling buy printed the operand that cut it. The residual is not a reporting defect but an untestable one — 25 Nov was the last session permitted to buy, so the ceiling's behaviour on a day with headroom is unmeasured.
- [ ] Generate the deck (PPTX + self-contained HTML) from this file and proof every number against Appendix A.
- [ ] Record a 60–90 s dashboard screencast: KPI strip, equity/drawdown chart, positions, decision log, a cloud session.
- [ ] Decide delivery: public GitHub repo, or a zip of the repo plus the deck. If GitHub, sweep history for secrets first.
- [ ] Tag the final commit and record the submission link in `AGENTS.md`.
