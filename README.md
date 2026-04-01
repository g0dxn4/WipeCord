# WipeCord

**Delete your Discord messages.** Exercise your right to data erasure under GDPR, LFPDPPP, and other privacy regulations.

Discord doesn't let you bulk-delete your own messages. WipeCord does.

## Features

- **Three interfaces** — CLI, desktop app (Electron), and web UI
- **Data export support** — Parse your Discord data package for complete message discovery
- **Live scanning** — Or scan channels directly via Discord's API
- **Smart filters** — By server, channel, DM, date range, or content
- **Dry run** — Preview exactly what will be deleted before committing
- **Safe rate limiting** — Conservative delays with jitter to protect your account
- **Save & resume** — Interrupted? Pick up where you left off
- **Message archiving** — Keep local backups of deleted messages
- **Progress tracking** — Real-time progress bars, ETA, and activity logs

## Quick Start

### CLI

```bash
git clone https://github.com/yourusername/WipeCord.git
cd WipeCord
pnpm install && pnpm build:cli

wipecord auth                    # Store your Discord token
wipecord scan                    # See your servers and channels
wipecord wipe --dry-run          # Preview (nothing deleted)
wipecord wipe --confirm          # Delete for real
```

### Desktop App

```bash
pnpm install && pnpm dev:desktop
```

### Web UI

```bash
pnpm install && pnpm dev:web
# Open http://localhost:5173
```

## How It Works

1. **Authenticate** — Provide your Discord user token
2. **Discover** — Parse your data export or scan channels via API
3. **Filter** — Select servers, channels, date ranges
4. **Preview** — Dry run shows message count and samples
5. **Archive** — Optionally save messages locally before deletion
6. **Delete** — Messages are removed one by one with rate-limit-safe timing
7. **Resume** — If interrupted, pick up where you left off

## Using Your Discord Data Export

For the most complete message discovery (recommended):

1. Discord > Settings > Data & Privacy > Request All of My Data
2. Wait for the email (1-30 days)
3. Download the ZIP
4. `wipecord wipe --export ~/discord-data.zip`

See [Data Export Guide](docs/guides/DATA_EXPORT.md) for details.

## Documentation

| Doc                                                 | Description                     |
| --------------------------------------------------- | ------------------------------- |
| [Setup](docs/guides/SETUP.md)                       | Installation and configuration  |
| [Quick Start](docs/guides/QUICKSTART.md)            | Get deleting in 5 minutes       |
| [CLI Reference](docs/reference/CLI.md)              | All commands and flags          |
| [Architecture](docs/architecture/OVERVIEW.md)       | System design and decisions     |
| [Rate Limiting](docs/architecture/RATE_LIMITING.md) | How your account stays safe     |
| [Security](docs/SECURITY.md)                        | Token handling and threat model |
| [Privacy](docs/PRIVACY.md)                          | What data WipeCord touches      |
| [Legal](docs/LEGAL.md)                              | GDPR, LFPDPPP, and your rights  |

## Tech Stack

TypeScript monorepo: shared core + CLI (Commander.js) + Web UI (React, Vite, Tailwind, shadcn/ui) + Desktop (Electron).

## Disclaimer

WipeCord uses Discord's unofficial user API. While it exists to help you exercise your legal right to delete your own data, automated use of user accounts is against Discord's Terms of Service. Use at your own risk. WipeCord's conservative rate limiting is designed to minimize any impact.

**WipeCord only deletes YOUR messages. It cannot delete other users' messages.**

## License

MIT
