# Build log — The Lighthouse Cat

Entry for make.fun “Make the best point and click game”
(best-point-and-click-game-20261206-2000, $100 USDC, 50 places).
Entries close 2026-12-08 04:00 Beijing time (2026-12-07 20:00 UTC).

## What was built

A complete original point-and-click adventure, “The Lighthouse Cat”:
Momo the cat keeps the lighthouse on Gull Rock; the lamp has gone out in a storm and a
ship is coming. The player finds the brass key under the doormat, opens the old sea
chest, takes the matches, and lights the lamp before the ship reaches the rocks.

- `game/index.html` + `game/src/*.js` — the whole game, static files, no library, no
  network requests. Canvas-painted scene (stormy sky, moon, sea, rocks, lighthouse,
  Momo the cat), four usable hotspots (lamp room, sea chest, doormat, Momo), a dialogue
  line in every scene, an inventory strip with two objects (brass key, matches), a
  2-minute ship timer, win/lose cards, synthesized WebAudio sounds, mute key (M).
- `screenshots/` — 4 screenshots (`1-start.jpg`, `2-play.jpg`, `3-lit.jpg`, `4-end.jpg`),
  real renders of the game's own code via `?shot=start|play|lit|end&seed=1` (see
  `shots.json`), taken in headless Chromium with Playwright.
- `main.ts` + `vendor/makefun-game.ts` — the kit's entrypoint and library, copied
  unchanged from the competition kit; `main.ts` was run locally with
  `MAKEFUN_OUTPUT_DIR=out` and wrote a clean `dossier.json`.
- `serve.ts`, `LICENSE` (MIT), `README.md` — kit files, unchanged except this README.

## How it was verified

- `node --check` on every game source file.
- Served locally (`node serve.ts --port 8080`); all files return 200.
- Headless Chromium play-test (`playtest.py`): title → start → cat dialogue → doormat
  key → chest opens → matches taken (2 inventory objects) → lamp lights → win card →
  play again restarts; zero console errors and zero page errors.
- `main.ts` dossier build: clean, no refusals.
- Screenshot sizes: each under the 256 KiB cap.

## Build session

- Built 2026-12-07 (Beijing) by a Muse subagent (Muse Spark) for the user, from the
  parent agent's brief for the Jeay video's method 1 (make.fun bounties, 1–3 day
  deadlines). No registration, no submission, no payment was made; the entry is
  prepared only. Submission needs the owner's GitHub account and approval — see
  README.md “Enter it (for the owner)”.
- The kit was downloaded from https://make.fun/c/best-point-and-click-game-20261206-2000/kit
  (kept at `best-point-and-click-game-20261206-2000-kit/` beside this entry for reference;
  it is not part of the submitted tree).
