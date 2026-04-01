# Core Engine

## Wiper Class

The `Wiper` is the central orchestrator. It coordinates scanning, filtering, and deletion.

```typescript
class Wiper extends EventEmitter {
  constructor(config: WiperConfig);

  // Discovery
  async scan(): Promise<ScanResult>;
  async scanFromExport(zipPath: string): Promise<ScanResult>;

  // Execution
  async execute(): Promise<WipeResult>;

  // Control
  pause(): void;
  resume(): void;
  abort(): void;

  // State
  get state(): WiperState; // 'idle' | 'scanning' | 'previewing' | 'wiping' | 'paused' | 'complete'
  get progress(): WipeProgress;
}
```

### Lifecycle

```
idle → scanning → previewing → wiping → complete
                                 ↕
                              paused
```

- `scan()` or `scanFromExport()` transitions from `idle` to `scanning`
- Scanning emits progress events as channels are discovered
- After scanning, the wiper holds a filtered message queue
- `execute()` starts the delete loop
- `pause()` / `resume()` control the loop
- `abort()` cancels and cleans up

### Configuration

```typescript
interface WiperConfig {
  token: string;
  filters: FilterOptions;
  rateLimit: RateLimitConfig;
  archive: ArchiveConfig;
  resume?: ResumeState; // If resuming a previous session
}

interface FilterOptions {
  servers?: string[]; // Server names or IDs
  channels?: string[]; // Channel names or IDs
  dms?: string[]; // DM usernames or IDs
  before?: Date;
  after?: Date;
  contains?: string; // Content substring filter
}
```

## Scanner

Two implementations behind one interface:

### Export Scanner

Parses the Discord data export ZIP:

1. Open ZIP, locate `messages/index.json`
2. Read channel ID → name mapping
3. For each channel directory, read `messages.json`
4. Extract message objects, filter by author (should be the user)
5. Return structured list of `{ channelId, channelName, messageId, timestamp, content }`

### Live Scanner

Uses Discord's search API:

1. Fetch user's guilds via `GET /users/@me/guilds`
2. For each guild, fetch channels via `GET /guilds/{id}/channels`
3. For each channel, search messages by author: `GET /channels/{id}/messages/search?author_id={userId}`
4. Paginate through results (25 per page)
5. Also fetch DM channels via `GET /users/@me/channels`
6. Search each DM channel the same way

The live scanner is rate-limited at every step.

## Filter Engine

Filters are applied after scanning, before deletion:

```typescript
function applyFilters(messages: ScannedMessage[], filters: FilterOptions): ScannedMessage[] {
  // Chain: server filter → channel filter → DM filter → date filter → content filter
}
```

Filters are composable — each one narrows the set. All filters are optional; with no filters, all discovered messages are included.

## Delete Loop

The inner deletion loop (simplified):

```
for each message in queue:
  if aborted: break
  if paused: await resumeSignal

  await rateLimiter.acquireSlot()

  if archiveEnabled:
    appendToArchive(message)

  response = await discordClient.deleteMessage(channelId, messageId)

  if response.ok:
    emit('delete:progress', ...)
    checkpoint()
  else if response.status === 429:
    emit('rate-limited', ...)
    await rateLimiter.handleRateLimit(response)
    retry this message
  else if response.status === 404:
    skip (message already deleted)
  else:
    emit('delete:error', ...)
    record failure
```

### Error Handling

| HTTP Status | Action                                            |
| ----------- | ------------------------------------------------- |
| 200/204     | Success — message deleted                         |
| 404         | Message already deleted — skip silently           |
| 429         | Rate limited — read `Retry-After`, backoff, retry |
| 401         | Token invalid/expired — stop immediately          |
| 403         | No permission — skip message, log warning         |
| 5xx         | Server error — retry with backoff (max 3 retries) |

## Progress Tracking

Progress is calculated as:

```typescript
interface WipeProgress {
  deleted: number;
  failed: number;
  skipped: number;
  total: number;
  percent: number; // deleted / total * 100
  currentChannel: string;
  currentMessage: MessageInfo;
  elapsed: number; // milliseconds
  estimatedRemaining: number; // based on rolling average
  rate: number; // messages per minute (rolling 20-op average)
}
```

The rolling average for ETA calculation uses the last 20 deletion timings, which accounts for variable rate limiting.
