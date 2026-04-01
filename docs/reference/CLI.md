# CLI Reference

## Installation

```bash
pnpm build:cli
cd packages/cli && pnpm link --global
```

## Commands

### `wipecord auth`

Store and verify your Discord token.

```bash
wipecord auth              # Interactive token input
wipecord auth --verify     # Verify stored token is still valid
wipecord auth --clear      # Remove stored token
```

### `wipecord scan`

Discover your messages across Discord.

```bash
wipecord scan                              # Scan all servers and DMs via API
wipecord scan --export ~/data.zip          # Scan from data export
wipecord scan --server "Server Name"       # Scan specific server only
wipecord scan --dms                        # Scan DMs only
```

**Output:** Table of servers/channels with message counts.

### `wipecord wipe`

Delete messages. Without flags, launches interactive wizard.

```bash
wipecord wipe                              # Interactive wizard
wipecord wipe --server "My Server"         # All messages in a server
wipecord wipe --channel "general"          # Specific channel
wipecord wipe --dm @username               # Specific DM
wipecord wipe --all                        # Everything (requires --confirm)
```

**Filters:**

```bash
--before <date>        # Messages before date (YYYY-MM-DD)
--after <date>         # Messages after date (YYYY-MM-DD)
--contains <text>      # Messages containing text
```

**Modes:**

```bash
--dry-run              # Preview only, don't delete
--confirm              # Skip confirmation prompt
--export <path>        # Use data export for message discovery
--resume               # Resume interrupted session
```

**Rate limiting:**

```bash
--delay <ms>           # Base delay between deletions (min: 1000)
--max-rate <n>         # Max deletions per minute (max: 30)
```

**Output:**

```bash
--json                 # Output as JSON (for scripting)
--quiet                # Minimal output
--verbose              # Show each deletion
```

### `wipecord cleanup`

Remove WipeCord's local data.

```bash
wipecord cleanup                  # Interactive: choose what to remove
wipecord cleanup --all            # Remove everything (~/.wipecord/)
wipecord cleanup --state          # Remove resume state only
wipecord cleanup --archives       # Remove message archives only
wipecord cleanup --config         # Remove config (including token)
```

## Global Flags

```bash
--help, -h             # Show help
--version, -V          # Show version
--no-color             # Disable colored output
--config <path>        # Custom config file path
```

## Interactive Wizard

When `wipecord wipe` is run without flags, it launches a step-by-step wizard:

1. **Token** — Enter or confirm stored token
2. **Source** — Choose: data export or live scan
3. **Target** — Select servers/channels/DMs (checkboxes)
4. **Filters** — Set date range, content filters
5. **Preview** — Shows dry run results
6. **Confirm** — Final confirmation with message count
7. **Progress** — Live progress bar with ETA
8. **Summary** — Results and any errors

## Exit Codes

| Code | Meaning                           |
| ---- | --------------------------------- |
| 0    | Success                           |
| 1    | General error                     |
| 2    | Invalid token                     |
| 3    | Rate limited (could not complete) |
| 4    | User cancelled                    |
| 5    | No messages found                 |

## Examples

```bash
# Delete all messages from "Old Server" sent in 2023
wipecord wipe --server "Old Server" --after 2023-01-01 --before 2024-01-01

# Dry run to see how many DM messages you'd delete
wipecord wipe --dms --dry-run

# Use data export, delete everything, archive first
wipecord wipe --export ~/discord-data.zip --all --confirm

# Resume an interrupted deletion
wipecord wipe --resume

# Scripting: get JSON output
wipecord wipe --server "Test" --dry-run --json | jq '.totalMessages'
```
