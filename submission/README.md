# Submission package — 2026 Moomoo x Qoder AI Trading Agent Challenge

Status: **draft**, as of 2026-11-25 (after the 2026-11-24 close, day 6 of 8 sessions). Headline numbers lock after the 2026-11-27 half-session.
Deadline: **2026-11-30 23:59 SGT**, via the [Luma event page](https://luma.com/oezyv35j). Handbook: [moomoo-qoder-challenge](https://moomoo-qoder-challenge-rgkelnyuzbm.qoder.website/).

## What the handbook asks for

The participant handbook and its T&Cs require, in this order of specificity:

1. A **Qoder-generated presentation deck** (or HTML report) **plus a runnable trading-agent package**.
2. Content: **strategy explanation, risk limits, a log of trading decisions, trade fills and results, and a demo of what worked, what failed, and why**.
3. Minimum delivery is a readable link to a report or deck; GitHub and a hosted dashboard are optional; a short dashboard screen recording is a stated bonus.
4. Judging: risk-adjusted return 25%, Qoder & Qoder Cloud Agent usage 30%, strategy & risk design 30%, reusability & documentation 15%. The T&Cs add that absolute return or leaderboard position alone cannot win.

## What is in this folder

| File | Purpose |
| --- | --- |
| [`deck-draft.md`](deck-draft.md) | 14-slide deck draft with speaker notes and a fact-base appendix. This is the master narrative and the source of record; every PPTX figure traces to it. |
| [`moomoo-paper-trader.pptx`](moomoo-paper-trader.pptx) | The rendered deck: **12 slides**, 16:9 (1280×720 canvas), generated from `deck-draft.md` on 2026-11-25 through r41. Slide map below; the master's 11+12 merge into one honest-ledger slide and 13+14 into one usage/close slide. **Speaker notes are embedded** on all 12 slides, condensed from the master sections with cross-references renumbered to this map. |
| `README.md` | This index: rubric map, package contents, deck slide map, pre-submission checklist. |

**Deck slide map** (PPTX index → master section):

| # | Slide | Master |
| --- | --- | --- |
| 1 | Cover: NAV $100,942.41, +3.60 pp vs SPY | 1 |
| 2 | Six sessions, +3.60 pp ahead of the benchmark (KPI strip + daily bars) | 2 |
| 3 | Defensive for four sessions, deployed for two | 3 |
| 4 | An edge with an expiry date, or no trade (three screens) | 4 |
| 5 | Seven stages, one audited path, no order before the gate | 5 |
| 6 | Hard limits and the kill switches that override everything | 6 |
| 7 | The funnel: 486 lines, 147 refusals, 45 fills | 7 |
| 8 | The sleeve: two round trips, +$1,289 net | 8 |
| 9 | Case study: the sizing defect (r12 → r40) | 9 |
| 10 | Case study: the shadow red team, built / measured / unwired | 10 |
| 11 | The honest ledger: what held, what broke, what is open | 11 + 12 |
| 12 | Qoder usage, the package, and the last two sessions | 13 + 14 |

Numbering note: the render keeps master slides 1–10 one-to-one and condenses 11–14 into two slides for legibility at 1280×720; the master's appendix stays out of the deck and in this file. Each slide's section eyebrow carries its own PPTX index (02–12, the cover unnumbered), so the on-slide labels, the slide numbers and this map agree. Nothing was re-derived for the render — the daily closes, funnel counts and sleeve figures come from Appendix A/B of `deck-draft.md`, which cite the broker reads.

The **runnable package** is the repository itself:

| Path | What it is |
| --- | --- |
| `AGENTS.md` | Agent record: the live system prompt verbatim, template/agent/schedule/model/vault IDs, 8 pinned skills, the **r1–r42** change log, the day-5 review, and seven evaluation prompts. |
| `data/decisions.jsonl` | The decision log: **486 lines across 70 cloud sessions** (proposals, approvals, rejections, fills, cancellations, skips), each carrying a gate result and a reason. |
| `data/prompt/v31-system.txt` | The exact **27,023**-character system prompt in production at r42 (agent v39). SHA-256 `f12b5f569d7ea6c08adbe3cbd0158ffd1a7483d201bca0d1b5186b9ca7f38da8`. |
| `data/prompt/` (26 files) | The live v31 plus every superseded prompt v12–v30, the schedule wrapper v13–v15, and the shadow-auditor payloads. |
| `evals/` | Evaluation protocol and **11 captured run folders** (p1 baselines on v3, v5, v9, v12, v14, v15, v19, and on `efficient` at agent v31 and v39; p3, p5, p7). |
| `docs/` | Runbook, prompt design notes v5–v10, and the multi-agent architecture record including the day-5 shadow-audit measurement. |
| `server/`, `public/`, `scripts/` | Read-only dashboard, cloud sync, Telegram notifier, prompt-edit / eval / replay scripts. No npm dependencies; Node ≥ 20. |
| `dist/` | 11 packaged moomoo skills (zips) uploaded to Cloud Agents; **8 are pinned**, 3 deliberately not bound (live trading, crypto, grid). |
| `.env.example` | Required keys. `.env` and OAuth tokens are git-ignored and never committed. |

**What "runnable" means here.** The dashboard, sync and notifier run locally with Node ≥ 20 and no npm dependencies. The trading agent itself is a Qoder Cloud Agent; this repo carries its exact system prompt, schedule, model, vault binding and skill pins, so the configuration can be recreated with a Qoder account and the moomoo MCP OAuth. No live-capital credential or trading permission is in the package.

## Delivery format

| Option | Tradeoff |
| --- | --- |
| **PPTX** | Native deck, easiest for judges; numbers are frozen at export, so build the final one after the 27 Nov close. |
| **Self-contained HTML** | A readable link that can be hosted without build tooling; harder to edit as slides. |
| **Both** | Safest: the PPTX is the submission, the HTML is the fallback link. |

Recommendation: keep `deck-draft.md` as the source of record, regenerate the PPTX and HTML from it after the 27 Nov close, and record the dashboard demo before then.

## Judge's guide (rubric → slides)

| Rubric weight | Where to look |
| --- | --- |
| Risk-adjusted return (25%) | Slides 2, 3, 8, 11; Appendix A daily closes and all 45 fills; `data/decisions.jsonl` |
| Qoder & Cloud Agent usage (30%) | Slides 5, 10, 13; `AGENTS.md`; `evals/`; `server/` + `scripts/`; the Telegram channel |
| Strategy & risk design (30%) | Slides 4, 5, 6, 7, 9, 12; `data/prompt/v31-system.txt`; the r1–r42 change log |
| Reusability & documentation (15%) | Slides 12, 13, 14; `README.md`, `docs/runbook.md`, `docs/multi-agent-architecture.md` |

## Reproduce the headline numbers

The deck's figures come from three artifacts, not from a separate spreadsheet:

| Figure | Source | Command |
| --- | --- | --- |
| NAV, cash, MV, positions | live `sim_trade_*` read, re-verified 2026-11-25T07:01Z (identical) | `npm start` → dashboard, or `cat data/moomoo-snapshot.json` (last saved fallback) |
| Broker fills and cancels | order history for account 5830038 | moomoo MCP `sim_trade_history_order_list` (48 records, `has_more: false`) |
| Decision counts | `data/decisions.jsonl` | the one-liner below |
| SPY benchmark | `quote_cur_kline` daily, `US.SPY` | 738.39 (17 Nov open) → 718.78 (24 Nov close) = −2.656% |

```bash
node -e "const r=require('fs').readFileSync('data/decisions.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);const c={};for(const x of r)c[x.status]=(c[x.status]||0)+1;console.log(r.length,c,new Set(r.map(x=>x.run_id)).size)"
```

Verified output at the time of writing:

```
486 { rejected: 147, proposed: 63, approved: 46, executed: 42, cancelled: 3, skipped: 185 } 70
```

Current live state, same source:

```
NAV 100,942.407 · cash 46,105.587 · MV 54,836.82 · 11 equity tickers · 0 options open
envelope: cash +11,105.59 over the 35,000 floor · MV 10,163.18 under the 65,000 cap
```

## Before submitting — checklist

- [ ] After the 2026-11-27 half-session, run `npm run sync`, then **reconcile every broker order against the decision log**. The gap is measured, not hypothetical: 42 `executed` lines against 45 broker fills, with day 5 over-logging by 3 and day 6 under-logging by 6. Precedent for the fix: on 2026-11-20 the QQQ target exit was logged `skipped` at 20:46Z and filled at 20:51Z, and one reconciled `executed` line was appended by hand.
- [ ] After the 27 Nov close, refresh the master's slides 2, 3, 7, 8, 11, 12, 14 and Appendix A (render slides 2, 3, 7, 11, 12 — see the slide map) with the final NAV, final SPY, final fill count and final drawdown, then re-render the PPTX.
- [ ] Confirm the book is flat in options by the 27 Nov 13:00 ET close (no runs after the window; the platform auto-exercises ITM contracts into the underlying).
- [ ] Record whether **r40** changed ticket size — it landed 2026-11-25T02:04Z and the 25 Nov fires are the first live test. Days 5 and 6 both averaged ~$4,950 against a $10,000 ceiling.
- [ ] Note whether any 25–27 Nov fire hit the moomoo MCP tool outage (it took the 20:45Z fire on 20 Nov and the 20:15Z fire on 24 Nov) and state which interval was unmonitored.
- [ ] Generate the **self-contained HTML** version of the deck. The PPTX is done: 12 slides, rendered from `deck-draft.md` through r41 on 2026-11-25, layout-audited clean, with the 12 speaker notes embedded. Proof any re-render against Appendix A.
- [ ] Record a 60–90 s dashboard screencast: KPI strip, equity/drawdown chart, positions, decision log, a cloud session.
- [ ] Decide delivery: public GitHub repo, or a zip of the repo plus the deck. If GitHub, sweep history for secrets before publishing.
- [ ] Verify the package contains no `.env`, PAT, OAuth token or `data/.moomoo-mcp-tokens.json` — `git check-ignore -v` confirms all four, and `git ls-files` shows none tracked.
- [ ] Tag the final commit and record the submission link in `AGENTS.md`.

## Known gaps to state honestly in the deck

- **The decision log and the broker history do not reconcile 1:1** (42 executed lines vs 45 fills). The fills table in Appendix A is broker-sourced and is the authoritative record. Slide 12, open item.
- **Two fill prices cannot be explained from the tape.** KO 51 @ $86.86 on a session that ranged $95.65–$98.30 (24 Nov) books +$548.76 of unrealized gain, and QQQ 7 @ $638.47 printed below that day's low (23 Nov). Broker NAV is used unmodified; if the KO print is a feed error, NAV is overstated by up to $549 (0.54%). Slide 12, Appendix B.
- **Scheduled fires can lose the entire moomoo tool set.** Two occurred. Both failed closed and placed nothing, but the book went unmonitored for a full 30-minute interval with only a "no orders" notification — there is no retry or fresh-session hand-off.
- **r40's sizing fix is unexercised.** Days 5 and 6 proved that a prompt change recorded, applied and byte-verified can still not bind. The fix landed the night before the last buying day.
- **The shadow red team was built, wired, measured and unwired.** Over one full trading day it returned 7 complete audits and 5 incomplete across 12 delegated fires, changed **zero** executed orders, and cost ≈61 minutes of run budget. `docs/multi-agent-architecture.md` §6–§9; slide 10. Its template is retained and still embeds the retired r31 rulebook, so re-pinning `policy_sha256` is owed before any on-demand use.
- **Model downgraded for budget, not for behaviour.** Both templates moved to `efficient` on 2026-11-22 because credits ran low; it bills free but is lighter than the model r19 selected specifically for arithmetic and compliance errors. That trade-off is disclosed on slide 13.
- **Equity geometry** still uses the 10-day ADR band; only contract legs moved to the premium ladder (r30). A knife-edge ADR test on an equity candidate can still demote a sound idea (observed misses of 0.3% and 0.8%).
- **Evaluation prompts p2, p4 and p6** are not captured against any final prompt (p2/p4 need a live session and explicit consent; p6 needs a live N=2 fixture, which 25 Nov now provides). p8–p10 (delegation) are moot while no child is wired.
- **`docs/prompt-v*.md` design notes stop at v10.** `AGENTS.md` is the authoritative per-revision record from r11 onward.
- **Credits**: the Cloud Agent cost is visible to the organisers; the deck claims no cost advantage. The busiest day (19 Nov, 14 fires) consumed ~241 credits before the model change; since r35 the runs bill free.
