# Security Model

## Token Handling

WipeCord requires your Discord user token to delete messages on your behalf. This is the most sensitive piece of data the app handles.

### Storage Rules

| Interface | Token Storage                                          | Persistence                       |
| --------- | ------------------------------------------------------ | --------------------------------- |
| Web UI    | In-memory only (Zustand store, not persisted)          | Session only — gone on page close |
| Desktop   | In-memory in Electron main process                     | Session only — gone on app close  |
| CLI       | `~/.wipecord/config.json` with `0600` file permissions | Persisted (user opt-in)           |

### What We Never Do

- Never transmit your token to any server (all operations are local/direct to Discord)
- Never store tokens in localStorage, cookies, or browser storage
- Never log tokens (Pino logger redacts the `authorization` field)
- Never include tokens in error reports or crash logs
- Never store tokens in plaintext in the web or desktop apps

## Network Security

- All Discord API calls use HTTPS
- No proxy servers or intermediaries — direct client-to-Discord communication
- No telemetry, analytics, or phone-home behavior
- The web UI in standalone mode (not Electron) is limited to export-file parsing only due to CORS — it cannot make Discord API calls directly

## Data Export Handling

When you upload a Discord data export ZIP:

- The file is processed entirely in-memory (or in a Web Worker / Electron main process)
- No data is written to disk beyond the archive file the user already has
- Parsed message data stays in application memory for the duration of the session

## Message Archives

When WipeCord archives messages before deletion:

- Archives are stored as local JSON files in a user-specified directory
- Default location: `~/.wipecord/archives/`
- Archives contain only your own messages (not other users' messages)
- Archives are never uploaded anywhere

## Threat Model

| Threat                               | Mitigation                                                          |
| ------------------------------------ | ------------------------------------------------------------------- |
| Token theft via malicious dependency | Minimal dependency tree, lockfile integrity, no postinstall scripts |
| Token leak via logs                  | Pino redaction of `authorization` header                            |
| Token leak via error reporting       | No external error reporting — errors are local only                 |
| Account flag/ban from Discord        | Conservative rate limiting, human-like timing, configurable delays  |
| Man-in-the-middle                    | HTTPS only, no custom certificate handling                          |
| Malicious data export file           | Zod schema validation of all parsed JSON structures                 |

## Reporting Security Issues

If you find a security vulnerability in WipeCord, please report it responsibly. Do not open a public GitHub issue. Instead, contact the maintainers directly.
