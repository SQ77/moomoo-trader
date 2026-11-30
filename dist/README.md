# moomoo Global Skills — third-party packages

The `.zip` files in this directory are **moomoo's official Global Skills**, downloaded from the moomoo skill catalogue at `https://mcp.moomoo.com/mcp` and uploaded unchanged to Qoder Cloud Agents as pinned skill versions. They are not original work by this entry's author, are not offered under any licence by us, and remain subject to moomoo's own terms.

`_build/` holds the staging copies these archives were built from, plus `package_skills.py` and `validate_skills.py` — the scripts that fetch, validate and hash them. `_build/build-output.json` records the SHA-256 of every package at the time of the build.

## What the trading agent actually binds

Eight of the eleven are pinned to the production template at numeric versions, listed in [`AGENTS.md`](../AGENTS.md). Three are packaged but deliberately **not** bound:

| Package | Bound? | Why |
| --- | --- | --- |
| `moomoo-quote` | yes | market data for every screen and gate row |
| `moomoo-sim-trading` | yes | the paper-account read/write path (`sim_trade_*`) |
| `moomoo-news-search` | yes | catalyst and thesis research |
| `moomoo-stock-digest` | yes | per-name research |
| `moomoo-comment-sentiment` | yes | crowding checks |
| `moomoo-unusual-capital-flows` | yes | flow evidence for the edge screen |
| `moomoo-unusual-derivatives-activity` | yes | options evidence for the sleeve |
| `moomoo-unusual-technical-signal-alerts` | yes | signal input for research |
| `moomoo-trading` | **no** | live-account execution; this entry trades paper account 5830038 only |
| `moomoo-crypto` | **no** | crypto is banned by the strategy and by the competition rules |
| `moomoo-grid-strategy` | **no** | an alternative strategy, not this one |

Unbound packages are kept here for the record of what was evaluated, not because the agent can reach them: a skill has no effect until it is pinned to the template.
