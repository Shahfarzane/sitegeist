# sitegeist (CLI)

Bridge between coding harnesses and the Sitegeist browser extension. Any MCP client
(Claude Code, Codex, omp) and pi can drive a Chromium browser through it. Each harness
gets its own tab group and works in the background while you keep using your tabs.

```
harness ── stdio MCP ── sitegeist mcp ── unix socket ── native host ── native messaging ── extension
```

Nothing listens on the network. The browser spawns the native host; the host owns a
socket in `/tmp/sitegeist-bridge-<user>/` (0700 directory, 0600 socket) that only your
user can reach. The client refuses sockets and directories it does not own.

## Install

```bash
npm install -g sitegeist        # or: npm link from this directory
sitegeist install               # writes the native-messaging manifest for every Chromium browser found
```

`sitegeist mcp` runs the installer itself on first use, so a harness configured to start
it needs no extra step. Reload the extension once after the first install.

## Dev channel

`npm run build:dev` (from the repo root) builds this CLI a second time into `dist-dev/`, for
the dev copy of the extension (`dist-chrome-dev/`, its own id). That build has its own native
host name (`ai.sitegeist.bridge.dev`), launcher (`~/.config/sitegeist/host-dev`) and socket
folder (`/tmp/sitegeist-bridge-dev-<user>`): `dist-dev/index.js install` writes only those,
`browsers` and `mcp` see only dev copies, and the production CLI never sees one. Its
`pi-extension` writes `sitegeist-dev.ts` with tools named `dev_browser_*`. `update` has nothing
to do in the dev channel; rebuild and `reload` instead.

## Commands

| Command | Purpose |
| --- | --- |
| `sitegeist mcp` | stdio MCP server exposing the browser tools |
| `sitegeist install [--force]` | write the native host manifest (Chrome, Chromium, Brave, Edge, Arc, Vivaldi, Opera; Linux and Windows too) |
| `sitegeist status` | is a browser reachable, is the extension connected |
| `sitegeist browsers` | list the browsers with a live bridge; `SITEGEIST_BROWSER=<name>` picks one |
| `sitegeist connectors` | list local MCP servers for the side panel agent; `add <name> -- <command>`, `remove <name>`, `import` |
| `sitegeist allow <host>` | let agents open a site without a prompt (subdomains included) |
| `sitegeist reload` | reload the extension (after rebuilding `dist-chrome`) |
| `sitegeist debug` | bridge state, recent request timings, Chrome API benchmark |
| `sitegeist pi-extension` | write `~/.pi/agent/extensions/sitegeist.ts` for pi |

## Harness setup

```bash
claude mcp add --scope user sitegeist -- /opt/homebrew/opt/node@24/bin/node /opt/homebrew/bin/sitegeist mcp
sitegeist pi-extension
```

Register with absolute paths: GUI apps such as the Claude desktop app do not inherit the shell
`PATH`, so a plain `sitegeist mcp` (whose shebang is `#!/usr/bin/env node`) can fail to start
there without an error. `sitegeist install` prints the exact command for the current machine.
The host launcher uses Homebrew's stable `opt/` path for Node, and `sitegeist mcp` rewrites a
launcher whose Node or script has gone missing, so `brew upgrade` does not break the bridge.

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.sitegeist]
command = "sitegeist"
args = ["mcp"]
```

omp: add an MCP server entry that runs `sitegeist mcp`.

### Claude Code on demand

To keep `sitegeist mcp` out of sessions that never use the browser, declare it inline in a
user subagent instead of with `claude mcp add`. The server starts when the subagent runs and
stops when it finishes, and the main conversation carries no sitegeist tools. Repeated runs in
one chat share a tab group (keyed on `CLAUDE_CODE_SESSION_ID`). `~/.claude/agents/sitegeist-browser.md`:

```markdown
---
name: sitegeist-browser
description: Drives the user's real browser through sitegeist. Use when the user asks for sitegeist or their own browser.
tools: mcp__sitegeist
mcpServers:
  - sitegeist:
      type: stdio
      command: /opt/homebrew/opt/node@24/bin/node
      args: ["/opt/homebrew/bin/sitegeist", "mcp"]
---

Do the browser task you are given with the sitegeist tools and report what you found.
```

Inline servers in `~/.claude/agents/` need no folder trust. A new `agents` directory is picked
up from the next session on.

## Permissions

By default agents may open any site. `sitegeist ask` (or "Ask before opening a new site" in
Settings > Bridge) makes the extension ask before an agent opens a new site; `sitegeist yolo`
switches back. While asking, MCP clients that support elicitation (Claude Code, Codex) show
the prompt inline: on MCP 2026-07-28 the tool call returns the question (`input_required`) and
the client's retry carries the answer, on earlier revisions it is an elicitation. Otherwise
answer it in the Sitegeist side panel under Settings > Bridge or run `sitegeist allow <host>`.
pi: set `SITEGEIST_AUTO_ALLOW=1` to auto-approve.

`SITEGEIST_SESSION=<name>` makes a harness re-adopt the same tab group across restarts.
`SITEGEIST_CLIENT_NAME` overrides the tab group label.

## MCP tools

Pages: `navigate`, `read_page`, `get_page_text`, `get_page_html`, `find`, `screenshot`,
`resize_window`. Input: `click`, `hover`, `type`, `press`, `fill`, `scroll`, `drag`, `actions`,
`wait`. Tabs: `tabs_context`, `tabs_create`, `tabs_close`, `tabs_select`, `tabs_show`. Files and
recording: `file_upload`, `upload_image`, `gif_creator`. Sign-in: `fill_login`. Skills:
`skills_list`, `skill_get`, `prompts_list`. Debugging: `run_js`, `cdp`, `read_console`,
`read_network`. Browsers: `list_connected_browsers`, `select_browser`. The user: `notify_user`.

`tabs_show` is the only tool that changes what the user sees.

Every tool call is a full model turn, so each one does as much as it can: `navigate` (and
`tabs_create`) waits until the page holds still and returns it (elements with refs, and
text; `read: false` for the title alone), `click` with `read: true` returns the page after the click, `actions` runs a
whole form (`fill`, `click`, `navigate` steps) and can end with `read` or `screenshot`, and
`click`, `fill` and friends name an element by what a person reads (`text`) as well as by ref
or selector. A fixed `wait` after `navigate` is not needed; when a result arrives after a
request, end the `actions` steps with a wait for its text. What the tool list and the
results cost, and how that was measured: [docs/mcp-token-plan.md](../docs/mcp-token-plan.md).

`run_js` takes one expression (a promise is awaited). Statements go in an IIFE:
`(() => { const rows = [...document.querySelectorAll("tr")]; return rows.length; })()`.

`sitegeist update` asks each connected browser to check the extension's own update address now
(the Chrome Web Store's, for a copy installed from the store); the extension reloads itself
once an update is downloaded. A check that finds nothing makes
Chrome answer `throttled` for a few hours, so run it after a version is published.

`cdp` sends a raw Chrome DevTools Protocol command to the session's current tab (emulation,
headers, PDF, DOM, performance, input). Under full access nothing is refused; with "ask before
opening a new site" on, `Page.navigate` goes through the site check and commands that reach other
tabs or browser-wide state (`Target.*`, `Browser.*`, `Storage.*`, cookies, cache) are refused.