# Discord Data Export Guide

## What Is It?

Discord lets you download a copy of all your data — messages, servers, DMs, account info. WipeCord can parse this export to find every message you've ever sent, which is more reliable than searching via the API.

## How to Request Your Data

1. Open **Discord** (desktop or web)
2. Go to **Settings** (gear icon)
3. Click **Data & Privacy**
4. Scroll down to **Request All of My Data**
5. Click **Request Data**
6. Confirm via the popup

Discord will email you when it's ready. This typically takes 1-3 days but can take up to 30 days.

## What's in the Export?

The ZIP contains:

```
package/
├── README.txt
├── account/
│   └── user.json              # Your account info
├── messages/
│   ├── index.json             # Maps channel IDs to channel names
│   ├── c123456789/            # One folder per channel
│   │   └── messages.json      # Your messages in that channel
│   ├── c987654321/
│   │   └── messages.json
│   └── ...
├── servers/
│   └── index.json             # Server list
└── activity/
    └── ...                    # Login history, etc.
```

### Message Format

Each `messages.json` contains an array:

```json
[
  {
    "ID": "1234567890",
    "Timestamp": "2023-06-15T14:30:00.000+00:00",
    "Contents": "Hello world!",
    "Attachments": ""
  }
]
```

WipeCord parses the `ID` and `Timestamp` from each message and maps it to the channel via `index.json`.

## Using the Export with WipeCord

### CLI

```bash
# Scan the export to see what's inside
wipecord scan --export ~/Downloads/package.zip

# Delete everything found in the export
wipecord wipe --export ~/Downloads/package.zip --all --confirm

# Delete only messages from a specific server
wipecord wipe --export ~/Downloads/package.zip --server "My Server"

# Delete only messages before a date
wipecord wipe --export ~/Downloads/package.zip --before 2024-01-01
```

### Web / Desktop UI

1. On the **Setup** page, click **Upload Data Export**
2. Select your ZIP file
3. WipeCord parses it and shows all discovered channels and message counts
4. Continue with the normal Select > Filter > Preview > Wipe flow

## Export vs Live Scanning

|                             | Data Export                    | Live Scanning                                    |
| --------------------------- | ------------------------------ | ------------------------------------------------ |
| **Completeness**            | Every message you ever sent    | May miss messages (search API pagination issues) |
| **API calls for discovery** | Zero                           | Many (searches each channel)                     |
| **Speed of discovery**      | Seconds (local parsing)        | Minutes to hours (rate limited)                  |
| **Freshness**               | Snapshot at export time        | Real-time                                        |
| **Setup effort**            | Request export, wait 1-30 days | Immediate                                        |

**Recommendation:** Use the data export when possible. Fall back to live scanning for messages sent after the export was created.

## Troubleshooting

### "Invalid export file"

- Make sure you're using the ZIP file directly from Discord, not an extracted folder
- The ZIP must contain a `messages/` directory with `index.json`

### "No messages found"

- Check that the export actually contains messages (open `messages/index.json`)
- If you're filtering by server/channel, verify the name matches exactly

### Export is very large

- Large exports (>1GB) are normal for active users
- WipeCord streams the ZIP and processes it incrementally — it doesn't load everything into memory at once
