# moomoo agent desk

Local, read-only operator dashboard for the 2026 Moomoo x Qoder AI Trading Agent Challenge entry. Trading runs as a Qoder Cloud Agent ("Moomoo Paper Trader"); this repo is how the account is watched, how cloud decisions reach a local log, and the versioned record of the agent's configuration.

Trades are placed only by the cloud agent, and only on paper account `5830038`.

## What runs where

| Component | Where | Purpose |
| --- | --- | --- |
| Cloud agent | Qoder Cloud Agents, `agent_00vob6ngngdmop6so9vt` | Snapshot → calendar gate → research → adversarial risk audit → limit-order execution on the paper account |
| Schedule | `sched_10fd3187a42307de96755475` | Weekdays every 30 min, 09:15 (pre-market skip), 09:45, then on the half hour to 15:45 `America/New_York`, one session per run |
| Dashboard | local Node server, `http://127.0.0.1:8787` | KPI strip, equity and drawdown charts, positions, open orders, cloud sessions, decision log |
| Sync | `npm run sync` | Pulls JSON decision lines out of the newest cloud sessions into `data/decisions.jsonl` |
| Notifier | `npm run notify` | Pushes finished run reports to Telegram (one-way) |
| Config record | `AGENTS.md` | System prompt, schedule, skill pins, change log, evaluation prompts |

Full cloud configuration, the agent system prompt and the change procedure live in [AGENTS.md](AGENTS.md).

## Quick start

Requirements: Node.js >= 20, a moomoo CLI that is installed and authenticated on this machine, and optionally a Qoder PAT and a Telegram bot. There are no npm dependencies; the server and scripts use Node built-ins only.

```bash
cp .env.example .env     # fill in the values below
npm start                # http://127.0.0.1:8787
```

The dashboard reads the account through the local moomoo CLI (`moomoo sim account funds`, `sim position`, `sim order list`, `--format json`). If the CLI is missing or unauthenticated it serves the last saved snapshot from `data/moomoo-snapshot.json` and shows the reason in the banner; the source badge reads `cli`, `snapshot` or `none`.

## Configuration

| Key | Default | Meaning |
| --- | --- | --- |
| `HOST` / `PORT` | `127.0.0.1` / `8787` | Bind address of the dashboard |
| `MOOMOO_ACCOUNT_ID` | empty (auto) | Paper account to display. Auto picks the first US paper account (market id 100). Competition rules allow only `5830038` |
| `MOOMOO_MARKET` | `US` | Market passed to the CLI |
| `MOOMOO_BIN` | empty | CLI path override; otherwise `moomoo`, `moomoo.exe` and `~/.moomoo/bin/…` are probed |
| `MOOMOO_POLL_MS` | `30000` | Account refresh cadence (minimum 5 s) |
| `SNAPSHOT_EVERY_MS` | `60000` | Minimum gap between equity points written to `data/snapshots.jsonl` |
| `REPORT_TZ` | `America/New_York` | Day-boundary time zone for day P&L |
| `POSITION_LIMIT_PCT` | `0.40` | Single-name cap used for the concentration KPI |
| `QODER_PAT` | empty | Personal Access Token from qoder.com/cloud/pat-keys. Used server-side only |
| `QODER_API_BASE` | `https://api.qoder.com/api/v1/cloud` | Cloud API fallback base |
| `QODER_FORWARD_BASE` | `https://api.qoder.com/api/v1/forward` | Forward Mode base for sessions, events and the notifier |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | empty | BotFather token and chat id for `npm run notify` |
| `TELEGRAM_POLL_MS` | `60000` | Poll interval in `--watch` mode (minimum 15 s) |

`.env` is git-ignored. Never commit it, the PAT, or any agent credential.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Serve the dashboard |
| `npm run dev` | Same, with `node --watch` |
| `npm run collect` | One CLI read, appends an equity point, prints a summary |
| `npm run sync` | Scan the `--sessions=N` (default 10) newest Forward sessions and append decisions |
| `npm run decision -- --json '{…}'` | Append one decision by hand. Flags also work, e.g. `--action buy --symbol US.AAPL --status rejected --reason "spread too wide"` |
| `npm run notify` | One notification pass. Flags: `--watch`, `--dry-run`, `--test`, `--session=<id>` |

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
| `data/decisions.jsonl` | tracked | Decision log, one JSON object per line |
| `data/moomoo-snapshot.json` | tracked | Last successful account read; the dashboard fallback |
| `data/telegram-state.json` | ignored | Session ids already notified (last 50) |

The snapshot does not update itself. Run `npm run collect`, or rewrite it from MCP reads after trades, or the dashboard will show stale figures.

## Decision log schema

One line per decision, including rejections:

```json
{"ts":"2026-11-17T14:40:00Z","symbol":"US.AAPL","side":"BUY","qty":10,"price":180.5,"status":"approved","score":72,"reason":"earnings beat, constructive flow","risk":"pass: 8% of NAV, spread 0.02%","actor":"risk-auditor"}
```

`status` is one of `proposed | approved | rejected | executed | cancelled | skipped`. The dashboard filters and counts by status. `npm run sync` de-duplicates on `ts|symbol|side|status|qty`, tags cloud entries with `cloud` plus the session title, and skips evaluation sessions (title starting `eval` or metadata carrying `eval`) so test runs never reach the dashboard log.

## Telegram notifications

Push-only: nothing can send instructions back into the trading agent.

Each message carries the run title, local ET start time, duration, credits, session id, a digest of that run's decision lines (with executed fills), then the agent's full report rendered as Telegram HTML — tables and decision JSON arrive as monospace blocks. Nothing is sent until the run's `session.status_idle` marker is in the event stream, so a session picked up seconds after it starts cannot be reported from its first progress line. Events are paged in full, not just the first page.

| Mode | Behavior |
| --- | --- |
| `npm run notify` | One pass; seeds state on first run so old sessions are not replayed |
| `npm run notify -- --watch` | Seeds, then polls every `TELEGRAM_POLL_MS` |
| `npm run notify -- --serve` | `--watch` plus an HTTP listener on `PORT` for hosts that stop idle services; ping `<url>/` (2-byte `ok`), read `<url>/status` for the last poll |
| `npm run notify -- --dry-run` | Renders and prints; no send, no state write |
| `npm run notify -- --test` | Single "notifier OK" message |
| `npm run notify -- --session=<id>` | Force-send one session |

Needs `TELEGRAM_BOT_TOKEN` (from @BotFather) and `TELEGRAM_CHAT_ID` in `.env`. `data/telegram-state.json` holds notified session ids (last 50) and retry counters (last 60): a finished run with no report text is retried on later passes, up to five times, before it is marked done. If Telegram rejects the markup the message is re-sent as plain text rather than dropped.

## Rules encoded in the agent

Trade only paper account `5830038`; cash floor $50,000 and deployed market value at most $50,000 after every fill; at least 2 distinct tickers whenever any equity position is open; 40% single-name cap; limit orders only; no new equity buys in the first 30 minutes of the session; at most 200 executed orders per day; at most 100 open positions; $1 minimum price and $500M minimum market cap; market-calendar gate; a printed basket-level pre-trade gate and a veto-only red team before any order; OAuth-bound moomoo MCP. The exact wording and the five evaluation prompts are in [AGENTS.md](AGENTS.md).

## Repo layout

```text
server/       dashboard HTTP server, moomoo CLI adapter, metrics, cloud sync
public/       static dashboard (no build step)
scripts/      collect, append-decision, sync, telegram-notify
data/         runtime state and the committed decision log
_build/       skill packaging (stage/ = uploadable packages; src/ = upstream clone, ignored)
dist/         packaged skill zips uploaded to Cloud Agents
AGENTS.md     cloud agent record: prompt, config, schedule, change log, evaluations
```

## Known limitations

- Read-only by design: the dashboard never places, changes or cancels orders.
- No automated test suite; the five evaluation prompts in `AGENTS.md` are the regression check.
- Two-agent shape: the scheduled trader holds every trading permission and consults one read-only **shadow auditor** child whose verdict is advisory. The auditor has not yet been runtime-tested, so it does not yet own the red-team pass — see `docs/multi-agent-architecture.md` §6-§7.
- Account figures are only as fresh as the last CLI poll or snapshot write.
