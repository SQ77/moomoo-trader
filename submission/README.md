# Submission package — 2026 Moomoo x Qoder AI Trading Agent Challenge

Status: **draft**, as of 2026-11-26 (after the 2026-11-25 close, day 7 of 7 traded sessions; the market was closed 26 Nov and 27 Nov is the final half-session). Headline numbers lock after the 2026-11-27 close.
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
| [`deck-draft.md`](deck-draft.md) | 14-slide deck draft with speaker notes and a fact-base appendix. This is the master narrative and the source of record; every PPTX figure traces to it. Current through the 25 Nov close (Appendix A reads, 602-line decision log, r42). |
| [`moomoo-paper-trader.pptx`](moomoo-paper-trader.pptx) | The rendered deck: **12 slides**, 16:9 (1280×720 canvas), generated from `deck-draft.md`, **no speaker notes** (judges read the slides only, so they were removed), trimmed to scannable fragments with body type at 13–17pt, layout-audited clean. Slide map below; the master's 11+12 merge into one honest-ledger slide and 13+14 into one usage/close slide. **Needs one re-render after the 27 Nov close.** |
| `README.md` | This index: rubric map, package contents, deck slide map, pre-submission checklist. |

**Deck slide map** (PPTX index → master section):

| # | Slide | Master |
| --- | --- | --- |
| 1 | Cover: NAV $100,656.06, +3.59 pp vs SPY | 1 |
| 2 | Seven sessions, +3.59 pp ahead of the benchmark (KPI strip + daily bars) | 2 |
| 3 | Defensive for four sessions, deployed for three | 3 |
| 4 | An edge with an expiry date, or no trade (three screens) | 4 |
| 5 | Seven stages, one audited path, no order before the gate | 5 |
| 6 | Hard limits and the kill switches that override everything | 6 |
| 7 | The funnel: 602 lines, 197 refusals, 55 fills | 7 |
| 8 | The sleeve: two round trips, +$1,289 net | 8 |
| 9 | Case study: the sizing defect (r12 → r40, measured 25 Nov) | 9 |
| 10 | Case study: the shadow red team, built / measured / unwired | 10 |
| 11 | The honest ledger: what held, what broke, what is open | 11 + 12 |
| 12 | Qoder usage, the package, and the last session | 13 + 14 |

Numbering note: the render keeps master slides 1–10 one-to-one and condenses 11–14 into two slides for legibility at 1280×720; the master's appendix stays out of the deck and in this file. Each slide's section eyebrow carries its own PPTX index (02–12, the cover unnumbered), so the on-slide labels, the slide numbers and this map agree. Nothing was re-derived for the render — the daily closes, funnel counts and sleeve figures come from Appendix A/B of `deck-draft.md`, which cite the broker reads.

The **runnable package** is the repository itself:

| Path | What it is |
| --- | --- |
| `AGENTS.md` | Agent record: the live system prompt verbatim, template/agent/schedule/model/vault IDs, 8 pinned skills, the **r1–r42** change log, the day-5 review, and seven evaluation prompts. |
| `data/decisions.jsonl` | The decision log: **602 lines across 86 cloud sessions** (70 proposed, 62 approved, 56 executed, 3 cancelled, 197 rejected, 214 skipped), each carrying a gate result and a reason. |
| `data/prompt/v31-system.txt` | The exact **27,023**-character system prompt in production at r42 (agent v39). SHA-256 `f12b5f569d7ea6c08adbe3cbd0158ffd1a7483d201bca0d1b5186b9ca7f38da8`. |
| `data/prompt/` (26 files) | The live v31 plus every superseded prompt v12–v30, the schedule wrapper v13–v15, and the shadow-auditor payloads. |
| `evals/` | Evaluation protocol and **11 captured run folders** (p1 baselines on v3, v5, v9, v12, v14, v15, v19, and on `efficient` at agent v31 and **v39 / prompt v31**; p3, p5, p7). |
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
| Risk-adjusted return (25%) | Slides 2, 3, 8, 11; Appendix A daily closes and all 55 fills; `data/decisions.jsonl` |
| Qoder & Cloud Agent usage (30%) | Slides 5, 10, 13; `AGENTS.md`; `evals/`; `server/` + `scripts/`; the Telegram channel |
| Strategy & risk design (30%) | Slides 4, 5, 6, 7, 9, 12; `data/prompt/v31-system.txt`; the r1–r42 change log |
| Reusability & documentation (15%) | Slides 12, 13, 14; `README.md`, `docs/runbook.md`, `docs/multi-agent-architecture.md` |

## Reproduce the headline numbers

The deck's figures come from three artifacts, not from a separate spreadsheet:

| Figure | Source | Command |
| --- | --- | --- |
| NAV, cash, MV, positions | live `sim_trade_*` read after the 25 Nov close (11 positions, cash $35,769.753) | `npm start` → dashboard, or `cat data/moomoo-snapshot.json` (last saved fallback) |
| Broker fills and cancels | order history for account 5830038 | moomoo MCP `sim_trade_history_order_list` — **58 records across paged reads** (`has_more: true` at `page_size: 30`, `next_key: "3392908"`); 55 `status: 4` filled, 3 `status: 5` cancelled, zero rejected |
| Decision counts | `data/decisions.jsonl` | the one-liner below |
| SPY benchmark | `quote_cur_kline` daily, `US.SPY` | 738.39 (17 Nov open) → **716.70** (25 Nov close) = −2.937% |

```bash
node -e "const r=require('fs').readFileSync('data/decisions.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);const c={};for(const x of r)c[x.status]=(c[x.status]||0)+1;console.log(r.length,c,new Set(r.map(x=>x.run_id)).size)"
```

Verified output at the time of writing:

```
602 {
  rejected: 197,
  proposed: 70,
  approved: 62,
  executed: 56,
  cancelled: 3,
  skipped: 214
} 86
```

Current live state, same source:

```
NAV 100,656.063 · cash 35,769.753 · MV 64,886.31 · 11 equity tickers · 0 options open
envelope: cash +769.75 over the 35,000 floor · MV 113.69 under the 65,000 cap
```

Per-day split of the log (lines / executed / rejected / skipped), the basis for the funnel and reconciliation statements on slides 7 and 12:

```
17 Nov   53 /  6 /  5 / 32      23 Nov  96 / 11 / 46 / 18
18 Nov   41 /  1 / 16 / 20      24 Nov  88 / 13 / 25 / 21
19 Nov  107 /  9 / 25 / 38      25 Nov  99 / 10 / 45 / 25
20 Nov  118 /  6 / 35 / 60
```

Rejection themes (slide 7's table) are **non-exclusive mentions**: each of the 197 rejected lines is tested against every pattern and can be counted in several rows, so 197 lines produce 369 hits. Run this to reproduce the table exactly (columns: all-time / 19 Nov / 25 Nov):

```bash
node -e "const L=require('fs').readFileSync('data/decisions.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);
const T=[['gate / cap',/gate|cash_room|mv_room|ceiling|per-name|per order|blocking|\bcap\b|USD ?\d/i],['edge + invalidation',/edge|catalyst|invalidat|durab/i],['driver bucket',/driver|bucket|duplicat/i],['geometry / ADR',/geometry|ADR|reward|\bstop\b|target/i],['quote width',/width|spread|bid\/ask/i],['52-week crowding',/52|crowd/i],['binary event',/binary|earnings|pre-event|event/i],['theta',/theta|decay/i],['calendar',/calendar|pre-market|market state|exit-only|N=1|cutoff/i]];
for(const d of [null,'2026-11-19','2026-11-25']){const R=L.filter(o=>o.status==='rejected'&&(!d||o.ts.slice(0,10)===d));console.log(d||'ALL ('+R.length+')',T.map(([n,r])=>n+'='+R.filter(o=>r.test((o.reason||'')+' '+(o.risk||''))).length).join(' '))}"
```

```
ALL (197)  gate=91 edge=78 driver=69 geometry=58 width=25 crowding=18 binary=16 theta=10 calendar=4
19 Nov (25) gate=17 edge=4  driver=2  geometry=5  width=9  crowding=1  binary=1  theta=3  calendar=0
25 Nov (45) gate=19 edge=14 driver=21 geometry=17 width=6  crowding=1  binary=1  theta=2  calendar=1
```

## Before submitting — checklist

- [ ] After the 2026-11-27 half-session, run `npm run sync` (use `npm run sync -- --sessions=20` — the default scans only the newest 10 sessions, which is why three outage-day skips never reached the log), then **reconcile every broker order against the decision log**. The gap is measured, not hypothetical: 56 `executed` lines against 55 broker fills, with days 17/18/19/20/25 matching exactly, 23 Nov over-logging by 3 and 24 Nov under-logging by 2. Precedent for the fix: on 2026-11-20 the QQQ target exit was logged `skipped` at 20:46Z and filled at 20:51Z, and one reconciled `executed` line was appended by hand.
- [ ] After the 27 Nov close, refresh the master's slides 1–3, 6–9, 11–14 and Appendix A (render slides 1, 2, 3, 7, 8, 11, 12 — see the slide map) with the final NAV, final SPY, final fill count and final drawdown, then re-render the PPTX.
- [x] Confirm the book is flat in options by the 27 Nov 13:00 ET close. **It is flat now** — 0 contracts open at the 25 Nov close, and 27 Nov is exit-only, so nothing can auto-exercise into settlement.
- [x] Record whether **r40** changed ticket size — it landed 2026-11-25T02:04Z and the 25 Nov fires are the first live test. **Measured:** the day's average buy rose from $4,395 (day 6) to **$6,771**. IEF 108 @ 92.32 = **$9,970.56** and TLT 120 @ 82.70 = **$9,924.00** are the competition's first tickets whose size is exactly `floor($10,000 / limit)`, and each of the three sub-ceiling buys printed the operand that cut it — XLP `mv_room 5157.75`, XLK `mv_room 4,145.22 (binding) → budget 3,996.20 = 26 sh`, DIA at its SHRINK $5,000 cap. On day 6, by contrast, eight buys averaged $4,395 and **none** named a cap. **The rule bound.**
- [x] Note whether any 25–27 Nov fire hit the moomoo MCP tool outage. **Yes: 15:15Z on 25 Nov** — every moomoo call refused, the run logged its reads as refused "after bare retry" and placed nothing, so the 15:15–16:15Z ET interval was unmonitored; the 16:23:50Z and 16:25:23Z fills could not be verified against a live order record, and their decision lines carry unplaceable `ts` values (01:14:15.585Z, 00:00:00.000Z). Four earlier fires lost the tool set (20:45Z 23 Nov, 16:45Z / 17:45Z / 18:15Z 24 Nov).
- [ ] Generate the **self-contained HTML** version of the deck. The PPTX is re-rendered from the day-7 master; proof any re-render against Appendix A.
- [ ] Record a 60–90 s dashboard screencast: KPI strip, equity/drawdown chart, positions, decision log, a cloud session.
- [ ] Decide delivery: public GitHub repo, or a zip of the repo plus the deck. If GitHub, sweep history for secrets before publishing.
- [ ] Verify the package contains no `.env`, PAT, OAuth token or `data/.moomoo-mcp-tokens.json` — `git check-ignore -v` confirms all four, and `git ls-files` shows none tracked.
- [ ] Tag the final commit and record the submission link in `AGENTS.md`.

## Known gaps to state honestly in the deck

- **The decision log and the broker history do not reconcile 1:1** (56 executed lines vs 55 fills). The fills table in Appendix A is broker-sourced and is the authoritative record. Slide 12, open item.
- **Two fill prices cannot be explained from the tape.** KO 51 @ $86.86 on a session that ranged $95.65–$98.30 (24 Nov) — if that print is a feed error rather than a real fill, the cash ledger and the 25 Nov booked **+$574.77** realized on that sale both overstate by about $548, i.e. **0.54% of NAV**. QQQ 7 @ $638.47 printed below that day's low (23 Nov). Broker NAV is used unmodified. Slide 12, Appendix B.
- **The day-7 return is one name.** Cumulative realized is +$296.57 across 12 closes; KO alone is +$574.77 (**194%** of it), so without that position — the one with the unexplained print — the book's realized record is **−$278.20**.
- **Scheduled fires can lose the entire moomoo tool set.** Five occurred (20:45Z 23 Nov; 16:45Z / 17:45Z / 18:15Z 24 Nov; 15:15Z 25 Nov). The 25 Nov one is the most informative: it fired **after** r42's bare-retry rule was live, so the behaviour we documented is correct (logged, stopped, no orders) and the remedy did not help — this is a runtime tool-registration failure, not a naming defect. The 23 Nov close fire lost a full interval with ~$58.8k deployed into the weekend and renders as "no orders" in Telegram.
- **r40's sizing fix bound, on one session of evidence.** Days 5 and 6 proved that a prompt change recorded, applied and byte-verified can still not bind; day 7 proved it can — two tickets at `floor($10,000 / limit)` and three sub-ceiling buys naming their binding operand. What is **not** proven is the ceiling on a day with headroom: by 13:23 ET the deployment cap left $89.48 of room, so the largest legal ticket was already below $10,000, and 25 Nov was the last session permitted to open a position.
- **The shadow red team was built, wired, measured and unwired.** Over one full trading day it returned 7 complete audits and 5 incomplete across 12 delegated fires, changed **zero** executed orders, and cost ≈61 minutes of run budget. `docs/multi-agent-architecture.md` §6–§9; slide 10. Its template is retained and still embeds the retired pre-r37 rulebook (`policy_sha256 4f6e66be…`), so re-pinning is owed before any on-demand use.
- **Model downgraded for budget, not for behaviour.** Both templates moved to `efficient` on 2026-11-22 because credits ran low; it bills free but is lighter than the model r19 selected specifically for arithmetic and compliance errors. That trade-off is disclosed on slide 13.
- **Equity geometry** still uses the 10-day ADR band; only contract legs moved to the premium ladder (r30). A knife-edge ADR test on an equity candidate can still demote a sound idea (observed misses of 0.3% and 0.8%).
- **Evaluation prompts p2, p4 and p6** are not captured against any final prompt (p2/p4 need a live session and explicit consent; p6 needs an N=2 fixture, which 25 Nov provided but was not run). p8–p10 (delegation) are moot while no child is wired. p1 **was** re-run on 25 Nov against agent v39 / prompt v31 and is captured in `evals/runs/2026-11-25-prompt-v39-efficient/`.
- **`docs/prompt-v*.md` design notes stop at v10.** `AGENTS.md` is the authoritative per-revision record from r11 onward.
- **Credits**: the Cloud Agent cost is visible to the organisers; the deck claims no cost advantage. The busiest day (19 Nov, 14 fires) consumed ~241 credits before the model change; since r35 the runs bill free.
