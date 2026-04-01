# Architecture Overview

## System Design

WipeCord is a monorepo with four packages sharing a common core:

```
┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐
│   CLI       │  │   Web UI    │  │   Desktop (Electron) │
│  Commander  │  │  React+Vite │  │  Electron + Web UI   │
└──────┬──────┘  └──────┬──────┘  └──────────┬───────────┘
       │                │                     │
       │         ┌──────┴──────┐              │
       │         │ Web Worker  │    ┌─────────┴─────────┐
       │         │ or IPC      │    │ Main Process      │
       │         └──────┬──────┘    │ (Node.js runtime) │
       │                │           └─────────┬─────────┘
       ▼                ▼                     ▼
  ┌───────────────────────────────────────────────┐
  │               @wipecord/core                  │
  │                                               │
  │  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
  │  │ Wiper    │  │ Export   │  │ API Client │  │
  │  │ Engine   │  │ Parser   │  │ (fetch)    │  │
  │  └────┬─────┘  └──────────┘  └─────┬──────┘  │
  │       │                            │          │
  │  ┌────┴─────────────────────┐      │          │
  │  │ Rate Limiter + Safety    │◄─────┘          │
  │  └──────────────────────────┘                 │
  └───────────────────────────────────────────────┘
                       │
                       ▼ HTTPS
              ┌─────────────────┐
              │   Discord API   │
              │ discord.com/api │
              └─────────────────┘
```

## Core Package (`@wipecord/core`)

The core is environment-agnostic — it uses `fetch` (available in Node.js 22+ and browsers) and communicates via EventEmitter.

### Components

**API Client** (`api/client.ts`)

- Wraps all Discord user API HTTP calls
- Methods: `getMe()`, `getGuilds()`, `getChannels()`, `getDMChannels()`, `getMessages()`, `deleteMessage()`
- Every request goes through the rate limiter

**Rate Limiter** (`rate-limit/`)

- Token bucket algorithm respecting Discord's per-route limits
- Parses `X-RateLimit-*` headers from every response
- Exponential backoff with jitter on 429 responses
- Safety layer adds human-like random delays
- Single entry point: `acquireSlot()` — blocks until safe to proceed

**Export Parser** (`export-parser/`)

- Reads Discord data export ZIP files
- Walks `messages/` directory structure
- Maps channel IDs to names via `index.json`
- Extracts message IDs, timestamps, and content
- Streams large ZIPs incrementally

**Wiper Engine** (`engine/`)

- `wiper.ts` — Orchestrator: scan > filter > dry-run > delete loop
- `scanner.ts` — Live API scanning (discovers messages via search)
- `filter.ts` — Applies date range, server, channel, keyword filters
- `dry-run.ts` — Collects messages without deleting, returns preview
- `progress.ts` — Typed EventEmitter for progress tracking

### Event System

```typescript
interface WiperEvents {
  'scan:start': { mode: 'export' | 'live' };
  'scan:progress': { found: number; channel: string };
  'scan:complete': { totalMessages: number; channels: number };
  'delete:start': { total: number };
  'delete:progress': { deleted: number; total: number; current: MessageInfo };
  'delete:error': { messageId: string; error: string };
  'rate-limited': { retryAfter: number };
  paused: {};
  resumed: {};
  complete: { deleted: number; failed: number; elapsed: number };
}
```

All three interfaces subscribe to these events and render them appropriately (progress bar, live log, etc.).

## Deletion Flow

```
1. Authenticate     → Validate token with GET /users/@me
2. Discover         → Parse data export OR scan channels via API
3. Filter           → Apply date range, server, channel filters
4. Preview          → Dry run: count messages, show samples
5. User confirms    → "Delete 1,234 messages? [y/N]"
6. Archive          → Save messages to local JSON (if enabled)
7. Delete loop      → For each message:
                       a. acquireSlot() — wait for rate limiter
                       b. DELETE /channels/{id}/messages/{id}
                       c. Emit progress event
                       d. Checkpoint state (for resume)
8. Complete         → Emit summary, clean up state
```

## State Persistence (Resume)

During deletion, state is checkpointed to `~/.wipecord/state/`:

```json
{
  "sessionId": "abc123",
  "startedAt": "2024-01-15T10:00:00Z",
  "filter": { ... },
  "queue": ["msg1", "msg2", ...],
  "completed": ["msg0"],
  "failed": [],
  "position": 1
}
```

On restart, WipeCord detects an incomplete session and offers to resume.

## Web/Desktop Adapter

The web UI needs to run the core library, but the execution context differs:

| Mode           | Core runs in           | Communication               |
| -------------- | ---------------------- | --------------------------- |
| Standalone web | Web Worker             | `postMessage` / `onmessage` |
| Electron       | Main process (Node.js) | IPC via `contextBridge`     |

`lib/core-adapter.ts` abstracts this — React components call the same hooks regardless of mode. Detection: `typeof window.wipecord !== 'undefined'` means Electron.

**CORS note:** In standalone web mode, the browser cannot call Discord's API directly (CORS). This mode is limited to data-export-only scanning. For full functionality, use the desktop app or CLI.
