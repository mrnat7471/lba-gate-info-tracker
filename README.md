# LBA Gate Info Tracker

A small Node.js project that monitors Leeds Bradford Airport (LBA) departures and sends flight status updates to Discord, including the gate when the feed provides one.

I built this as a side project combining my work in airport operations with my interest in software automation. It shows how a single script can turn a departures feed into useful notifications using asynchronous polling, a Discord webhook and a local JSON cache.

## How it works

1. Fetches the departures feed with Axios on startup and polls it on a 30-second interval using `set-interval-async`.
2. Skips Jet2 (`LS`) flights and entries with a missing status or the `CKO` status code.
3. Records each new flight ID and status pair in `status_cache.json` so repeat polls and restarts skip it.
4. Posts a Discord embed with the flight number, scheduled time, airport, airline, status, message and gate.

A gate-only change does not trigger an alert if the status stays the same. The script records each status before sending, so a failed webhook delivery is logged and that status will be skipped on the next poll.

## Run locally

You'll need Node.js, npm and a Discord webhook for a channel you control. If `index.js` has a hard-coded webhook, set `webhookUrl` to read from the environment in your local copy.

```js
const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
```

Install the dependencies and run the script from the repository root.

```sh
npm ci
DISCORD_WEBHOOK_URL='https://discord.com/api/webhooks/YOUR_ID/YOUR_TOKEN' node index.js
```

Delete the local `status_cache.json` before starting if you want an empty cache.

## Project status

This independent portfolio project is preserved as a snapshot and is no longer maintained. It depends on an external departures feed. For travel decisions, check the airport's or airline's official flight information.
