# WipeCord

> **Discord Message Deletion Tool** — Exercise your right to delete your own data.

WipeCord helps users delete their own Discord messages from servers, channels, and DMs. Discord does not provide bulk message deletion for user accounts despite requirements under GDPR (EU), LFPDPPP (Mexico), and other privacy regulations. WipeCord fills that gap.

## Core Values

- **Privacy > Convenience** — User tokens never leave the local machine, never stored in plaintext
- **Safety > Speed** — Conservative rate limiting protects user accounts from flags/bans
- **Transparency > Magic** — Users see exactly what will be deleted before it happens (dry run)
- **Completeness > Partial** — Data package parsing ensures no messages are missed

## Tech Stack

| Component        | Technology                            |
| ---------------- | ------------------------------------- |
| Language         | TypeScript 5.8+ (strict mode)         |
| Runtime          | Node.js 22+                           |
| Package Manager  | pnpm 10+ with workspaces              |
| Core HTTP        | Native fetch (undici)                 |
| CLI              | Commander.js + Inquirer + Ora + Chalk |
| Web UI           | React 19 + Vite 7                     |
| Styling          | Tailwind CSS 4 + shadcn/ui            |
| State Management | Zustand                               |
| Desktop          | Electron 35                           |
| Validation       | Zod 4                                 |
| Testing          | Vitest + Testing Library              |
| Linting          | ESLint 9 (flat config) + Prettier     |
| Logging          | Pino                                  |

## Project Structure

```
WipeCord/
├── packages/
│   ├── core/                  # Shared business logic (environment-agnostic)
│   │   ├── src/
│   │   │   ├── api/           # Discord user API client (fetch-based)
│   │   │   ├── auth/          # Token validation
│   │   │   ├── engine/        # Wiper orchestrator, scanner, filters, dry-run, progress
│   │   │   ├── export-parser/ # Discord data export ZIP/JSON parser
│   │   │   ├── rate-limit/    # Token bucket, backoff, safety delays
│   │   │   ├── types/         # Discord types, config schemas, event types
│   │   │   └── utils/         # Logger (pino), retry, sleep
│   │   └── package.json
│   │
│   ├── cli/                   # CLI interface
│   │   ├── src/
│   │   │   ├── commands/      # wipe, scan, export, auth commands
│   │   │   ├── config/        # Token persistence (~/.wipecord/)
│   │   │   └── ui/            # Terminal prompts, progress bars, formatting
│   │   └── package.json
│   │
│   ├── web/                   # Web UI (React, also used by Electron)
│   │   ├── src/
│   │   │   ├── components/    # UI components (auth, scanner, filters, progress)
│   │   │   ├── pages/         # Wizard steps (Setup, Select, Filter, Preview, Wipe, Complete)
│   │   │   ├── stores/        # Zustand stores (auth, selection, wipe, settings)
│   │   │   ├── hooks/         # useWiper, useDiscord, useProgress
│   │   │   └── lib/           # Core adapter (Web Worker / Electron IPC bridge)
│   │   └── package.json
│   │
│   └── desktop/               # Electron wrapper
│       ├── src/
│       │   ├── main.ts        # Electron main process
│       │   ├── preload.ts     # Context bridge
│       │   └── ipc/           # IPC handlers for core operations
│       └── package.json
│
├── docs/                      # Documentation
├── CLAUDE.md                  # This file
├── package.json               # Root workspace config
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

## Package Dependency Graph

```
@wipecord/core     → (no internal deps)
@wipecord/cli      → @wipecord/core
@wipecord/web      → @wipecord/core
@wipecord/desktop  → @wipecord/core, @wipecord/web
```

## Architecture Decisions

### Why Electron (not Tauri)

WipeCord's core logic is pure TypeScript/Node.js (HTTP calls, JSON parsing). Electron lets the desktop app share the exact same Node.js runtime as the CLI — the core package runs natively in both without FFI bridges. Tauri would require duplicating logic in Rust or running a sidecar Node process.

### Two Scanning Modes

1. **Export mode** — Parses the Discord data export ZIP (Settings > Privacy > Request All Data). Extracts message IDs from `messages/` directory JSON files. Zero API calls for discovery. More complete.
2. **Live mode** — Uses Discord search API to find messages channel by channel. Slower, requires API calls, but doesn't need a data export.

### Rate Limiting Strategy

Discord's user API is unofficial. Conservative approach to protect accounts:

| Parameter                    | Value                                       |
| ---------------------------- | ------------------------------------------- |
| Base delay between deletions | 1000ms (configurable)                       |
| Random jitter                | 200-800ms                                   |
| Burst limit                  | 5 deletions, then 3s pause                  |
| On 429 response              | Read `Retry-After` header, wait + 1s buffer |
| Repeated 429s                | Exponential backoff: 5s, 10s, 20s, 40s...   |
| On 403/401                   | Stop immediately, report error              |
| Per-channel cooldown         | 2s after switching channels                 |
| Max deletions/minute         | ~30 (configurable down, not up)             |

### Event-Driven Progress

The core `Wiper` class extends `EventEmitter` with typed events: `progress`, `deleted`, `error`, `rate-limited`, `paused`, `resumed`, `complete`. All three interfaces (CLI, web, desktop) subscribe to these events for their respective UIs.

### State Persistence (Save/Resume)

Deletion state is checkpointed to disk. If interrupted (crash, user stop, network loss), WipeCord can resume from where it left off. State includes: which messages were already deleted, current position in queue, filter config.

### Message Archiving

Before deleting, messages are archived to a local JSON file. Users get receipts of what was deleted — important for legal/compliance proof.

### Web/Desktop Core Adapter

The web UI uses a bridge pattern (`lib/core-adapter.ts`):

- **Standalone web**: Core runs in a Web Worker (note: CORS limits direct Discord API calls — export-only mode or requires proxy)
- **Electron**: Core runs in main process via IPC (`window.wipecord.*`)

Detection is automatic via `window.wipecord` existence check.

## Development Conventions

### Code Style

- **Strict TypeScript** — `strict: true`, `noUnusedLocals`, `noUncheckedIndexedAccess`
- **ESLint 9** flat config + Prettier
- **Conventional Commits** — `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`
- **PascalCase** React components, **kebab-case** file names
- **Function syntax** React components (`function Component()` not `const Component = () =>`)
- **`@/` path alias** for imports in web package

### Don'ts

- No `as any` — use proper types or Zod inference
- No Framer Motion — use CSS transitions/animations
- No heavy scroll animations
- No storing tokens in localStorage or plaintext on disk
- No rate limit values configurable above the safety maximums
- Do not use discord.js — raw fetch calls only (smaller footprint, user token compatible)

### Testing

- **Vitest** for unit and integration tests
- **Testing Library** for React component tests
- Tests mirror source structure in `__tests__/` directories
- Mock `fetch` for API client tests — never hit real Discord API in tests

## Design System

**ASF Brutalist Glassmorphic** — consistent with Subby, Docket, and other ASF projects:

- **Fonts**: Space Grotesk (headings), Outfit (body), Space Mono (code/numbers)
- **Theme**: Dark-first with glass card patterns
- **Borders**: Sharp radius (0px) for buttons, harsh borders
- **Grid**: Subtle dot/grid backgrounds
- **Colors**: ASF dark palette tokens

## Key Files

| File                                        | Purpose                                |
| ------------------------------------------- | -------------------------------------- |
| `packages/core/src/engine/wiper.ts`         | Central deletion orchestrator          |
| `packages/core/src/rate-limit/limiter.ts`   | Safety-critical rate limiter           |
| `packages/core/src/api/client.ts`           | Discord user API client                |
| `packages/core/src/export-parser/parser.ts` | Discord data export parser             |
| `packages/web/src/lib/core-adapter.ts`      | Web Worker / Electron IPC bridge       |
| `packages/cli/src/commands/wipe.ts`         | CLI wipe command (interactive + flags) |

## Common Tasks

### Add a new filter type

1. Add type to `packages/core/src/types/config.ts`
2. Implement filter logic in `packages/core/src/engine/filter.ts`
3. Add CLI flag in `packages/cli/src/commands/wipe.ts`
4. Add UI control in `packages/web/src/components/filters/FilterPanel.tsx`

### Add a new CLI command

1. Create command file in `packages/cli/src/commands/`
2. Register in `packages/cli/src/index.ts` with Commander
3. Add interactive prompts in `packages/cli/src/ui/prompts.ts`

### Modify rate limiting

1. All rate limit logic lives in `packages/core/src/rate-limit/`
2. `limiter.ts` — token bucket + Discord header parsing
3. `backoff.ts` — exponential backoff with jitter
4. `safety.ts` — conservative delay strategy, `acquireSlot()` entry point
5. **Never increase max deletions/minute above 30**

## Running

```bash
# Install dependencies
pnpm install

# Development
pnpm dev:cli          # CLI in dev mode
pnpm dev:web          # Web UI dev server
pnpm dev:desktop      # Electron dev mode

# Build
pnpm build            # Build all packages
pnpm build:core       # Build core only
pnpm build:cli        # Build CLI only
pnpm build:web        # Build web UI only
pnpm build:desktop    # Build Electron app

# Test
pnpm test             # Run all tests
pnpm test:core        # Test core package
pnpm test:web         # Test web components

# Lint
pnpm lint             # ESLint + Prettier check
pnpm lint:fix         # Auto-fix
pnpm typecheck        # TypeScript type checking
```

## Legal Context

WipeCord exists to help users exercise their legal right to data deletion:

- **GDPR** (EU) — Article 17: Right to Erasure
- **LFPDPPP** (Mexico) — Right to cancellation of personal data
- **CCPA** (California) — Right to deletion

Discord's user API for message deletion is unofficial. Users accept the risk of using self-bot API calls. WipeCord minimizes risk through conservative rate limiting and human-like timing patterns.
