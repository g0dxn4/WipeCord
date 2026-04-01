# Setup & Installation

## Prerequisites

- **Node.js 22+** — [Download](https://nodejs.org/)
- **pnpm 10+** — `npm install -g pnpm`

## Install from Source

```bash
git clone https://github.com/yourusername/WipeCord.git
cd WipeCord
pnpm install
```

## CLI Setup

```bash
# Build the CLI
pnpm build:cli

# Link globally (optional)
cd packages/cli && pnpm link --global

# Verify
wipecord --version
```

### Store Your Token

```bash
wipecord auth
# Paste your Discord token when prompted
# Token is stored in ~/.wipecord/config.json (0600 permissions)
```

## Web UI Setup

```bash
# Start development server
pnpm dev:web

# Opens at http://localhost:5173
```

## Desktop App Setup

```bash
# Development mode
pnpm dev:desktop

# Build distributable
pnpm build:desktop
# Output: packages/desktop/dist/
```

## Getting Your Discord Token

1. Open Discord in your browser (discord.com/app)
2. Open Developer Tools (`F12` or `Ctrl+Shift+I`)
3. Go to the **Network** tab
4. Type anything in a channel or trigger any Discord action
5. Click any request to `discord.com/api`
6. In the **Headers** tab, find `Authorization` — that's your token

**Keep your token secret.** Anyone with your token has full access to your Discord account.

## Getting Your Discord Data Export

1. Open Discord > **Settings** > **Data & Privacy**
2. Scroll to **Request All of My Data**
3. Click **Request Data**
4. Wait for Discord's email (can take up to 30 days, usually 1-3 days)
5. Download the ZIP file
6. Use it with WipeCord for the most complete message discovery

## Configuration

WipeCord can be configured via `~/.wipecord/config.json`:

```json
{
  "token": "your-discord-token",
  "rateLimit": {
    "baseDelay": 1000,
    "jitter": true,
    "maxDeletesPerMinute": 30
  },
  "archive": {
    "enabled": true,
    "directory": "~/.wipecord/archives"
  }
}
```

See [Configuration Reference](../reference/CONFIG.md) for all options.
