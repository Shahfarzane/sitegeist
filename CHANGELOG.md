# Changelog

## [Unreleased]

### Added

- `scripts/store-publish.sh status|publish`: reads the store item's status, or builds, uploads and submits a version through the Chrome Web Store API v2 with a service account key from 1Password DEV (`scripts/store-publish.mjs`, no dependencies).
- Chrome Web Store upload: `scripts/store-zip.sh` (`npm run package:store`) builds the release as a zip without `key` and `update_url`; `--first-upload` adds the signing key as `key.pem` so the store item keeps id `lnncppjiohlpejgcbdgoihplimdckddn` (`pack-crx.mjs --store --include-key`). Listing, permission answers and the remote-code review: `docs/chrome-web-store.md`. Privacy policy: `PRIVACY.md`.
- The policy profile pins sitegeist to the toolbar and allows `file://` pages (`ExtensionSettings`) in Google Chrome, and carries a `net.imput.helium` payload so Helium gets the same. `pack-crx.mjs --no-crx` writes the profile from the manifest key, without the signing key.
- Settings > Downloads and `list_downloads` (panel and bridge): agents see the files pages saved (path, source, type, size, state). `downloads` is an optional permission, off until the user turns it on.
- Right-click a tab (or several selected tabs) in the tab strip: "Ask Sitegeist about these tabs" opens a task with the tabs listed in the composer.
- Cmd+Shift+S closes an open panel (`sidePanel.close`), so the shortcut toggles.
- `file_upload` hands local files to Chrome when sitegeist's "Allow access to file URLs" is on: no 25 MB cap, trusted `input`/`change` and drop events, and an upload button's native picker is answered (`Page.setInterceptFileChooserDialog`) instead of avoided. With the toggle off it uses the page-script path as before.
- `run_js` with `frame` runs code inside a cross-origin iframe (embedded checkouts, editors, consent dialogs) through a child debugger session.
- `read_network` with `body: true` (and the panel's `read_network`) returns text response bodies; bodies survive cross-process navigations (`Network.configureDurableMessages`).
- Console capture includes browser-side messages from the Log domain: failed loads, CSP violations, interventions and deprecations, including those logged before capture started.
- `record_video`: an MP4 of the tab encoded by Chrome itself (`Page.startScreenRecording`, Chrome 153), hidden tabs included.
- `handle_dialog`: choose how the next `confirm()` or `prompt()` is answered.
- Live views (`screencast.start`) show Chrome's own click feedback (`Page.setInputVisualization`, Chrome 157); the agent viewport uses overlay scrollbars, so its 1280 px are all page.
- Capture an area: drag a rectangle on the page from the header menu and it joins your message as an image.
- The welcome screen suggests what fits the page (review this PR, summarize my inbox, proofread this doc), plus the site's skills.
- Right-click menu: "Ask Sitegeist about this page" and about a selection open a task with the question in the composer.
- Default skills for GitHub, Gmail, Google Docs and Slack.
- 1Password sign-in: `fill_login` for harnesses and the panel agent. The native host runs `op`, so 1Password asks for approval itself; the values go from the host through the service worker into the page and appear in no tool result, chat or storage, and an item only fills on the site it is saved for. Works per step (username page, password page, one-time code).
- Connectors: the panel agent can use MCP servers. Remote servers are added under Settings > Connectors (Streamable HTTP or SSE, with a token or OAuth). Local command servers run through the native host from `~/.config/sitegeist/connectors.json` (`sitegeist connectors add`, `sitegeist connectors import` copies them from Claude Code and Claude Desktop); the extension can only name one, so nothing a page or model says can start a program.
- Plugins: installing a Claude plugin folder adds its skills, commands (as saved prompts) and remote MCP servers. Local servers in a plugin are reported, not installed.
- Saved prompts: Settings > Prompts, inserted as text from the `/` menu.
- Skills that are not tied to a site (domain pattern `*`).
- Skills reach harnesses: `skills_list`, `skill_get`, `prompts_list`, `run_js` with `skill` to load a skill's helpers, and `navigate` says when a page has a skill. Recorded workflows used to work in the panel only.
- `read_console` and `read_network` for the panel agent, which only harnesses had.
- `scripts/e2e/`: the real extension in Chrome for Testing against a fake model server and the real bridge path, a session benchmark, and a screen renderer (`npm run test:e2e`).
- `list_connected_browsers` and `select_browser` for harnesses, `sitegeist browsers` and `SITEGEIST_BROWSER=<name>` on the CLI: with sitegeist in two browsers the newest used to win with no way to choose.
- `resize_window`: render a tab at a preset (mobile, tablet, desktop) or any size to test a layout.
- GIF recording: `gif_creator` for harnesses and the panel agent. It records hidden tabs from the compositor and draws the agent's clicks, drags and action labels plus a progress bar on top, encoded with `gifenc` in a worker so running tasks are not stalled.
- File uploads: `file_upload` and `upload_image` for harnesses, `upload_file` for the panel agent. Files go to a file input without the native picker (hidden inputs included) or to a page's drag and drop handlers, up to 25 MB per call, in chunks under the 1 MiB native messaging limit.
- Desktop notifications when a task finishes, fails, or needs you (Settings > Notifications, off until you turn it on, offered once after a long run), with a sound played from a new offscreen document. Clicking one opens the tab. Runs under 15 seconds and runs you are watching stay quiet. Harnesses get `notify_user`. `notifications` is an optional permission so that updating does not disable the extension.
- Long chats stay alive: the model now gets a pruned view of the chat (older screenshots and long tool output drop out in batches, so a provider's prompt cache keeps matching between steps), and a chat nearing the context window is summarized instead of failing. The chat on screen stays whole; the summary is stored beside it. A context overflow from the provider triggers the same summary and the run continues.
- Interrupted runs: a task that ended because its panel closed offers Resume when the chat is opened again. Tool calls left open get an "outcome unknown" result so the model checks the page before repeating them. A Web Lock tells a dead run from one still going in another panel.
- A failed turn retries on its own with backoff when the cause can pass (rate limit, overloaded server, dropped connection). Usage limits and bad keys still stop. Escape cancels a waiting retry.
- Claude Code's and Codex's logins on this computer connect the Anthropic and ChatGPT providers with no setup. The native host reads them (Claude Code's Keychain entry or `~/.claude/.credentials.json`, `~/.codex/auth.json`) when the extension asks through `chrome.runtime.sendNativeMessage` and hands over the access token only. Claude Code's login is read only; Codex's is refreshed by the host on expiry and written back to `auth.json` under a lock, so Codex stays logged in. The lookup runs in a detached process, so a host that Chrome terminates mid-refresh cannot lose the rotated token, and a file Codex changed during the refresh is left as Codex wrote it. Borrowed tokens are compared with the CLI's every 5 minutes. Settings > Providers shows "Connected through Claude Code/Codex"; Logout stops borrowing that login, "Use Claude Code"/"Use Codex" turns it back on. A sitegeist login for those providers that the token endpoint rejects falls back to the CLI's.
- Claude fallback login: a sitegeist Claude login next to the borrowed Claude Code one is kept as its fallback and used while Claude Code's login has expired (8 hours after `claude` last ran). Settings > Providers shows the fallback under the Claude card (Log in / Remove) and says when it is in use; Logout of the Claude Code login keeps the sitegeist login connected. A lapsed Claude Code login is asked for again every 5 minutes while the fallback is in use.
- `actions` bridge method and MCP tool: up to 40 input steps (press, click, drag, type, hover, scroll, wait) in one call with an optional closing screenshot. A canvas flowchart (two shapes, labels, bound arrow) is one call instead of 60 to 120 model turns.
- `sitegeist debug` lists the active tab per window and records foreground-guard decisions; `bridge.activate` puts a tab back in front (dev aid after a focus mishap).
- `tabs.context` flags tabs that sit outside the session's group (`inGroup: false`).
- `scripts/bench/`: omp-driven workflow benchmark (drawing in Excalidraw/tldraw sandboxes, multi-tab research, form round trips) with trace stats, post-run inspection (tabs, group membership, app-state verification) and a per-task focus-steal check; `scripts/probe/` for raw bridge calls.
- Browser sessions: every chat owns its own tab group and works in the background. Tabs open inactive, tools act on the session's current tab, and the agent never sees the user's other tabs. The tab the side panel is opened on becomes the session's first tab (the group appears immediately); a "share this tab" button hands over further tabs; `navigate { showTab }` is the only way the agent brings a tab forward.
- Screenshots and trusted input events go through `chrome.debugger` (works on hidden tabs; focus emulation keeps requestAnimationFrame and lazy loading alive off-screen).
- Foreground guard: popups opened by agent tabs no longer steal focus.
- Dynamic model discovery: provider model lists are fetched at runtime (Anthropic, OpenAI, ChatGPT/Codex, Gemini, GitHub Copilot, OpenRouter, Mistral, Groq, xAI, Cerebras, Hugging Face), enriched from the generated table and models.dev, cached in IndexedDB.
- Bridge for external agents: `cli/` ships the `sitegeist` command (`sitegeist mcp`, `install`, `status`, `allow`, `reload`, `debug`, `pi-extension`). Harnesses reach the browser through a native messaging host and a user-only unix socket; each harness gets its own tab group. Settings > Bridge controls site permissions.
- Private distribution as a self-signed `.crx`: `scripts/pack-crx.mjs` (CRX3 signing with Node crypto, `updates.xml`, macOS policy profile that allowlists the id) and `scripts/release-crx.sh` (build, sign with the key from 1Password DEV, publish to the local `file://` update folder, optionally to ssh hosts).
- `scripts/setup-siblings.sh` and `patches/pi-mono-v0.60.0-sitegeist.patch`: reproducible sibling setup (mini-lit v0.2.1, pi v0.60.0 plus the unpublished pi-ai and pi-web-ui APIs this fork uses).
- `cdp` bridge method and MCP tool: any Chrome DevTools Protocol command on the session's current tab, through the existing debugger attachment. `Page.navigate` asks for site permission; commands that reach other targets or browser-wide state are refused; results over 100k characters are truncated.
- `sitegeist update` (bridge method `bridge.update`): every running browser checks its update URL now; the extension reloads as soon as an update is downloaded (the native port keeps the worker alive, so Chrome's apply-when-idle never happened). `scripts/release-crx.sh` calls it locally and on each ssh host.
- Automatic releases: `scripts/auto-release.sh` (launchd agent via `scripts/install-auto-release.sh`) builds, signs and publishes every new commit on `origin/main` to this Mac and the given ssh hosts. Release versions are `<major>.<minor>.<commit count>` with the commit in `version_name` (shown in About), so no version bump is committed.
- The extension checks its update URL when the browser starts and every 30 minutes (and still reloads as soon as an update is downloaded), so a browser that was closed or asleep during a release catches up right away instead of on Chrome's multi-hour schedule.
- Sibling forks and workspace: the mini-lit and pi-mono changes are commits on private forks (Shahfarzane/mini-lit, Shahfarzane/pi-mono, branch `sitegeist`), and Shahfarzane/sitegeist-workspace holds all three repos as submodules. `scripts/sibling-patches.sh export|check` keeps `patches/` generated from the forks (checked in `./check.sh`); `scripts/siblings.conf` holds the tags and URLs. `auto-release.sh` fast-forwards clean fork checkouts and reinstalls dependencies when they are missing.
- Dev channel: `SITEGEIST_CHANNEL=dev` (`npm run build:dev`, and `npm run dev`) builds `dist-chrome-dev/`, a second copy loaded unpacked beside the store copy: its own id (`jdoloceeppngimcgcjcopnammjaaggim`, from the public key in `src/channels.json`; no private half is kept), the name "Sitegeist Bridge DEV", icons with a green dot, and a `version_name` that names the branch and commit. It never bumps the tracked version. The production build, the default, is unchanged. The Anthropic CORS rule and the e2e harness take the built channel's id (`SITEGEIST_CHANNEL=dev npm run test:e2e` runs the suite on the dev build).
- The dev copy has its own bridge: `npm run build:dev` also builds `cli/dist-dev/`, whose native host (`ai.sitegeist.bridge.dev`, for the dev id only), launcher (`~/.config/sitegeist/host-dev`) and sockets (`/tmp/sitegeist-bridge-dev-<user>`) are its own. Its `install` writes none of the production host's files; production commands never list a dev copy and the dev CLI lists only dev copies. Its MCP server is named `sitegeist-dev`, its pi extension `sitegeist-dev.ts` with `dev_browser_*` tools, and it has no release to `update` to.
- Both copies at once in one browser: the dev copy titles its tab groups "Sitegeist dev · ...", so the cleanup each copy runs at start (`cleanupOrphanGroups`) never ungroups the other copy's agent groups; its right-click entries say "Ask Sitegeist DEV"; it asks for no keyboard shortcut, so the store copy keeps Command+Shift+S (set one for the dev copy at chrome://extensions/shortcuts). `scripts/e2e/channels.e2e.mjs` loads both builds in one profile and reloads each under the other's live agent group.

### Changed

- Fewer tokens through `sitegeist mcp` (`docs/mcp-token-plan.md`). The tool list is 26% smaller (25,041 to 18,503 characters, 2,800 fewer input tokens on every request in Claude Code): schemas no longer carry the JSON Schema draft URL or safe-integer bounds, and descriptions say each thing once. `navigate` and `tabs_create` return the page by default (`read: false` for the summary alone) and `click` takes `read`, so the wait and the read that followed most navigations and clicks are no longer separate turns. A read in the same call as a navigation or a click waits until the page holds still (about 600 ms of no change, 3 s at most), so a client-rendered page does not come back empty.
- The `sitegeist mcp` instructions no longer forbid a wait after `navigate` outright: a page whose data arrives later than the settle window comes back as a placeholder, and the instructions now say to wait for the expected text then.
- `get_page_text` and `get_page_html` say when `maxChars` cut the result and how long the whole is (`cut: "first 1500 of 48211 characters; ..."`). A real run read a sidebar with `maxChars: 1500`, got text that ended before the figure it wanted, and spent two more calls finding out.
- `read_page` and `navigate` say when the page text was cut and how long it is. `actions`, `read_page` and `find` report the dialogs answered during the call, which their text results left out.
- `run_js` says in its description that it takes one expression, and a syntax error from statements comes back with the IIFE form.
- The extension is named "Sitegeist Bridge (unofficial fork)", and About links to this fork's repository and privacy policy instead of sitegeist.ai.
- The debugger tool's `cookies` action lists names, domains, paths, expiry and flags only, never a cookie's value: a value is a credential, and tool results are kept in transcripts.
- Without the user scripts toggle, sitegeist's page code (snapshot, find, REPL) runs in an isolated world through the debugger instead of the page's main world: the page can no longer see or call `__sitegeistPending`, the messaging binding or the snapshot refs. `run_js` with `world: "main"` still runs in the page's own world.
- New look for the panel: warm light and cool dark colors, a teal accent on the caret, focus ring and links, a rounded composer with a `+` and a round send button, and a calmer empty chat.
- The panel now uses a bundled typeface, Public Sans, with larger text: 16 px in the chat and composer. The theme's font never reached the page before, so it was on the system font.
- Nothing moves while the panel loads: the header and composer are in place from the first frame, and suggestions arrive in space of their own. Replaces the "Loading..." screen.
- A row above the composer shows the tab the agent is working on, following it as the agent moves between tabs.
- Padding and gaps follow a 4 px scale everywhere in the panel, and your messages sit on the right.
- Spaces around hyphens and dashes keep their width in Public Sans, where kerning had closed " - " up to almost "-".
- The empty chat keeps the mark and caption alone in the center. The canned suggestions are gone; only ones tied to the site, like "Review this PR" or a skill for it, appear, in one row on the composer.
- New chats open on the model Claude Code or Codex is set to (`opus` means the newest Opus), until you pick one in the panel. This needs a CLI from this release; older ones keep the previous default.
- Token and cost numbers no longer appear under each reply on hover. The running total stays under the composer and in Settings > Costs.
- `find` works from what you would call an element ("search bar", "login button"): role words, common synonyms and phrases are understood instead of plain substring matches.
- Full access: a browser that had picked "Ask before opening a new site" moves to "Allow any site" once (picking it again sticks), and under full access raw `cdp` refuses nothing. The list of refused commands only protected the per-site permissions.
- Fewer model turns over the bridge: `navigate` and `actions` take `read` and return the page in the same call, `actions` learned `navigate` and `fill` steps, and `click`, `fill` and friends can name an element by what a person reads (`text`). A seven-field form went from 14 tool calls to 2.
- `type` inserts long text into a text field in one step instead of two debugger calls per character (2,000 characters: 1.5 s to 40 ms); Enter stays a key press.
- Production bundles are minified (whitespace and identifiers), which every panel benefits from when it parses `sidepanel.js`.
- Bridge site access defaults to "Allow any site": installs that never picked a mode stop asking before an agent opens a new site. `sitegeist ask` / `sitegeist yolo` switch modes.
- The native host starts its socket relay on the extension's hello instead of at launch, so a one-message `sendNativeMessage` lookup never opens a bridge socket.
- `navigate` gained `showTab` and `closeTab`; `switchToTab` no longer focuses the tab.
- Composer: ArrowUp in an empty composer recalls the last prompt; the model picker is a plain model-id button and the send button is an arrow (pi-web-ui `MessageEditor`/`AgentInterface`, see README). The provider/auth label was removed from the header.
- Browser sessions persist in `chrome.storage.local` (they and their groups survive extension reloads), grouping retries when Chromium refuses a tab edit, and the panel adopts the tab it opens on even when that is a New Tab page.
- Side panel is bound to a tab, not a window (Claude-in-Chrome model): each task lives on the tab its panel was opened on via `sidepanel.html?tabId=<tab>`, and the manifest declares no default panel, so a tab shows the panel only when a task owns it. Two tasks = two tabs, each with its own panel; put them in two windows to see both at once. The window-session lock and the "locked" landing page are gone; `src/utils/port.ts` is now lifecycle-only. While a task is mid-run its panel stays on the window's active tab so switching tabs doesn't tear the agent down.
- Removed upstream working notes from the repository root (`db.md`, `gmail.md`, `plan.md`).
- Manifest `key` is the private fork's CRX signing key (id `lnncppjiohlpejgcbdgoihplimdckddn`); the bridge's native messaging manifest allows that id.
- `typescript@^5.9.3` is a devDependency, so `tsc` no longer resolves to a global TypeScript 7.
- Side panel redesign: grayscale charts; dialogs are full-height sheets below 640px (mini-lit patch `patches/mini-lit-v0.2.1-sitegeist.patch`, applied by `scripts/setup-siblings.sh`).
- Settings is a drill-in list of sections (Providers, Custom providers, Skills, Bridge, Costs, Proxy, About) instead of a seven-tab strip that overflowed the panel; Esc goes back, then closes.
- Header: Sessions, chat title, New chat and an overflow menu (Share this tab, Record a skill, Download chat, Light/Dark/System theme, Settings); a Stop control stays visible while recording.
- Chat: per-message usage on hover, a finished thinking block reads Thinking, send/stop is the one filled composer control; Sessions sheet has a one-line total and icon actions.
- First run: the welcome screen carries a Connect a provider button (opens the Providers section) instead of a modal that always forced Settings open; the orb is grayscale.
- `sitegeist mcp` serves MCP 2026-07-28 next to the 2025-era revisions: `@modelcontextprotocol/server` 2.4 with `serveStdio`, one tool set and the same instructions for both. Claude Code 2.1.331 now connects on 2026-07-28; Codex 0.172.0 stays on 2025-06-18.
- "Ask before opening a new site": on a 2026-07-28 connection the question comes back as the tool call's own result (`input_required`) and the client's retry carries the answer, since the revision has no server-initiated elicitation. 2025-era clients get the same question as an elicitation, as before. `permission_request` events now name the waiting bridge request (`callId`). A client that cancels the question (`claude -p` does at once) is denied immediately.
- Connectors: the panel's MCP client is `@modelcontextprotocol/client` 2.4. It speaks 2026-07-28 to servers that offer it and falls back to initialize otherwise; a local server that exits on the version probe is started once more without it. Tool lists come in one call.
- Connector OAuth follows the 2026-07-28 rules: the redirect's `iss` is checked (RFC 9207) and a redirect from another authorization server is refused before the code is exchanged; tokens and client registrations are stored with the issuer that minted them; the authorization server found at login is kept for the code exchange (discovery state). Logins saved by earlier versions keep working without a new login.
- Connector tool results are checked against the tool's output schema. The browser build of the SDK validates without generating code, so the switch that turned validation off for the extension's CSP is gone.
- A connector that asks for input in the middle of a call (2026-07-28 `input_required`) fails that call with an error saying so; the side panel does not answer such questions.
- Dependencies at their latest releases, among them Biome 2.6.8, minimatch 11, pdfjs-dist 6.5.438, three 0.187, Tailwind 4.3.5 and Vite 8.3.8 (site). `@modelcontextprotocol/sdk` is replaced by `@modelcontextprotocol/client` (extension) and `@modelcontextprotocol/server` (CLI).
- Only the dev channel carries the reload script (`src/utils/live-reload.ts`, which connects to `ws://localhost:8765`, the `npm run dev` server, and reloads the extension on every rebuild). The production build, and so the store upload, leaves it out, so it opens no localhost socket and a dev rebuild never reloads the store copy.
- Each build carries only its own channel's entry of `src/channels.json` (`onlyThisChannel`): the production extension and CLI bundles hold no dev id, key, host name or group prefix, and the dev bundles none of production's.
- CLI README: the Claude Code on-demand example names its subagent `control-browser` (was `sitegeist-browser`).

### Fixed

- The dev CLI's hints name its own command: `status`, its usage errors, the error when no bridge runs, and its pi extension's approval and install hints said `sitegeist`, which acts on the production copy.
- A REPL `browserjs()` call whose page script did not run (Chrome returns `null` for code that does not parse, or the page navigated away) was reported as a success with a note; it is now an error.
- Cmd and Option shortcuts (Cmd+A, Cmd+Z, Option+Left and others) did nothing on macOS: synthetic key events skip Cocoa's key bindings. `press` and the REPL's native keys now send the editing command with the chord, and `nativePress` applies keys held with `nativeKeyDown`.
- A page `alert()`, `confirm()` or `prompt()` in an agent tab blocked every later script on it. Dialogs are now answered at once (accepted unless `handle_dialog` set otherwise), listed in the bridge result as `dialogs`, and logged to the console capture.
- A 4 fps GIF recording of an animating page got about 12 frames a second: Chrome keeps three screencast frames in flight unless told otherwise (`maxFramesInFlight: 1`, Chrome 154).
- Stopping a REPL script did nothing: Chrome never shipped `userScripts.terminate`, and it refuses `Runtime.terminateExecution` from extensions. A cancel now returns at once, and a tab the script still blocks is discarded and reloaded.
- Turning "Allow User Scripts" off while the browser runs broke every page script: `chrome.userScripts.execute` stays defined and throws. sitegeist now checks with `getScripts()` and falls back to the debugger path.
- An agent tab shown in a split view (Chrome 155) was rendered at the 1280x800 agent viewport and letterboxed; it now counts as on screen.
- Chrome's "Not secure" warning before plain http pages (HTTPS by default, Chrome 154) surfaced as `net::ERR_BLOCKED_BY_CLIENT`; navigate now says what happened.
- A debugger attach refused by enterprise policy (Chrome 155 to 157) names the policy instead of "Cannot attach".
- The agent viewport is cleared before the debugger detaches, and `minimum_chrome_version` is 154, where Chrome also drops it on detach.
- `sitegeist install` writes the native host manifest for Chrome for Testing, which reads its own folder since 146.
- A live view's init script runs again when a page is restored from the back/forward cache.
- `sitegeist update` usually answered `throttled`, so a release reached a running browser only after a restart. Chrome throttles `runtime.requestUpdateCheck` for 5 hours after any check that finds nothing, and the extension checked on its own at startup and every 30 minutes. It now asks Chrome only when the native host reports a newer version in `updates.xml` (on connect, and from `sitegeist update`), so a browser that was closed during a release also updates when it opens.
- `sitegeist install` writes Helium's external-install file when a release is published on the Mac, so a new Mac needs no `.crx` drag for Helium.
- A message with attachments never reached the model, words included: the message transformer dropped its role. It also counts as a user message now, so a chat that opens with an image gets saved.
- A large tool result froze the side panel: output marked as plain text went through language auto-detection, which runs every grammar over it. 60 KB took 30 s of main thread that every open panel shares. Plain text is no longer highlighted, and large code blocks are shown as they are.
- `browserjs()` code containing `$&` or `$1` (a regex replacement string, say) was corrupted on its way into the page: the code was passed as a replacement pattern.
- Debugger tools no longer fail with "Debugger is not attached" while DevTools is open on the tab: any other client on the tab was taken for our own attachment, so the extension never attached.
- Parallel tasks could lose their browser session: every panel and the service worker read and rewrote one table, so concurrent writers dropped each other's records and left tab groups orphaned. Writes now go through a Web Lock, a tab adopted in another context cannot come back with a stale write, and a tool call that changes nothing no longer rewrites the table and wakes the worker.
- Side panel: every streamed token saved the whole chat to IndexedDB, wrote `lastUsedModel` and re-rendered the app, although a token changes nothing that is stored. On a chat with 40 screenshots one reply cost 811 full-session writes and 3.6 s of blocking main-thread time in a 3.7 s stream; it now costs 3 writes and 13 ms. Saves happen on message boundaries and never overlap.
- Anthropic requests fail with 401 "CORS requests are not allowed for this Organization" for organizations that disallow browser access: a `declarativeNetRequest` rule removes the extension's `Origin` header from its own requests to `api.anthropic.com`, so they are not treated as CORS requests.
- Hidden agent tabs render at a fixed 1280x800 viewport (CDP device-metrics override, dropped while the user looks at the tab and restored when the agent acts on it again), so screenshot pixels, DOM coordinates and click coordinates are the same numbers in every window; models mixed the two scales on wide windows and clicked the wrong spots.
- `actions` spaces steps by `settleMs` (default 80 ms) so a keystroke after Enter is not lost while the app opens its text editor, and accepts `key`, `text`, `doubleClick`, `move`, `sleep` and mid-list `screenshot` steps.
- Screenshot coordinates: x/y for click, drag, hover and scroll are pixels of the tab's latest screenshot and are mapped to the page in the extension (models no longer multiply by a scale factor, which they got wrong); default screenshots are CSS-pixel scale up to 1280 px wide (the DPR was double-counted before).
- `drag` reports the held button on moves (`buttons: 1`) and moves in 12 steps, so pointer-driven canvas apps register the drag.
- Popups from `target=_blank` links (noopener, no `openerTabId`) are adopted via `webNavigation.onCreatedNavigationTarget`; the guard restores the tab the user was on right before the popup, and tabs Chrome drops into an agent's group become that agent's.
- `navigate` reports `loading: true` only when the wait timed out, not whenever subresources are still loading (models spent a turn waiting after every navigation).
- Screenshots of background tabs took 30 to 75 s and could stall the bridge: captures are now scaled inside the renderer (`clip.scale`) as JPEG with `optimizeForSpeed`, and bounded at 20 s with an actionable error. Bridge screenshots default to 1024 px JPEG.
- Empty tabs: tools no longer open an `about:blank` tab when a session has none (they tell the model to navigate first); the first `navigate` opens the tab straight on its URL, and `newTab` / `tabs.create` no longer load the URL twice. Abandoned bridge sessions have their blank tabs closed.
- Tab groups: a new session could take over another agent's group whose title matched (all `mcp` clients shared one group); groups now belong to one session, labels are made unique (`omp`, `omp 2`), stray tabs are regrouped, tabs in another window are moved to the group's window, and a group that refuses a tab is replaced instead of leaving the tab loose. A tab belongs to exactly one session.
- Disconnections: `sitegeist mcp` always uses a stable session key, so reconnects keep their tabs, and the CLI client retries a call once after an extension reload, service-worker restart or host respawn (waiting up to 40 s for the bridge to come back).
- Stale sessions: the session table (130+ dead records here) is pruned on worker start and every 5 minutes; idle abandoned agent groups are collapsed.
- Navigation: waits start at commit (a load still finishing from the previous page no longer satisfies them), hash and pushState navigations return immediately instead of waiting out the timeout, network errors are reported (`net::ERR_NAME_NOT_RESOLVED`), and results say `loading: true` when the page is still loading. Prerendered pages that swap tab ids keep their session.
- Side panel: clicking the toolbar icon on a tab that already shows a panel (including a running task's panel kept up on another tab) opens it instead of re-pointing it, which reloaded the panel and killed the running agent; opening the panel on a tab an external agent is driving no longer steals that tab; the busy state names the running task, so the right panel is kept up; re-opening a session no longer yanks the agent back to its home tab.
- Foreground guard: a link the user opens from a tab they are looking at is no longer pulled back out of view.
- Custom OpenAI-compatible providers (Local Studio, vLLM, SGLang) no longer send `max_tokens` (the dialog default of 8192 cut thinking models off mid-answer); discovery reads `max_model_len` as the context window. Requires pi-ai's new `compat.omitMaxTokens`.
- MCP token use: `read_page` and `find` return one line per element instead of pretty JSON (roughly a quarter of the tokens), `read_page` text defaults to 3000 characters, snapshots list in-viewport elements first so long pages are not cut above the fold, and tool descriptions spell out the tab-group workflow.
- The side panel no longer requires the "Allow User Scripts" toggle: page injection (`browserjs()`, overlay, element picker, image extraction) runs through `userScripts` when available and through the debugger's `Runtime.evaluate` otherwise, with a CDP-binding shim standing in for `chrome.runtime.sendMessage` (`src/browser/inject.ts`). `userScripts` moved to `optional_permissions`.
- Type errors in `CustomProviderEditDialog` (missing i18n keys) and `CustomProvidersTab` (`remove` shadowed `HTMLElement.remove`).
- Manifest: fixed extension `key` (stable id `lnncppjiohlpejgcbdgoihplimdckddn`), new permissions `tabGroups`, `nativeMessaging`, `alarms`.
- `sitegeist install` writes the native messaging manifest for Helium (`net.imput.helium`) on macOS.
- The welcome screen never rendered on a new chat: the message was appended without an agent event, so the message list kept its old empty array.
- Escape while the overflow menu is open closes the menu instead of also aborting a running agent.
- Dialog text without an explicit color was black in dark mode (dialogs mount on body, outside the themed app root); body now carries the theme colors. Destructive buttons are outlined with red text instead of filled red.
- `release-crx.sh` aborted silently on a clean checkout (a `[ ... ] && echo` in the version name returned 1 under `set -e`), so automatic releases stopped after the first; both scripts now log the failing line.
- The release job ran at launchd's Background priority (efficiency cores, throttled I/O), so a release that needed a dependency reinstall took over half an hour; it now runs at Standard priority.
- The bridge host died after `brew upgrade`: the launcher pinned Node's versioned Cellar path (`node@24/24.21.0_1`), which Homebrew deletes on the next revision. It now uses the stable `opt/` path; a launcher whose Node or script is missing counts as not installed, so `sitegeist mcp` rewrites it on start, and `sitegeist status` reports it. `sitegeist install` prints the `claude mcp add` command with absolute paths (GUI apps do not inherit the shell PATH).
- Ungrouping an agent's tab group, or a single tab in it, stuck: every reconcile (panel reopen, navigate, `tabs_context`, reconnect) put the tabs back, and the side panel re-adopted its tab on each load. A tab the user takes out of the group (Ungroup, dragged out, pinned) is now handed back for good: the session stops driving it, nothing regroups it, and only "Share this tab" gives it to the agent again. Sessions saved before the fix treat their open tabs as grouped, so tabs ungrouped earlier are not pulled back once.
- `sitegeist mcp` keyed its browser session on `CLAUDE_SESSION_ID`, which Claude Code never sets, so under Claude Code every server process got its own pid-based tab group. It now uses `CLAUDE_CODE_SESSION_ID`: a subagent that declares sitegeist inline (new process per run) keeps one tab group per chat. The CLI README documents that on-demand setup.
- ChatGPT/Codex model list kept retired and internal models and missed current ones: discovery dropped only `visibility: "hidden"`, which the backend never sends (it sends `list`, `hide`, `none`), and asked as client 0.154.0, so newer models were withheld. The list now matches Codex's own picker (`list` only, client 0.163.0, Codex's priority order with its default first); cached lists from the old rules are refetched at once, and a saved model the provider no longer lists falls back to the provider's default.
- Deleting, closing or ungrouping an agent's tab group while it was working brought a new group right back: the agent's next `navigate` found no tab and opened one in a fresh group. Removing the group mid-run (the agent used the browser in the last 2 minutes) now means "stop": the agent's next attempt to open a tab is refused once with a message telling it to end its turn and report. The agent closing its own last tab, a group removed while the agent is idle, and a new side panel message are unaffected.

### Removed

- The self-hosted channel: production comes from the Chrome Web Store only. Gone are `scripts/release-crx.sh`, `scripts/auto-release.sh` and `scripts/install-auto-release.sh` (the launchd release job), the CRX signing, `updates.xml` and the macOS policy profile in `pack-crx.mjs` (its store zip lives on as `scripts/pack-store.mjs`, which refuses any build that does not carry the store item's key), Helium's External Extensions file from `sitegeist install`, and the release the native host announced on connect. `sitegeist update` now asks each connected browser for one check of the extension's own update address (the Chrome Web Store's, for a copy installed from the store).
- Upstream update check (About tab and the disabled startup prompt against `sitegeist.ai/uploads/version.json`) and `UpdateNotificationDialog`: the fork's version numbers differ and its updates come from signed releases.

## [1.0.0] - 2026-03-15

### Added

- Capture an area: drag a rectangle on the page from the header menu and it joins your message as an image.
- The welcome screen suggests what fits the page (review this PR, summarize my inbox, proofread this doc), plus the site's skills.
- Right-click menu: "Ask Sitegeist about this page" and about a selection open a task with the question in the composer.
- Default skills for GitHub, Gmail, Google Docs and Slack.
- 1Password sign-in: `fill_login` for harnesses and the panel agent. The native host runs `op`, so 1Password asks for approval itself; the values go from the host through the service worker into the page and appear in no tool result, chat or storage, and an item only fills on the site it is saved for. Works per step (username page, password page, one-time code).
- Connectors: the panel agent can use MCP servers. Remote servers are added under Settings > Connectors (Streamable HTTP or SSE, with a token or OAuth). Local command servers run through the native host from `~/.config/sitegeist/connectors.json` (`sitegeist connectors add`, `sitegeist connectors import` copies them from Claude Code and Claude Desktop); the extension can only name one, so nothing a page or model says can start a program.
- Plugins: installing a Claude plugin folder adds its skills, commands (as saved prompts) and remote MCP servers. Local servers in a plugin are reported, not installed.
- Saved prompts: Settings > Prompts, inserted as text from the `/` menu.
- Skills that are not tied to a site (domain pattern `*`).
- Skills reach harnesses: `skills_list`, `skill_get`, `prompts_list`, `run_js` with `skill` to load a skill's helpers, and `navigate` says when a page has a skill. Recorded workflows used to work in the panel only.
- `read_console` and `read_network` for the panel agent, which only harnesses had.
- `scripts/e2e/`: the real extension in Chrome for Testing against a fake model server and the real bridge path, a session benchmark, and a screen renderer (`npm run test:e2e`).
- `list_connected_browsers` and `select_browser` for harnesses, `sitegeist browsers` and `SITEGEIST_BROWSER=<name>` on the CLI: with sitegeist in two browsers the newest used to win with no way to choose.
- `resize_window`: render a tab at a preset (mobile, tablet, desktop) or any size to test a layout.
- GIF recording: `gif_creator` for harnesses and the panel agent. It records hidden tabs from the compositor and draws the agent's clicks, drags and action labels plus a progress bar on top, encoded with `gifenc` in a worker so running tasks are not stalled.
- File uploads: `file_upload` and `upload_image` for harnesses, `upload_file` for the panel agent. Files go to a file input without the native picker (hidden inputs included) or to a page's drag and drop handlers, up to 25 MB per call, in chunks under the 1 MiB native messaging limit.
- Desktop notifications when a task finishes, fails, or needs you (Settings > Notifications, off until you turn it on, offered once after a long run), with a sound played from a new offscreen document. Clicking one opens the tab. Runs under 15 seconds and runs you are watching stay quiet. Harnesses get `notify_user`. `notifications` is an optional permission so that updating does not disable the extension.
- Browser-based OAuth login for Anthropic (Claude Pro/Max), OpenAI Codex (ChatGPT Plus/Pro), GitHub Copilot, and Google Gemini CLI
- Combined "API Keys & OAuth" settings tab with subscription login and API key entry
- Welcome setup dialog on first launch when no providers are configured
- Auto-select default model for the first provider with a key
- Provider and auth type indicator in the header bar
- Image extraction tool (`extract_image`) with selector and screenshot modes
- Subsequence-based fuzzy search in the model selector
- CORS proxy warning in OAuth sections (orange when enabled, red when disabled)
- GitHub Actions workflow for tagged releases
- `release.sh` script for version bumping and tagged releases

### Changed

- `find` works from what you would call an element ("search bar", "login button"): role words, common synonyms and phrases are understood instead of plain substring matches.
- Full access: a browser that had picked "Ask before opening a new site" moves to "Allow any site" once (picking it again sticks), and under full access raw `cdp` refuses nothing. The list of refused commands only protected the per-site permissions.
- Fewer model turns over the bridge: `navigate` and `actions` take `read` and return the page in the same call, `actions` learned `navigate` and `fill` steps, and `click`, `fill` and friends can name an element by what a person reads (`text`). A seven-field form went from 14 tool calls to 2.
- `type` inserts long text into a text field in one step instead of two debugger calls per character (2,000 characters: 1.5 s to 40 ms); Enter stays a key press.
- Production bundles are minified (whitespace and identifiers), which every panel benefits from when it parses `sidepanel.js`.
- Default model changed to `claude-sonnet-4-6` with `medium` thinking level
- CORS proxy enabled by default
- Model selector only shows models from providers with configured keys
- API key prompt dialog now shows both OAuth login and API key entry for supported providers
- Tool execution set to sequential mode (parallel caused rendering issues in sidebar)
- Site converted to static (removed backend, admin, waitlist signups)
- Download links point to GitHub Releases
- License changed from MIT to AGPL-3.0

### Fixed

- A message with attachments never reached the model, words included: the message transformer dropped its role. It also counts as a user message now, so a chat that opens with an image gets saved.
- A large tool result froze the side panel: output marked as plain text went through language auto-detection, which runs every grammar over it. 60 KB took 30 s of main thread that every open panel shares. Plain text is no longer highlighted, and large code blocks are shown as they are.
- `browserjs()` code containing `$&` or `$1` (a regex replacement string, say) was corrupted on its way into the page: the code was passed as a replacement pattern.
- Debugger tools no longer fail with "Debugger is not attached" while DevTools is open on the tab: any other client on the tab was taken for our own attachment, so the extension never attached.
- Settings dialog tabs not responding to clicks (upstream `pi-web-ui` built with `tsgo` broke Lit decorator reactivity)
- CORS proxy toggle not updating (same root cause)
- Proxy not applied to API requests (esbuild bundled duplicate `streamSimple` references, breaking identity check)
- Model selector button not updating after picking a model (added `state_change` event to Agent)
- Duplicate tool component rendering during streaming (cleared streaming container on `message_end`)
- Screenshot tool capturing sidepanel instead of the webpage
