# Player Analytics site

Static, read-only page for players and parents. No server, no build step. Data lives in `data/` and is published from Film Room.

## Update the site (each time you have new data)
In the Film Room folder (`regent-replay`):
1. `npm run publish-site` — writes `data/analytics.json` and `data/clips.json` here and cuts each player's clips into `regent-replay/site-clips/`. Clips from a game with no saved local copy are listed as skipped (clip a play from that game in Film Room once, then re-run).
2. Upload the `site-clips/` files to your Google Drive clips folder (shared **Anyone with the link → Viewer**). Keep the file names (`<id>.mp4`).
3. Link the clips: get the Drive folder listing as JSON `[{"name":"12.mp4","id":"<drive file id>"}, …]` (ask Claude to list the folder with the Drive connector), save it as `listing.json`, then run `npm run map-drive-clips listing.json`.
4. In this folder: `git add -A && git commit -m "Update stats" && git push`.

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
