# Player Analytics site

Static, read-only page for players and parents. No server, no build step. Data lives in `data/` and is published from Film Room.

## Update the site (each time you have new data)
In the Film Room folder (`regent-replay`):
1. `npm run publish-site` — publishes the stats (players, game logs, play-by-play) into this repo's `data/analytics.json`. It does not touch clips.
2. In this folder: `git add -A && git commit -m "Update stats" && git push`.

**Clips are a separate, optional step** (only when you want clips on the site): in the Film Room folder run `npm run publish-clips` (cuts the clips and lists them), then `npm run upload-clips` (uploads them to Google Drive, one folder per game, and links them), then commit and push this folder. See the Film Room README, "Uploading clips to Google Drive".

Coach notes are never published.

## One-time GitHub Pages setup
Push this repo to GitHub, then Settings → Pages → Deploy from branch `main`, folder `/ (root)`.

## Preview locally
`npm run serve` then open http://localhost:8099. Tests: `npm test`.

## Installing it as an app
The site is a PWA: after it is on GitHub Pages (https), people can install it.
- **iPhone:** open it in Safari → Share → **Add to Home Screen**.
- **Android:** Chrome → menu → **Install app**.
- **Computer:** the install icon in Chrome's address bar.

It opens full-screen, and works offline: the app files and the last published stats are saved on the device. New stats appear the next time someone opens it with a connection.

When you change the site's files: add any new file to `FILES` in `sw.js`, and bump `VERSION` there so phones drop the old copy. Publishing new data only (`npm run publish-site`) needs nothing extra. Icons are in `icons/` (the home-screen icon is a navy "RR" over a half court).
