# Configuration Reference

WipeCord stores configuration at `~/.wipecord/config.json`.

## Full Schema

```json
{
  "token": "your-discord-token",
  "rateLimit": {
    "baseDelay": 1000,
    "jitterMin": 200,
    "jitterMax": 800,
    "burstLimit": 5,
    "burstPause": 3000,
    "channelCooldown": 2000,
    "maxDeletesPerMinute": 30
  },
  "archive": {
    "enabled": true,
    "directory": "~/.wipecord/archives",
    "format": "json"
  },
  "resume": {
    "enabled": true,
    "directory": "~/.wipecord/state"
  },
  "logging": {
    "level": "info",
    "file": null
  }
}
```

## Fields

### `token`

- **Type:** `string`
- **Required:** Yes (for any operation that contacts Discord)
- **Storage:** File permissions set to `0600` (owner read/write only)

### `rateLimit`

| Field                 | Type     | Default | Min  | Max   | Description                        |
| --------------------- | -------- | ------- | ---- | ----- | ---------------------------------- |
| `baseDelay`           | `number` | 1000    | 1000 | 10000 | Milliseconds between deletions     |
| `jitterMin`           | `number` | 200     | 0    | 5000  | Minimum random delay added         |
| `jitterMax`           | `number` | 800     | 0    | 5000  | Maximum random delay added         |
| `burstLimit`          | `number` | 5       | 1    | 10    | Deletions before forced pause      |
| `burstPause`          | `number` | 3000    | 1000 | 30000 | Pause after burst (ms)             |
| `channelCooldown`     | `number` | 2000    | 1000 | 10000 | Delay when switching channels (ms) |
| `maxDeletesPerMinute` | `number` | 30      | 1    | 30    | Hard cap on deletion rate          |

All rate limit values can only be made **slower** (safer) than defaults. Values outside bounds are clamped.

### `archive`

| Field       | Type      | Default                | Description                      |
| ----------- | --------- | ---------------------- | -------------------------------- |
| `enabled`   | `boolean` | `true`                 | Archive messages before deleting |
| `directory` | `string`  | `~/.wipecord/archives` | Archive storage path             |
| `format`    | `"json"`  | `"json"`               | Archive file format              |

### `resume`

| Field       | Type      | Default             | Description                           |
| ----------- | --------- | ------------------- | ------------------------------------- |
| `enabled`   | `boolean` | `true`              | Save state for resume on interruption |
| `directory` | `string`  | `~/.wipecord/state` | State checkpoint path                 |

### `logging`

| Field   | Type             | Default  | Description                                 |
| ------- | ---------------- | -------- | ------------------------------------------- |
| `level` | `string`         | `"info"` | Log level: `debug`, `info`, `warn`, `error` |
| `file`  | `string \| null` | `null`   | Log to file path (null = stderr only)       |

## Environment Variables

| Variable             | Purpose                | Overrides                         |
| -------------------- | ---------------------- | --------------------------------- |
| `WIPECORD_TOKEN`     | Discord token          | `config.token`                    |
| `WIPECORD_CONFIG`    | Config file path       | Default `~/.wipecord/config.json` |
| `WIPECORD_LOG_LEVEL` | Log level              | `config.logging.level`            |
| `NO_COLOR`           | Disable colored output | —                                 |

Environment variables take precedence over config file values.

## Config File Permissions

The config file is created with `0600` permissions (owner read/write only) since it contains the Discord token. WipeCord will warn if the file has more permissive permissions.
