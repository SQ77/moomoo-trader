# Submission package — 2026 Moomoo x Qoder AI Trading Agent Challenge

Status: **draft**, as of 2026-11-21. Headline numbers lock after the 2026-11-27 half-session.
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
| [`deck-draft.md`](deck-draft.md) | 14-slide deck draft with speaker notes and a fact-base appendix. This is the master narrative; the PPTX/HTML is generated from it. |
| `README.md` | This index: rubric map, package contents, pre-submission checklist. |

The **runnable package** is the repository itself:

| Path | What it is |
| --- | --- |
| `AGENTS.md` | Agent record: live system prompt, template/agent/schedule IDs, pinned skills, r1–r30 change log, evaluation prompts. |
| `data/decisions.jsonl` | The decision log: 318 lines across 47 cloud sessions (proposals, approvals, rejections, fills, cancellations, skips). |
| `data/prompt/v24-system.txt` | The exact 30,323-character system prompt in production at r30 (agent v28). |
| `evals/` | Evaluation protocol and nine captured run folders (p1/p3/p5/p7 baselines). |
| `docs/` | Runbook, prompt design notes v5–v10, multi-agent architecture. |
| `server/`, `public/`, `scripts/` | Read-only dashboard, cloud sync, Telegram notifier, prompt-edit and eval scripts. No npm dependencies; Node ≥ 20. |
| `dist/` | Packaged moomoo skills (zips) uploaded to Cloud Agents; 8 are pinned, 3 deliberately not bound. |
| `.env.example` | Required keys. `.env` and OAuth tokens are git-ignored and never committed. |

**What "runnable" means here.** The dashboard, sync and notifier run locally with Node ≥ 20 and no npm dependencies. The trading agent itself is a Qoder Cloud Agent; this repo carries its exact system prompt, schedule, model, vault binding and skill pins, so the configuration can be recreated with a Qoder account and the moomoo MCP OAuth. No live-capital credential or trading permission is in the package.

## Delivery format

| Option | Tradeoff |
| --- | --- |
| **PPTX** | Native deck, easiest for judges; numbers are frozen at export, so build it after the 27 Nov close. |
| **Self-contained HTML** | A readable link that can be hosted without build tooling; harder to edit as slides. |
| **Both** | Safest: the PPTX is the submission, the HTML is the fallback link. |

Recommendation: keep this markdown as the source of record, generate the PPTX and HTML from it in one pass after the 27 Nov close, and record the dashboard demo before then.

## Judge's guide (rubric → slides)

| Rubric weight | Where to look |
| --- | --- |
| Risk-adjusted return (25%) | Slides 2, 6, 8, 10; `data/decisions.jsonl`; broker fills in the appendix |
| Qoder & Cloud Agent usage (30%) | Slides 4, 12, 13; `AGENTS.md`; `evals/`; `server/` + `scripts/`; Telegram channel |
| Strategy & risk design (30%) | Slides 3, 5, 6, 7, 11; `data/prompt/v24-system.txt`; the r1–r30 change log |
| Reusability & documentation (15%) | Slides 9, 12, 14; `README.md`, `docs/runbook.md`, `docs/multi-agent-architecture.md` |

## Reproduce the headline numbers

The deck's figures come from three artifacts, not from a separate spreadsheet:

| Figure | Source | Command |
| --- | --- | --- |
| NAV, cash, MV, positions | moomoo MCP / CLI, last read 2026-11-21T01:22Z | `npm start` → dashboard, or `cat data/moomoo-snapshot.json` |
| Decision counts | `data/decisions.jsonl` | see the one-liner below |
| Fills, average prices, order fees | broker order history for account 5830038 | moomoo MCP `sim_trade_history_order_list` |

```bash
node -e "const r=require('fs').readFileSync('data/decisions.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);const c={};for(const x of r)c[x.status]=(c[x.status]||0)+1;console.log(r.length,c,new Set(r.map(x=>x.run_id)).size)"
```

Expected at the time of writing: `318 { rejected: 81, proposed: 38, approved: 25, executed: 22, cancelled: 3, skipped: 149 } 47`.

## Before submitting — checklist

- [ ] After the 2026-11-27 half-session, run `npm run sync` and reconcile any order that was working at report time against the broker. This exact gap occurred on 2026-11-20: the QQQ target exit was logged as `skipped` at 20:46Z and filled at 21:09 (21.09) at 20:51Z; one reconciled `executed` line was appended by hand.
- [ ] Refresh slides 2, 8, 10 and 14 with the 27 Nov close: final NAV, final SPY, final fill count, final drawdown.
- [ ] Confirm the book is flat in options by the 27 Nov 13:00 ET close (no runs after the window; the platform auto-exercises ITM contracts).
- [ ] Generate the deck (PPTX or self-contained HTML) from `deck-draft.md` and proof the numbers against the fact base.
- [ ] Record a 60–90 s dashboard screencast: KPI strip, equity/drawdown chart, positions, decision log, a cloud session.
- [ ] Decide delivery: public GitHub repo, or a zip of the repo plus the deck. If GitHub, check history for secrets before publishing.
- [ ] Verify the package contains no `.env`, PAT, OAuth token or `data/.moomoo-mcp-tokens.json` (`git check-ignore` confirms all three are ignored).
- [ ] Tag the final commit and record the submission link in `AGENTS.md`.

## Known gaps to state honestly in the deck

- The **shadow auditor** — an isolated, default-deny read-only child agent — is wired into the production template as an advisory pre-trade checkpoint, but **its runtime has not been exercised**: no paid session was authorized, so delegation, bounded waiting and verdict quality are unverified. The live risk authority is still the single agent's own red-team pass and printed gate. Design and promotion plan: `docs/multi-agent-architecture.md`.
- An earlier three-child roster (researcher / risk-auditor / executor) was built with least-privilege tool policies and then **retired**; the researcher and executor remain as unused Managed agents. Why: `docs/multi-agent-architecture.md` §8.
- **Equity geometry** still uses the 10-day ADR band; only contract legs moved to the premium ladder (r30). A knife-edge ADR test on an equity candidate can still demote a sound idea.
- **Evaluation prompts p2, p4 and p6** are not captured against the final prompt (p2/p4 need a live session and explicit consent; p6 needs a live N=2 fixture).
- **Credits**: the Cloud Agent cost is visible to the organisers; the deck does not claim a cost advantage. The busiest day (14 fires) consumed ~162 credits.
