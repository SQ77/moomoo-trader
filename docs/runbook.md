# Runbook

Operating loop for a trading day. Reference material (configuration, endpoints, schemas) is in the [README](../README.md); the agent's prompt and rules are in [AGENTS.md](../AGENTS.md).

## Daily loop (times in `America/New_York`)

| When | Step | Check |
| --- | --- | --- |
| ~09:20 | `npm run collect` | Source reads `cli`; account is `5830038`; cash/net asset look sane |
| 09:15, 09:45, then every 30 min to 15:45 | Scheduled cloud runs fire (weekdays) | "Agent sessions" panel shows a new session within a few minutes; the 09:15 one should log skipped and stop |
| after each run | `npm run sync` | JSON result `{ scanned, appended, duplicates, error: "" }`; new lines appear in the decision log |
| after the sync | `npm run notify` (or keep `--watch` running) | Telegram receives the run report |
| after the close | `npm run collect` | Equity point written; drawdown chart extends |

The dashboard caches for `MOOMOO_POLL_MS`; use Refresh or `?refresh=1` after a sync so the new decisions render immediately.

## Verifying a run

1. Open the session in the sessions panel and confirm it finished, not queued.
2. Count decision lines for that `run_id`: every run should end with at least one line, including `skipped` on a closed market.
3. If the run reports trades, confirm fills separately — an order id means submitted, not filled.
4. Cross-check the account: positions and open orders in the dashboard must match the decision log.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Banner: `moomoo CLI not found` | CLI not installed or not on `PATH` | Set `MOOMOO_BIN`, or install per the moomoo skill docs |
| Source badge `snapshot` | CLI present but a command failed | Read the banner text; re-authenticate the CLI, then `npm run collect` |
| Source badge `none` | No CLI and no snapshot | Fix CLI access; the dashboard has nothing to show and will not invent figures |
| `/api/health` → `patConfigured: false` | `QODER_PAT` missing | Create a PAT and put it in `.env` (server-side only) |
| Sync returns `error` with HTTP 401/403 | PAT expired or wrong scope | Issue a new PAT, restart the server |
| Sync returns `appended: 0` after a run | Final message had no JSON lines, or all were duplicates | Inspect the session's last `agent.message`; duplicates are expected on re-runs |
| `npm run notify` sends nothing | First-pass seeding, or session already notified | Use `--dry-run` to see the message, `--session=<id>` to force one |
| Telegram 401/400 | Bad token or chat id | `--test` after fixing `.env`; chat id comes from `getUpdates` |

## Change discipline

Any change to the agent prompt, model, skills or schedule follows the retrieve → change → re-retrieve procedure in [AGENTS.md](../AGENTS.md#change-log): record the QCA version before and after, re-run the six evaluation prompts, log the revision, commit the local record.

## Guardrails to keep in mind

- This dashboard is read-only. It cannot place, amend or cancel orders, and nothing here can instruct the cloud agent.
- Only paper account `5830038` is in scope. Never point `MOOMOO_ACCOUNT_ID` at `3971735` or any other account.
- `data/decisions.jsonl` is an append-only artifact. Add lines through `npm run decision` or `npm run sync`, never by hand-editing existing entries.
- `.env`, PATs and bot tokens stay local and uncommitted.
