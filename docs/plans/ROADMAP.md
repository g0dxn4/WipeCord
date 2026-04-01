# Roadmap

## Phase 1: Core Engine (MVP)

- [ ] Project scaffold (monorepo, TypeScript, ESLint, Prettier)
- [ ] Discord API client (fetch-based, user token auth)
- [ ] Token validation
- [ ] Rate limiter (token bucket + safety layer + backoff)
- [ ] Discord data export parser (ZIP/JSON)
- [ ] Live channel scanner (API-based)
- [ ] Filter engine (date range, server, channel, content)
- [ ] Dry run / preview mode
- [ ] Wiper engine (orchestrator with pause/resume/abort)
- [ ] Progress event system (typed EventEmitter)
- [ ] State persistence (save/resume on interruption)
- [ ] Message archiving before deletion
- [ ] Unit tests for all core modules

## Phase 2: CLI

- [ ] CLI scaffold (Commander.js)
- [ ] `wipecord auth` command
- [ ] `wipecord scan` command
- [ ] `wipecord wipe` command (interactive wizard + flags)
- [ ] `wipecord cleanup` command
- [ ] Terminal progress bars (Ora + cli-progress)
- [ ] Table formatting (Chalk)
- [ ] Interactive prompts (Inquirer)
- [ ] JSON output mode for scripting
- [ ] Config file management (`~/.wipecord/`)

## Phase 3: Web UI

- [ ] Vite + React scaffold
- [ ] Tailwind CSS + shadcn/ui setup
- [ ] ASF Brutalist Glassmorphic design tokens
- [ ] Zustand stores (auth, selection, wipe, settings)
- [ ] Setup page (token input, export upload)
- [ ] Select page (server/channel/DM tree with checkboxes)
- [ ] Filter page (date range picker, keyword filters)
- [ ] Preview page (dry run results, message samples)
- [ ] Wipe page (progress bar, ETA, activity log, pause/resume)
- [ ] Complete page (summary stats)
- [ ] Core adapter (Web Worker bridge)

## Phase 4: Desktop (Electron)

- [ ] Electron scaffold
- [ ] Main process + preload script
- [ ] IPC handlers for core operations
- [ ] Core adapter (Electron IPC bridge)
- [ ] electron-builder config (Windows/macOS/Linux)
- [ ] Auto-updater setup

## Phase 5: Polish

- [ ] Component tests (Testing Library)
- [ ] E2E tests for CLI
- [ ] README with screenshots
- [ ] GitHub Actions CI (lint, typecheck, test, build)
- [ ] Husky pre-commit hooks
- [ ] Release workflow (GitHub Releases)

## Future Ideas

- **Reaction deletion** — Remove your reactions from messages
- **Attachment-only mode** — Delete only messages with attachments (images, files)
- **Scheduled wipes** — Auto-delete messages older than X days on a schedule
- **Multiple accounts** — Support managing several Discord tokens
- **Search within archive** — Browse previously archived messages
- **Statistics dashboard** — Charts showing messages per server/channel/time
- **Discord bot companion** — Bot that can bulk-delete in servers where user has manage_messages permission (official API, no self-bot risk)
- **Export format options** — Archive to CSV, HTML, or Markdown in addition to JSON
- **Selective undo** — If archived, re-post deleted messages (risky, but possible)
- **Proxy/VPN integration** — Route API calls through rotating proxies for extra safety
