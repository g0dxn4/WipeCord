# Rate Limiting

Rate limiting is the most safety-critical component of WipeCord. Getting it wrong risks the user's Discord account being flagged or banned.

## Why It Matters

Discord's user API is not officially supported for automation. Discord actively detects patterns that suggest automated usage:

- Consistent timing between requests (bot-like)
- High request volume in short periods
- Ignoring rate limit headers

WipeCord takes an intentionally conservative approach.

## Architecture

```
┌─────────────────────────────────────────┐
│           acquireSlot()                 │ ← Single entry point
│                                         │
│  ┌───────────────┐  ┌────────────────┐  │
│  │ Token Bucket  │  │ Safety Layer   │  │
│  │ (per-route)   │  │ (human-like)   │  │
│  └───────┬───────┘  └───────┬────────┘  │
│          │                  │           │
│  ┌───────┴──────────────────┴────────┐  │
│  │        Backoff Manager            │  │
│  │  (exponential + jitter on 429s)   │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

## Token Bucket (Per-Route)

Discord rate limits are per-route (e.g., `DELETE /channels/123/messages/*` has its own bucket). The limiter tracks:

- `remaining` — tokens left in the current window (from `X-RateLimit-Remaining`)
- `resetAt` — when the bucket refills (from `X-RateLimit-Reset`)
- `bucket` — the bucket ID (from `X-RateLimit-Bucket`)

After each API response, headers are parsed and the bucket state is updated.

```
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 3
X-RateLimit-Reset: 1234567890.123
X-RateLimit-Bucket: abc123
```

When `remaining` reaches 0, `acquireSlot()` blocks until `resetAt`.

## Safety Layer

On top of the token bucket, a safety layer adds human-like variance:

| Parameter         | Default | Purpose                                               |
| ----------------- | ------- | ----------------------------------------------------- |
| `baseDelay`       | 1000ms  | Minimum wait between any two deletions                |
| `jitterMin`       | 200ms   | Minimum random delay added                            |
| `jitterMax`       | 800ms   | Maximum random delay added                            |
| `burstLimit`      | 5       | After this many quick deletions, force a longer pause |
| `burstPause`      | 3000ms  | Pause duration after a burst                          |
| `channelCooldown` | 2000ms  | Extra delay when switching channels                   |
| `maxPerMinute`    | 30      | Hard cap on deletions per minute                      |

These values are configurable **downward** (slower, safer) but **not upward** (the defaults are the maximum safe values).

## Backoff Manager

When a 429 response is received:

```
1st 429:  Wait Retry-After + 1s buffer
2nd 429:  Wait Retry-After + 5s
3rd 429:  Wait Retry-After + 10s
4th 429:  Wait Retry-After + 20s
5th 429:  Wait Retry-After + 40s (cap)
```

Backoff resets after 5 minutes of no 429s.

Jitter is added to backoff waits: `wait * (0.5 + Math.random())` to avoid thundering herd patterns.

## Global Rate Limit

Discord has a global rate limit (50 requests/second across all endpoints). WipeCord never comes close to this since the safety layer caps at ~30 deletions/minute (~0.5 requests/second). But the limiter still tracks it as a safety net.

## What the User Sees

During rate limiting, the UI shows:

- Current deletion rate (messages/minute)
- If rate limited: "Rate limited — waiting 3.2s..."
- Backoff level if repeated 429s

The progress ETA accounts for rate limiting delays in its rolling average.

## Configuration

Users can adjust rate limiting in the config:

```json
{
  "rateLimit": {
    "baseDelay": 1500,
    "jitter": true,
    "maxDeletesPerMinute": 20,
    "burstLimit": 3,
    "burstPause": 5000
  }
}
```

All values can only be set to **safer** (slower) values than the defaults. Attempting to set `maxDeletesPerMinute` above 30 or `baseDelay` below 1000 will be clamped.

## Testing

Rate limit tests use mocked fetch responses with synthetic `X-RateLimit-*` headers. Tests verify:

- Bucket tracking across multiple requests
- Backoff escalation on repeated 429s
- Jitter is within expected bounds
- Safety layer enforces minimum delays
- Hard cap on deletions per minute
