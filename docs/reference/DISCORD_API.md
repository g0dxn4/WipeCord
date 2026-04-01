# Discord API Reference

WipeCord uses Discord's **user API** (not bot API). These are the endpoints used.

## Base URL

```
https://discord.com/api/v9
```

## Authentication

All requests include:

```
Authorization: <user-token>
```

Note: This is a user token, not a bot token (no `Bot ` prefix).

## Endpoints Used

### `GET /users/@me`

Verify token and get current user info.

**Response:**

```json
{
  "id": "123456789",
  "username": "user",
  "discriminator": "0",
  "global_name": "Display Name",
  "avatar": "hash"
}
```

**Used by:** Token validation (`auth/token.ts`)

---

### `GET /users/@me/guilds`

List servers the user is a member of.

**Response:**

```json
[
  {
    "id": "111222333",
    "name": "My Server",
    "icon": "hash",
    "owner": false
  }
]
```

**Used by:** Live scanner, server list UI

---

### `GET /guilds/{guild_id}/channels`

List channels in a server.

**Response:**

```json
[
  {
    "id": "444555666",
    "name": "general",
    "type": 0,
    "guild_id": "111222333"
  }
]
```

**Channel types:** `0` = text, `2` = voice, `5` = announcement, `15` = forum

**Used by:** Live scanner, channel list UI

---

### `GET /users/@me/channels`

List DM and group DM channels.

**Response:**

```json
[
  {
    "id": "777888999",
    "type": 1,
    "recipients": [{ "id": "000111222", "username": "friend" }]
  }
]
```

**Channel types:** `1` = DM, `3` = group DM

**Used by:** Live scanner, DM list UI

---

### `GET /channels/{channel_id}/messages/search`

Search messages in a channel.

**Query parameters:**
| Param | Description |
|-------|-------------|
| `author_id` | Filter by message author |
| `min_id` | Messages after this snowflake ID |
| `max_id` | Messages before this snowflake ID |
| `content` | Search by content |
| `offset` | Pagination offset |

**Response:**

```json
{
  "total_results": 42,
  "messages": [
    [
      {
        "id": "123",
        "content": "Hello",
        "timestamp": "2024-01-15T10:00:00.000000+00:00",
        "author": { "id": "456" }
      }
    ]
  ]
}
```

**Used by:** Live scanner

---

### `DELETE /channels/{channel_id}/messages/{message_id}`

Delete a single message.

**Response:** `204 No Content` on success

**Rate limit headers returned:**

```
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 4
X-RateLimit-Reset: 1234567890.123
X-RateLimit-Reset-After: 4.567
X-RateLimit-Bucket: abc123def
Retry-After: 1.234          (only on 429)
```

**Used by:** Wiper engine (the core deletion operation)

---

## Rate Limit Headers

Every Discord API response includes rate limit headers:

| Header                    | Type     | Description                             |
| ------------------------- | -------- | --------------------------------------- |
| `X-RateLimit-Limit`       | `number` | Max requests in current window          |
| `X-RateLimit-Remaining`   | `number` | Requests remaining in current window    |
| `X-RateLimit-Reset`       | `float`  | Unix timestamp when bucket resets       |
| `X-RateLimit-Reset-After` | `float`  | Seconds until bucket resets             |
| `X-RateLimit-Bucket`      | `string` | Unique bucket identifier                |
| `Retry-After`             | `float`  | Seconds to wait (only on 429 responses) |

Rate limits are **per-route** — `DELETE /channels/123/messages/*` and `DELETE /channels/456/messages/*` have separate buckets.

## Error Responses

| Status  | Meaning             | WipeCord Action             |
| ------- | ------------------- | --------------------------- |
| 200/204 | Success             | Continue                    |
| 401     | Invalid token       | Stop, prompt re-auth        |
| 403     | Missing permissions | Skip message                |
| 404     | Message not found   | Skip (already deleted)      |
| 429     | Rate limited        | Read `Retry-After`, backoff |
| 500+    | Server error        | Retry with backoff          |

## Snowflake IDs and Timestamps

Discord uses snowflake IDs that encode timestamps:

```
timestamp_ms = (snowflake_id >> 22) + 1420070400000
```

This can be used to convert message IDs to dates without additional API calls.
