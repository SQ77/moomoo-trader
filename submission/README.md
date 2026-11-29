# Submission package — 2026 Moomoo x Qoder AI Trading Agent Challenge

Status: **final figures**. The trading window closed with the 2026-11-27 half session (13:00 ET); 26 Nov was closed. All **8** traded sessions (17, 18, 19, 20, 23, 24, 25, 27 Nov) are in the record, and the account state below is a live `sim_trade_*` read taken **2026-11-29**, two days after the close, so it is settlement and cannot move.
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
| [`deck-draft.md`](deck-draft.md) | 14-slide deck draft with speaker notes and a fact-base appendix. This is the master narrative and the source of record; every PPTX figure traces to it. Current through the **27 Nov close** (Appendix A reads, 657-line decision log, r43). |
| [`moomoo-paper-trader.pptx`](moomoo-paper-trader.pptx) | The rendered deck: **12 slides**, 16:9 (1280×720 canvas), generated from `deck-draft.md`, **no speaker notes** (judges read the slides only, so they were removed), trimmed to scannable fragments with body type at 12–17pt, layout-audited clean. Slide map below; the master's 11+12 merge into one honest-ledger slide and 13+14 into one usage/close slide. **Re-rendered 29 Nov** with the day-8 figures and the r44 notifier correction (deck slide 11's failed list ends on the ephemeral-state row and its fifth still-open card is `STILL OPEN — BLIND ALERT`; deck slide 12's observability card names the Render deployment). |
| `README.md` | This index: rubric map, package contents, deck slide map, pre-submission checklist. |

**Deck slide map** (PPTX index → master section):

| # | Slide | Master |
| --- | --- | --- |
| 1 | Cover: NAV $100,931.92, +0.93% vs SPY −1.36% | 1 |
| 2 | Eight sessions, +2.30 pp ahead of the benchmark (KPI strip + daily bars) | 2 |
| 3 | Defensive for four sessions, deployed for four | 3 |
| 4 | An edge with an expiry date, or no trade (three screens) | 4 |
| 5 | Seven stages, one audited path, no order before the gate | 5 |
| 6 | Hard limits and the kill switches that override everything | 6 |
| 7 | The funnel: 657 lines, 203 refusals, 58 fills | 7 |
| 8 | The sleeve: two round trips, +$1,289 net | 8 |
| 9 | Case study: the sizing defect (r12 → r40, measured 25 Nov) | 9 |
| 10 | Case study: the shadow red team, built / measured / unwired | 10 |
| 11 | The honest ledger: what held, what broke, what is open | 11 + 12 |
| 12 | Qoder usage, the package, and how the last session ended | 13 + 14 |

Numbering note: the render keeps master slides 1–10 one-to-one and condenses 11–14 into two slides for legibility at 1280×720; the master's appendices stay out of the deck and in this file. Each slide's section eyebrow carries its own PPTX index (02–12, the cover unnumbered), so the on-slide labels, the slide numbers and this map agree. Nothing was re-derived for the render — the daily closes, funnel counts and sleeve figures come from Appendix A/B of `deck-draft.md`, which cite the broker reads.

The **runnable package** is the repository itself:

| Path | What it is |
| --- | --- |
| `AGENTS.md` | Agent record: the live system prompt verbatim, template/agent/schedule/model/vault IDs, 8 pinned skills, the **r1–r44** change log, the day-5 and final-session reviews, and seven evaluation prompts. |
| `data/decisions.jsonl` | The decision log: **657 lines across 108 cloud sessions** (73 proposed, 65 approved, 60 executed, 3 cancelled, 203 rejected, 253 skipped), each carrying a gate result and a reason. |
| `data/prompt/v31-system.txt` | The exact **27,023**-character system prompt in production at r42 (agent v39). SHA-256 `f12b5f569d7ea6c08adbe3cbd0158ffd1a7483d201bca0d1b5186b9ca7f38da8`. It governed the final session unchanged — r43 is a documentation-only revision. |
| `data/prompt/` (26 files) | The live v31 plus every superseded prompt v12–v30, the schedule wrapper v13–v15, and the shadow-auditor payloads. |
| `evals/` | Evaluation protocol and **11 captured run folders** (p1 baselines on v3, v5, v9, v12, v14, v15, v19, and on `efficient` at agent v31 and **v39 / prompt v31**; p3, p5, p7). |
| `docs/` | Runbook, prompt design notes v5–v10, and the multi-agent architecture record including the day-5 shadow-audit measurement. |
| `server/`, `public/`, `scripts/` | Read-only dashboard, cloud sync, Telegram notifier, prompt-edit / eval / replay scripts. No npm dependencies; Node ≥ 20. |
| `dist/` | 11 packaged moomoo skills (zips) uploaded to Cloud Agents; **8 are pinned**, 3 deliberately not bound (live trading, crypto, grid). |
| `.env.example` | Required keys. `.env` and OAuth tokens are git-ignored and never committed. |

**What "runnable" means here.** The dashboard, sync and notifier run locally with Node ≥ 20 and no npm dependencies. The trading agent itself is a Qoder Cloud Agent; this repo carries its exact system prompt, schedule, model, vault binding and skill pins, so the configuration can be recreated with a Qoder account and the moomoo MCP OAuth. No live-capital credential or trading permission is in the package. The schedule was retired by the platform at `2026-11-27T20:46:13Z`, one minute after the final fire, so the cloud side is now read-only history.

## Delivery format

| Option | Tradeoff |
| --- | --- |
| **PPTX** | Native deck, easiest for judges; numbers are frozen at export, so build the final one from the day-8 master. |
| **Self-contained HTML** | A readable link that can be hosted without build tooling; harder to edit as slides. |
| **Both** | Safest: the PPTX is the submission, the HTML is the fallback link. |

Recommendation: keep `deck-draft.md` as the source of record, re-render the PPTX and generate the HTML from it now that the window is closed, and record the dashboard demo before the deadline.

## Judge's guide (rubric → slides)

| Rubric weight | Where to look |
| --- | --- |
| Risk-adjusted return (25%) | Slides 2, 3, 8, 11; Appendix A daily closes and all 58 fills; `data/decisions.jsonl` |
| Qoder & Cloud Agent usage (30%) | Slides 5, 10, 11; `AGENTS.md`; `evals/`; `server/` + `scripts/`; the Telegram channel (hosted on Render, cron-woken — see Known gaps) |
| Strategy & risk design (30%) | Slides 4, 5, 6, 7, 9, 11; `data/prompt/v31-system.txt`; the r1–r44 change log |
| Reusability & documentation (15%) | Slides 11, 12; `README.md`, `docs/runbook.md`, `docs/multi-agent-architecture.md` |

## Reproduce the headline numbers

The deck's figures come from three artifacts, not from a separate spreadsheet:

| Figure | Source | Command |
| --- | --- | --- |
| NAV, cash, MV, positions | live `sim_trade_*` read on 2026-11-29 (8 positions, cash $60,468.451) | `npm start` → dashboard, or `cat data/moomoo-snapshot.json` |
| Broker fills and cancels | order history for account 5830038 | moomoo MCP `sim_trade_history_order_list` (`acc_id`, `market: 100`, `page_size: 50`) — **61 records across two paged reads** (`has_more: true`, `next_key: "3386348"`); 58 `status: 4` filled, 3 `status: 5` cancelled, zero rejected |
| Decision counts | `data/decisions.jsonl` | the one-liner below |
| SPY benchmark | `quote_cur_kline` daily, `US.SPY` | 738.39 (17 Nov open) → **728.32** (27 Nov close) = **−1.364%** |

```bash
node -e "const r=require('fs').readFileSync('data/decisions.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);const c={};for(const x of r)c[x.status]=(c[x.status]||0)+1;console.log(r.length,c,new Set(r.map(x=>x.run_id)).size)"
```

Verified output:

```
657 {
  rejected: 203,
  proposed: 73,
  approved: 65,
  executed: 60,
  cancelled: 3,
  skipped: 253
} 108
```

Final account state, from the 29 Nov broker read (`data/moomoo-snapshot.json`):

```
NAV 100,931.921 · cash 60,468.451 · MV 40,463.47 · 8 equity tickers · 0 options open
envelope: cash 25,468.45 above the 35,000 floor · MV 24,536.53 under the 65,000 cap
identity: NAV − 100,000 = 931.921 = unrealized 772.487 (8 lots) + realized 159.434 (26 closed lots)
```

Per-day split of the log (lines / executed / rejected / skipped), the basis for the funnel and reconciliation statements on slides 7 and 11:

```
17 Nov   53 /  6 /  5 / 32      24 Nov   88 / 13 / 25 / 21
18 Nov   41 /  1 / 16 / 20      25 Nov  107 / 10 / 45 / 33   (8 of these are 26 Nov's)
19 Nov  107 /  9 / 25 / 38      27 Nov   45 /  4 /  6 / 29
20 Nov  118 /  6 / 35 / 60      29 Nov    2 /  0 /  0 /  2   (27 Nov fires synced later)
23 Nov   96 / 11 / 46 / 18
```

Two dating caveats the judge should know before using `ts`: the 26 Nov holiday contributed **10** skip lines and none is dated 26 Nov (eight carry the 25 Nov close fire's last quote stamp, two carry the sync's wall clock), and the two 27 Nov outage fires that reported no usable stamp were synced on 29 Nov, so they are dated 29 Nov in the log. Day boundaries must come from `run_id`, not `ts`. The 25 Nov row therefore reads 107 where the day's own fires wrote 99; 27 Nov's 45 lines come from **12 of its 14 fires** (two wrote `symbol: null, side: null` and `extractDecisions` drops those).

Rejection themes (slide 7's table) are **non-exclusive mentions**: each rejected line is tested against every pattern and can be counted in several rows, so 203 lines produce 384 hits. Run this to reproduce the table exactly (columns: all-time / 19 Nov / 25 Nov / 27 Nov):

```bash
node -e "const L=require('fs').readFileSync('data/decisions.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);
const T=[['gate / cap',/gate|cash_room|mv_room|ceiling|per-name|per order|blocking|\bcap\b|USD ?\d/i],['edge + invalidation',/edge|catalyst|invalidat|durab/i],['driver bucket',/driver|bucket|duplicat/i],['geometry / ADR',/geometry|ADR|reward|\bstop\b|target/i],['quote width',/width|spread|bid\/ask/i],['52-week crowding',/52|crowd/i],['binary event',/binary|earnings|pre-event|event/i],['theta',/theta|decay/i],['calendar',/calendar|pre-market|market state|exit-only|N=1|cutoff/i]];
for(const d of [null,'2026-11-19','2026-11-25','2026-11-27']){const R=L.filter(o=>o.status==='rejected'&&(!d||o.ts.slice(0,10)===d));console.log(d||'ALL (203)',T.map(([n,r])=>n+'='+R.filter(o=>r.test((o.reason||'')+' '+(o.risk||''))).length).join(' '))}"
```

```
ALL (203)   gate=94 edge=79 driver=69 geometry=64 width=25 crowding=18 binary=16 theta=10 calendar=9
19 Nov (25) gate=17 edge=4  driver=2  geometry=5  width=9  crowding=1  binary=1  theta=3  calendar=0
25 Nov (45) gate=19 edge=14 driver=21 geometry=17 width=6  crowding=1  binary=1  theta=2  calendar=1
27 Nov  (6) gate=3  edge=1  driver=0  geometry=6  width=0  crowding=0  binary=0  theta=0  calendar=5
```

## Before submitting — checklist

- [x] After the 2026-11-27 half-session, run `npm run sync -- --sessions=20` (the default scans only the newest 10 sessions — that is why ten 26 Nov skip lines and three outage fires were missing until r43) and **reconcile every broker order against the decision log**. Done: 42 day-8 lines plus 7 more of the 26 Nov holiday lines added (ten of those fires’ lines are in the log in total, none dated 26 Nov), and three reconciliation lines appended by hand with broker-sourced quantities and fill stamps (TLT 120 @ 81.86 and IEF 108 @ 91.942, both 14:50:03Z, plus the corrected IEF `skipped` line), taking the log to **657 / 108**. Precedent: on 2026-11-20 the QQQ target exit was logged `skipped` and filled five minutes later, and one reconciled `executed` line was appended by hand.
- [x] Re-render the master's day-8 refresh **into the PPTX** (done 29 Nov; deck slides 11–12 then carried the r44 notifier correction, so neither the "each finished run pushed to Telegram" claim nor the "never redeployed" replacement survives — verified in the saved XML, not from a tool receipt).
- [ ] Proof every rendered figure against `deck-draft.md` Appendix A — the deck now has three open figures for a judge to check: the deck title's 44 revisions and 65 commits, the 657-line / 58-fill totals, and the "+2.30 pp" excess. The commit count is `git rev-list --count HEAD` at the moment the deck was rendered (29 Nov); committing this revision makes it 66, so re-check it at packaging or state it as "65 as of r44".
- [x] Confirm the book is flat in options by the 27 Nov 13:00 ET close. **It is** — 0 contracts at the 29 Nov read, the sleeve was flat all day, and every exit was booked by 15:21Z, so nothing could auto-exercise into settlement.
- [x] Record whether **r40** changed ticket size — it landed 2026-11-25T02:04Z and the 25 Nov fires are the first live test. **Measured:** the day's average buy rose from $4,395 (day 6) to **$6,771**. IEF 108 @ 92.32 = **$9,970.56** and TLT 120 @ 82.70 = **$9,924.00** are the competition's first tickets whose size is exactly `floor($10,000 / limit)`, and each of the three sub-ceiling buys printed the operand that cut it — XLP `mv_room 5157.75`, XLK `mv_room 4,145.22 (binding) → budget 3,996.20 = 26 sh`, DIA at its SHRINK $5,000 cap. On day 6, by contrast, eight buys averaged $4,395 and **none** named a cap. **The rule bound** — and 27 Nov, the only session that could have tested it further, was exit-only by the stage-2 cutoff, so one governed session is all the evidence there will be.
- [x] Note whether any 25–27 Nov fire hit the moomoo MCP tool outage. **Yes: the 15:45Z fire on 25 Nov, and three on 27 Nov (19:15Z / 19:45Z / the 20:45Z close fire)** — all after the 13:00 ET close, so monitoring was lost, not money. Re-counting all **118 schedule-sourced fires** for the final deck puts the total at **11 blind fires**, five of them inside a live session, and corrects our own record: the 25 Nov 15:15Z fire that r42 blamed actually made 30 registered calls and recovered its five refusals on r42's bare-name retry — the first behavioural evidence that the fix works.
- [ ] Generate the **self-contained HTML** version of the deck. The PPTX still carries day-7 numbers; re-render it from the day-8 master and proof against Appendix A.
- [ ] Record a 60–90 s dashboard screencast: KPI strip, equity/drawdown chart, positions, decision log, a cloud session.
- [ ] Decide delivery: public GitHub repo, or a zip of the repo plus the deck. If GitHub, sweep history for secrets before publishing.
- [ ] Verify the package contains no `.env`, PAT, OAuth token or `data/.moomoo-mcp-tokens.json` — `git check-ignore -v` confirms all four, and `git ls-files` shows none tracked.
- [ ] Tag the final commit and record the submission link in `AGENTS.md`.

## Known gaps to state honestly in the deck

- **The decision log and the broker history do not reconcile 1:1** (60 `executed` lines vs 58 fills), and the gap is now fully decomposed: 17, 18, 19, 20 and 25 Nov match exactly; 23 Nov over-logs by 3; 24 Nov under-logs by 2; 27 Nov over-logs by 1 because one XLV order (3401949) was written as two partial lines — 20 @ 183.2765 mid-life and 7 @ 183.325 for the remainder — although the quantities sum to the 27 filled and no dollar was overstated. The fills table in Appendix A is broker-sourced and authoritative. Slide 11, open item.
- **Two fill prices cannot be explained from the tape.** KO 51 @ $86.86 on a session that ranged $95.65–$98.30 (24 Nov) — if that print is a feed error rather than a real fill, the cash ledger and the 25 Nov booked **+$574.77** realized on that sale both overstate by about $548, i.e. **0.54% of NAV**. QQQ 7 @ $638.47 printed below that day's low (23 Nov). Broker NAV is used unmodified. Slide 11, Appendix B.
- **The whole positive realized record rests on that one unexplained print.** Cumulative realized is **+$159.43** across 26 closed lots; KO alone is **+$574.77** (361% of it), and 27 Nov sold three names for **−$136.13**. Without KO, realized is **−$415.34** and the final return is about **+0.38%** instead of +0.93%.
- **Scheduled fires can lose the entire moomoo tool set: 11 of 118.** 20:45Z 23 Nov (the close fire, ~$58.8k exposed into the weekend), 16:45Z / 17:45Z / 18:15Z 24 Nov, 15:45Z 25 Nov, three on the closed 26 Nov, three on 27 Nov after the early close. Every one failed closed — stage-1 stop, one `skipped` line, nothing placed — which is correct behaviour and still leaves the book unmonitored for 30 minutes. The 25 Nov case is the most informative: it fired **after** r42's bare-retry rule was live, so the remedy did not help; this is a runtime tool-registration failure, not a naming defect.
- **r40's sizing fix bound, on one session of evidence.** Days 5 and 6 proved that a prompt change recorded, applied and byte-verified can still not bind; day 7 proved it can — two tickets at `floor($10,000 / limit)` and three sub-ceiling buys naming their binding operand. What is **not** proven is the ceiling on a day with headroom: by 13:23 ET on 25 Nov the deployment cap left $89.48 of room, and 25 Nov was the last session permitted to open a position.
- **The deployment cap is a market-value limit that only binds at a buy.** The 25 Nov book closed **$113.69** under $65,000; with no trade possible across the 26 Nov holiday, marks carried MV to **$65,021.99** at the 27 Nov open, and the only lever the rulebook offers is to sell. The desk did exactly that — TLT and IEF out at 09:50:03 ET for **−$141.62** gross — and finished 60% in cash on a day SPY rose 1.62%. Defensible against a non-resettable account, and the cost of the design is now measured rather than asserted.
- **Two known sync defects, recorded and not fixed.** `extractDecisions` drops objects with neither `symbol` nor `side`, so log completeness depends on a cosmetic choice the model makes in a skip line; and `ts` is derived from the newest quote `data_time`, so re-logged closed-day lines carry another day's date. Both are in `AGENTS.md` r43.
- **What the Telegram push delivered cannot be evidenced from the repo.** The notifier ran on Render in `--serve` mode with an external cron ping keeping the free-tier container awake through market hours, which is the design `b96d546` and `7e79fd9` were written for — but nothing in this package proves what reached the channel. `data/telegram-state.json` is git-ignored, per-installation, and `writeState` keeps only the last **50** notified ids, so the copy in this checkout (newest **2026-11-23T20:45Z**, last written on this laptop at 2026-11-24T01:41Z) records local runs, not deliveries; an earlier draft of the deck read it as a send-log and claimed "50 fires pushed / 68 not, never redeployed", and that claim is withdrawn at r44 rather than replaced. The Bot API cannot list messages a bot has sent, so **a screenshot of the channel is the only coverage evidence** — if one goes on the usage slide, caption it by what the image shows, not by a count. The gap that survives the correction is signal, not uptime: Render's filesystem is ephemeral, so a restart's cold start seeds the finished sessions as already-notified instead of replaying them, and `compose()` posts `no orders` for any run with no executed line — which is how the 23 Nov 20:45Z outage (every moomoo tool refused, ~$58.8k exposed into a weekend) reached the operator looking like a quiet half hour. Persistent state and a distinct outage line are the fixes; neither was attempted after the window closed on 27 Nov, since nothing remained to test against.
- **The shadow red team was built, wired, measured and unwired.** Over one full trading day it returned 7 complete audits and 5 incomplete across 12 delegated fires, changed **zero** executed orders, and cost ≈61 minutes of run budget. `docs/multi-agent-architecture.md` §6–§9; slide 10. Its template is retained and still embeds the retired pre-r37 rulebook (`policy_sha256 4f6e66be…`), so re-pinning is owed before any on-demand use.
- **Model downgraded for budget, not for behaviour.** Both templates moved to `efficient` on 2026-11-22 because credits ran low; it bills free but is lighter than the model r19 selected specifically for arithmetic and compliance errors. That trade-off is disclosed on slide 11.
- **Equity geometry** still uses the 10-day ADR band; only contract legs moved to the premium ladder (r30). A knife-edge ADR test on an equity candidate can still demote a sound idea (observed misses of 0.3% and 0.8%), and 27 Nov's six rejections were four geometry and two calendar.
- **Evaluation prompts p2, p4 and p6** are not captured against any final prompt (p2/p4 need a live session and explicit consent; p6 needs an N=2 fixture, which 25 Nov provided but was not run). p8–p10 (delegation) are moot while no child is wired. p1 **was** re-run on 25 Nov against agent v39 / prompt v31 and is captured in `evals/runs/2026-11-25-prompt-v39-efficient/`; p5 now has a valid closed-market fixture in the 26 Nov holiday, whose eight fires each logged one calendar skip.
- **`docs/prompt-v*.md` design notes stop at v10.** `AGENTS.md` is the authoritative per-revision record from r11 onward. The retired schedule's own `description` field still advertises a "$50k cash floor and $50k deployment cap" and the pre-r37 funnel — display text that has not described the running rules since r38, recorded at r43 and deliberately not repaired.
- **Credits**: the Cloud Agent cost is visible to the organisers; the deck claims no cost advantage. 1,106.47 notional credits over 140 sessions since 17 Nov; the busiest day (19 Nov, 14 fires) consumed ~241 before the model change, and since r35 the runs bill free.
