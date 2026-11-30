# moomoo agent desk

Local, read-only operator dashboard and configuration record for the 2026 Moomoo x Qoder AI Trading Agent Challenge entry. Trading ran as a Qoder Cloud Agent ("Moomoo Paper Trader"); this repo is how the account was watched, how cloud decisions reached a local log, and the versioned record of the agent's configuration.

**Status: the competition window is closed.** The last trading day was the 2026-11-27 half session and the platform retired the schedule at `2026-11-27T20:46:13Z`, so the cloud side is now read-only history. Final book: **NAV $100,931.92 (+0.93%) against SPY −1.36%**, max drawdown −1.07%, 58 fills from 61 orders, zero unauthorized orders. The submission package lives in [`submission/`](submission/README.md).

Trades were placed only by the cloud agent, and only on paper account `5830038`.

## What runs where

| Component | Where | Purpose |
| --- | --- | --- |
| Cloud agent | Qoder Cloud Agents, `agent_00vob6ngngdmop6so9vt` v39 | Ledger → calendar gate → research → adversarial risk audit → basket gate → limit-order execution on the paper account |
| Schedule (retired) | `sched_10fd3187a42307de96755475` | Weekdays every 30 min, 09:15 (pre-market skip) through 15:45 `America/New_York`, one session per fire |
| Dashboard | local Node server, `http://127.0.0.1:8787` | KPI strip, equity and drawdown charts, positions, open orders, cloud sessions, decision log |
| Sync | `npm run sync` | Pulls JSON decision lines out of the newest cloud sessions into `data/decisions.jsonl` |
| Notifier | `npm run notify` | Pushes finished run reports to Telegram (one-way); also hosted on Render |
| Config record | `AGENTS.md` | System prompt, schedule, skill pins, r1–r45 change log, evaluation prompts |

Full cloud configuration, the agent system prompt and the change procedure live in [AGENTS.md](AGENTS.md).

## Quick start

Requirements: Node.js >= 20 and a Qoder PAT for the cloud-session reads. Optional: a moomoo MCP login for live account reads and a Telegram bot for notifications. There are no npm dependencies; the server and scripts use Node built-ins only.

```bash
cp .env.example .env     # fill in the values below
npm run mcp-login        # OAuth browser flow, quote:read scope only
npm start                # http://127.0.0.1:8787
npm run test:audit       # 22 unit tests over the audit/notifier filters
```

The dashboard reads the account through the moomoo MCP if a local token is present, then falls back to the moomoo CLI (`moomoo sim account funds`, `sim position`, `sim order list`, `--format json`), then to the last saved snapshot in `data/moomoo-snapshot.json`; the source badge reads `mcp`, `cli`, `snapshot` or `none`, and the banner states why a better source was skipped. A successful MCP or CLI read rewrites the snapshot, so the fallback is always the last known good read. `MOOMOO_MCP=off` skips the MCP branch.

`npm run mcp-login` requests `quote:read` only, per the handbook. That scope covers every paper read the dashboard needs (`quote_stock_quote`, `sim_trade_account_list`, `sim_trade_cash_info`, `sim_trade_position_list`, `sim_trade_history_order_list`); `trade:write` is never requested, so this login cannot place an order. Trading permission stayed with the cloud agent's vault credential.

## Configuration

| Key | Default | Meaning |
| --- | --- | --- |
| `HOST` / `PORT` | `127.0.0.1` / `8787` | Bind address of the dashboard |
| `MOOMOO_ACCOUNT_ID` | empty (auto) | Paper account to display. Auto picks the first US paper account (market id 100). Competition rules allowed only `5830038` |
| `MOOMOO_MARKET` | `US` | Market passed to the MCP and the CLI |
| `MOOMOO_BIN` | empty | CLI path override; otherwise `moomoo`, `moomoo.exe` and `~/.moomoo/bin/…` are probed |
| `MOOMOO_MCP_URL` | `https://mcp.moomoo.com/mcp` | MCP endpoint used by the preferred data path |
| `MOOMOO_MCP` | unset | Set to `off` to skip the MCP branch and use the CLI |
| `MOOMOO_POLL_MS` | `30000` | Account refresh cadence (minimum 5 s) |
| `SNAPSHOT_EVERY_MS` | `60000` | Minimum gap between equity points written to `data/snapshots.jsonl` |
| `REPORT_TZ` | `America/New_York` | Day-boundary time zone for day P&L |
| `POSITION_LIMIT_PCT` | `0.40` | Single-name cap used for the concentration KPI |
| `QODER_PAT` | empty | Personal Access Token from qoder.com/cloud/pat-keys. Used server-side only |
| `QODER_API_BASE` | `https://api.qoder.com/api/v1/cloud` | Cloud API fallback base |
| `QODER_FORWARD_BASE` | `https://api.qoder.com/api/v1/forward` | Forward Mode base for sessions, events, schedules and the notifier |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | empty | BotFather token and chat id for `npm run notify` |
| `TELEGRAM_POLL_MS` | `60000` | Poll interval in `--watch` mode (minimum 15 s) |

`.env`, `data/.moomoo-mcp-tokens.json`, `data/telegram-state.json` and `data/snapshots.jsonl` are git-ignored. Never commit them, the PAT, or any agent credential.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Serve the dashboard |
| `npm run dev` | Same, with `node --watch` |
| `npm run mcp-login` | One-time moomoo MCP OAuth; tokens land in `data/.moomoo-mcp-tokens.json` and refresh in place |
| `npm run collect` | One account read, appends an equity point, prints a summary |
| `npm run sync` | Scan the `--sessions=N` (default 10) newest Forward sessions and append decisions |
| `npm run decision -- --json '{…}'` | Append one decision by hand. Flags also work, e.g. `--action buy --symbol US.AAPL --status rejected --reason "spread too wide"` |
| `npm run notify` | One notification pass. Flags: `--watch`, `--serve`, `--dry-run`, `--test`, `--session=<id>`, `--skip-backlog` |
| `npm run audit -- prepare --brief=<file>` | Prepare on-demand shadow-audit payloads (the auditor template is retained but unwired — see AGENTS.md) |
| `npm run test:audit` | 22 unit tests over the shadow-brief validator, decision ingestion filters and notifier completion rules |

## HTTP endpoints

| Endpoint | Purpose |
| --- | --- |
| `GET /api/dashboard` | Full dashboard payload; `?refresh=1` bypasses the poll cache |
| `GET /api/health` | `{ ok, source, fetchedAt, patConfigured }` |
| `GET /api/sync` | Same work as `npm run sync`; `?sessions=N` |
| `GET /*` | Static files from `public/` only |

## Data files

| File | Git | Contents |
| --- | --- | --- |
| `data/snapshots.jsonl` | ignored | Equity points `{ ts, equity, cash, marketValue, unrealizedPnl, realizedPnl }` |
| `data/decisions.jsonl` | tracked | Decision log, one JSON object per line — 657 lines across 108 run ids |
| `data/moomoo-snapshot.json` | tracked | Last successful account read; the dashboard fallback |
| `data/prompt/` | tracked | Every system-prompt version v12–v31, the schedule wrappers, the shadow-auditor payloads |
| `data/telegram-state.json` | ignored | Session ids already notified (last 50) and retry counters |

The snapshot does not update itself. Run `npm run collect`, or rewrite it from a live read after trades, or the dashboard will show stale figures.

## Decision log schema

One line per decision, including rejections:

```json
{"ts":"2026-11-17T14:40:00Z","symbol":"US.AAPL","side":"BUY","qty":10,"price":180.5,"status":"approved","score":72,"reason":"earnings beat, constructive flow","risk":"pass: 8% of NAV, spread 0.02%","actor":"risk-auditor"}
```

`status` is one of `proposed | approved | rejected | executed | cancelled | skipped`. The dashboard filters and counts by status. `npm run sync` de-duplicates on `ts|symbol|side|status|qty`, tags cloud entries with `cloud` plus the session title, and skips evaluation sessions (title starting `eval` or metadata carrying `eval`) so test runs never reach the dashboard log.

Two caveats a reader of the log should know before using `ts` — both recorded rather than fixed:

- `ts` is derived from the newest quote `data_time` in that run, not a run clock, so re-logged historical lines carry another day's stamp. **Day boundaries come from `run_id`.**
- A skip line with neither `symbol` nor `side` is dropped by `extractDecisions`, so two of the final day's 14 fires never entered the log.

## Telegram notifications

Push-only: nothing can send instructions back into the trading agent.

Each message carries the run title, local ET start time, duration, credits, session id, a digest of that run's decision lines (with executed fills), then the agent's full report rendered as Telegram HTML — tables and decision JSON arrive as monospace blocks. Nothing is sent until the run's `session.status_idle` marker is in the event stream, and events are paged in full rather than truncated at the first page.

| Mode | Behavior |
| --- | --- |
| `npm run notify` | One pass; seeds state on first run so old sessions are not replayed |
| `npm run notify -- --watch` | Seeds, then polls every `TELEGRAM_POLL_MS` |
| `npm run notify -- --serve` | `--watch` plus an HTTP listener on `PORT` for hosts that stop idle services; ping `<url>/` (2-byte `ok`), read `<url>/status` for the last poll |
| `npm run notify -- --dry-run` | Renders and prints; no send, no state write |
| `npm run notify -- --test` | Single "notifier OK" message |
| `npm run notify -- --session=<id>` | Force-send one session |
| `npm run notify -- --skip-backlog` | Mark every finished session already notified without sending |

`data/telegram-state.json` holds notified session ids (last 50) and retry counters (last 60): a finished run with no report text is retried on later passes, up to five times, before it is marked done. If Telegram rejects the markup the message is re-sent as plain text rather than dropped.

This ran during the competition as a hosted service on Render in `--serve` mode with an external cron ping. Two limits are worth knowing: Render's filesystem is ephemeral, so a restart's cold start re-seeds and does not replay what landed while the container was down, and a run with no executed decision line posts `no orders` — so a tool-outage stop and a deliberately quiet half hour look identical on the channel. `data/telegram-state.json` is per-installation and capped at 50 ids, so no count of what the channel received can be derived from this repo.

## Rules encoded in the agent

The final rulebook (prompt v31, unchanged from 2026-11-25 through the close):

- Trade only paper account `5830038`. **Cash ≥ USD 35,000 and deployed market value ≤ USD 65,000** after every fill, including working commitments; a breach triggers DE-RISK (reduce-only sells, no buys). No margin borrowing.
- Limit orders only. No market orders, no split tickets to dodge a ceiling, no averaging down.
- USD 10,000 per buy order and per name per run; a red-team SHRINK caps its ticket at USD 5,000.
- At least 2 distinct equity tickers while equity is open, with a singleton exception at ≤ 15% of NAV at entry — a sound name is never sold to satisfy the count.
- 40% single-name cap, ≤ 100 open positions, ≤ 200 executed orders per day, US-listed stocks/ETFs at ≥ $1.00 and ≥ $500M market cap, equity quote spread ≤ 0.3% of mid.
- Long single-leg options only, inside a sleeve capped at USD 5,000 per name and 10% of NAV, |delta| 0.30–0.55, expiry ≥ 2026-12-04, open interest ≥ 1,000, delta-adjusted exposure ≤ 2.5 × NAV. Mandatory exits at half the entry premium and at double it, and every contract closed before expiry minus three sessions because the broker auto-exercises ITM positions.
- A market-calendar gate (closed/pre-market fires log one skip and stop) and a 2026-11-25 buy cutoff, so the final session was exit-only.
- Every order passes a veto-only red team and a printed basket-level gate first; no prose-only approval.
- OAuth-bound moomoo MCP, `sim_trade_*` only; the `account_*` family is banned on this paper account.

The exact wording, the seven evaluation prompts and the r1–r45 revision history are in [AGENTS.md](AGENTS.md).

## Repo layout

```text
server/       dashboard HTTP server, moomoo MCP + CLI adapters, metrics, cloud sync
public/       static dashboard (no build step)
scripts/      login, collect, append-decision, sync, telegram-notify, eval, replay, prompt edits
data/         runtime state and the committed decision log + every prompt version
docs/         runbook, prompt design notes v5–v10, the multi-agent architecture record
evals/        evaluation protocol and 11 captured run folders
submission/   the submission package: README, slides-explained.md, the deck
_build/       skill packaging (stage/ = uploadable packages; src/ = upstream clone, ignored)
dist/         packaged skill zips uploaded to Cloud Agents
AGENTS.md     cloud agent record: prompt, config, schedule, change log, evaluations
```

Third-party content: `_build/stage/` and `dist/` are the **official moomoo skill packages** (11 skills), vendored here because the agent pins 8 of them by numeric version. They are moomoo's material, not this entry's original work; `_build/src/` is the upstream clone and is git-ignored. [`dist/README.md`](dist/README.md) lists which packages are bound to the agent and which three are deliberately not.

Licence: this repository carries no `LICENSE` file, so the entry's own code and documentation are all-rights-reserved by default, and nothing here grants rights in moomoo's skills or trademarks.

## Known limitations

- Read-only by design: the dashboard, sync and notifier never place, change or cancel orders.
- The production agent is a **single coordinator**. An advisory shadow red team was built (r32–r34), measured over one full trading day, and unwired at r39: 12 delegated fires returned 7 complete audits that changed zero executed orders, at a cost of ≈61 minutes of run budget. Its template is retained for on-demand use but still embeds the pre-r37 rulebook, so re-pinning is owed before it is driven again — see `docs/multi-agent-architecture.md` §6–§9.
- Model `efficient` was chosen on 2026-11-22 because credits ran low, not because it is the better reasoner; it bills free and has no effort knob.
- Account figures are only as fresh as the last MCP/CLI poll or snapshot write.
- 22 unit tests cover the audit and notifier plumbing, not trading behaviour. The seven evaluation prompts in `AGENTS.md` are the regression check for the agent, and p2, p4 and p6 were never captured against a final prompt.
