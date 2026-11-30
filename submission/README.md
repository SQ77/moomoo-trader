# Moomoo Paper Trader — 2026 Moomoo x Qoder AI Trading Agent Challenge

A Qoder Cloud Agent that traded the competition paper account (5830038) for eight sessions, 17–27 Nov 2026, under a written risk rulebook: every order passes research, an adversarial red team and a printed gate before it is placed.

**Result at the 27 Nov close:** NAV **$100,931.92** (+0.93%) against SPY **−1.36%** over the same span (+2.30 pp), maximum drawdown −1.07% on daily closes, 58 fills, no margin, no short premium, options flat at the close. The account figures are a live broker read taken after the close, so they cannot move.

## What is in this folder

| File | Purpose |
| --- | --- |
| [`slides-explained.md`](slides-explained.md) | The companion to the deck: **one section per rendered slide**, carrying the tables and derivations that do not fit on the slides, plus Appendix A (the fact base: daily closes, the final open book, all 58 fills) and Appendix B (what can and cannot be verified from the repository). Every deck figure traces to a section here, and every figure here traces to `data/decisions.jsonl`, the broker's order history, or `AGENTS.md`. |
| [`moomoo-paper-trader.pptx`](moomoo-paper-trader.pptx) | The rendered deck: **12 slides**, 16:9 (1280×720 canvas), generated from `slides-explained.md`, body type 12–17pt. |
| `README.md` | This index: package contents, slide map, rubric map, how to reproduce the headline numbers. |

**Deck slide map** (PPTX index → section in `slides-explained.md`):

| # | Slide | Companion section |
| --- | --- | --- |
| 1 | Cover: NAV $100,931.92, +0.93% vs SPY −1.36% | Slide 1 |
| 2 | Eight sessions, +2.30 pp ahead of the benchmark (KPI strip + daily bars) | Slide 2 |
| 3 | Defensive for four sessions, deployed for four | Slide 3 |
| 4 | An edge with an expiry date, or no trade (three screens) | Slide 4 |
| 5 | Seven stages, one audited path, no order before the gate | Slide 5 |
| 6 | Hard limits and the kill switches that override everything | Slide 6 |
| 7 | The funnel: 657 lines, 203 refusals, 58 fills | Slide 7 |
| 8 | The sleeve: two round trips, +$1,289 net | Slide 8 |
| 9 | Case study: the sizing defect (r12 → r40, measured 25 Nov) | Slide 9 |
| 10 | Case study: the shadow red team, built / measured / unwired | Slide 10 |
| 11 | The honest ledger: what held, what broke, what is open | Slide 11 §A held, §B failed, §C the five open cards |
| 12 | Qoder usage, the package, and how the last session ended | Slide 12 §A usage, §B package and settlement, §C what is next |

The **runnable package** is the repository itself:

| Path | What it is |
| --- | --- |
| `AGENTS.md` | Agent record: the live system prompt verbatim, template/agent/schedule/model/vault IDs, 8 pinned skills, the **r1–r45** change log, the day-5 and final-session reviews, and seven evaluation prompts. |
| `data/decisions.jsonl` | The decision log: **657 lines across 108 cloud sessions** (73 proposed, 65 approved, 60 executed, 3 cancelled, 203 rejected, 253 skipped), each carrying a gate result and a reason. |
| `data/prompt/v31-system.txt` | The exact **27,023**-character system prompt in production at r42 (agent v39). SHA-256 `f12b5f569d7ea6c08adbe3cbd0158ffd1a7483d201bca0d1b5186b9ca7f38da8`. It governed the final session unchanged — r43 is a documentation-only revision. |
| `data/prompt/` (26 files) | The live v31 plus every superseded prompt v12–v30, the schedule wrapper v13–v15, and the shadow-auditor payloads. |
| `evals/` | Evaluation protocol and **11 captured run folders** (p1 baselines on v3, v5, v9, v12, v14, v15, v19, and on `efficient` at agent v31 and **v39 / prompt v31**; p3, p5, p7). |
| `docs/` | Runbook, prompt design notes v5–v10, and the multi-agent architecture record including the day-5 shadow-audit measurement. |
| `server/`, `public/`, `scripts/` | Read-only dashboard, cloud sync, Telegram notifier, prompt-edit / eval / replay scripts. No npm dependencies; Node ≥ 20. |
| *(moomoo skills)* | **Not in the repository.** The 8 moomoo skills the agent pins are moomoo's official Global Skills and are not redistributed here; their IDs and pinned versions are in `AGENTS.md`, and 3 more (live trading, crypto, grid) are deliberately not bound. They were packaged and uploaded to Cloud Agents during the build and removed from the repository before release. |
| `.env.example` | Required keys. `.env` and OAuth tokens are git-ignored and never committed. |

**What "runnable" means here.** The dashboard, sync and notifier run locally with Node ≥ 20 and no npm dependencies. The trading agent itself is a Qoder Cloud Agent; this repo carries its exact system prompt, schedule, model, vault binding and skill pins, so the configuration can be recreated with a Qoder account and the moomoo MCP OAuth. No live-capital credential or trading permission is in the package. The schedule was retired by the platform at `2026-11-27T20:46:13Z`, one minute after the final fire, so the cloud side is now read-only history.

## Judge's guide (rubric → slides)

| Rubric weight | Where to look |
| --- | --- |
| Risk-adjusted return (25%) | Slides 2, 3, 8, 11; Appendix A daily closes and all 58 fills; `data/decisions.jsonl` |
| Qoder & Cloud Agent usage (30%) | Slides 5, 10, 11; `AGENTS.md`; `evals/`; `server/` + `scripts/`; the Telegram push (`scripts/telegram-notify.mjs`) |
| Strategy & risk design (30%) | Slides 4, 5, 6, 7, 9, 11; `data/prompt/v31-system.txt`; the r1–r45 change log |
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
