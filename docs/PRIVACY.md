# Privacy Policy

## What WipeCord Collects

**Nothing.** WipeCord is a local-first application with zero telemetry.

| Data            | Collected?                     | Sent anywhere?                                          |
| --------------- | ------------------------------ | ------------------------------------------------------- |
| Discord token   | Used in-memory                 | Only sent to Discord's API (HTTPS)                      |
| Message content | Parsed from data export or API | Never sent anywhere except back to Discord for deletion |
| Usage analytics | No                             | No                                                      |
| Crash reports   | No                             | No                                                      |
| IP address      | No (no server)                 | No                                                      |
| Device info     | No                             | No                                                      |

## Data Flow

```
Your Discord Data Export (ZIP)
        │
        ▼
   WipeCord (local)  ──HTTPS──►  Discord API
        │                         (DELETE your messages)
        ▼
   Local Archive (JSON)
   (optional, stays on your machine)
```

All processing happens on your machine. WipeCord has no backend server, no database, no cloud component.

## What WipeCord Creates on Your Machine

| File/Location             | Purpose                         | When Created                  |
| ------------------------- | ------------------------------- | ----------------------------- |
| `~/.wipecord/config.json` | CLI token storage (opt-in)      | When you run `wipecord auth`  |
| `~/.wipecord/archives/`   | Message backups before deletion | When you enable archiving     |
| `~/.wipecord/state/`      | Resume checkpoints              | During active wipe operations |

All of these can be deleted at any time with `wipecord cleanup` or by removing the `~/.wipecord/` directory.

## Third-Party Services

WipeCord communicates with exactly one external service: **Discord's API** (`discord.com`). This is required to delete your messages. No other network calls are made.

## Your Rights

WipeCord exists specifically to help you exercise your data deletion rights under:

- **GDPR** Article 17 (EU)
- **LFPDPPP** (Mexico)
- **CCPA** (California, USA)
- Other regional privacy regulations

You have the right to delete your own data. WipeCord is a tool to make that practical.
