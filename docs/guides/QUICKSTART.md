# Quick Start

Delete your Discord messages in 5 minutes.

## Option A: CLI (Fastest)

```bash
# 1. Set up your token
wipecord auth

# 2. See what you have
wipecord scan
# Lists all your servers, channels, and DMs

# 3. Preview what will be deleted (dry run)
wipecord wipe --server "My Server" --dry-run
# Shows message count and samples — nothing is deleted yet

# 4. Delete for real
wipecord wipe --server "My Server" --confirm
# Deletes messages one by one with progress bar
```

### Common CLI Examples

```bash
# Delete all messages in a specific channel
wipecord wipe --channel "general" --server "My Server"

# Delete DMs with a specific user
wipecord wipe --dm @username

# Delete messages older than a date
wipecord wipe --server "My Server" --before 2024-01-01

# Delete messages in a date range
wipecord wipe --server "My Server" --after 2023-01-01 --before 2024-01-01

# Use your Discord data export for faster scanning
wipecord wipe --export ~/Downloads/discord-data.zip --all

# Interactive mode (step-by-step wizard)
wipecord wipe
```

## Option B: Desktop / Web UI

1. Launch the app (desktop) or open `http://localhost:5173` (web dev server)
2. **Setup** — Paste your Discord token, optionally upload your data export ZIP
3. **Select** — Check the servers, channels, or DMs you want to clean
4. **Filter** — Set date range or other filters
5. **Preview** — Review the dry run results (message count, samples)
6. **Wipe** — Hit the button and watch the progress bar
7. **Complete** — Review the summary

## Tips

- **Always do a dry run first** — see what will be deleted before committing
- **Enable archiving** — keep a local backup of deleted messages
- **Start small** — try one channel first to verify everything works
- **Use the data export** — it's more complete than live scanning and doesn't use API calls for discovery
- **Be patient** — rate limiting means ~30 messages/minute to keep your account safe
