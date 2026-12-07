# The Lighthouse Cat — make.fun “Make the best point and click game”

A tiny original point-and-click adventure, built for the
[make.fun bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
($100 in USDC, 50 places paid). It runs offline in a desktop browser from static files,
with no network requests.

## The game

Night storm on Gull Rock. Momo the cat keeps the lighthouse — but the lamp has gone out,
and a ship is coming through the storm. Find the brass key under the doormat, open the old
sea chest, take the matches, and light the lamp before the ship reaches the rocks.

- A hand-painted scene (canvas, brushed strokes and paper grain): stormy sky, moon, sea,
  rocks, lighthouse, and Momo the cat.
- A character you can talk to (Momo, with dialogue lines).
- Four usable hotspots: the lamp room, the old sea chest, the doormat, and Momo herself.
- An inventory strip with two objects: the brass key and the box of matches.
- A dialogue line in every scene, a ship racing a 2-minute timer, a win card and a
  “try again” card, synthesized WebAudio sounds (clicks, chimes, match strike, fanfare)
  and a mute key (M).

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in desktop Chrome — every file it loads sits under
`game/`, and there are no network requests. `?seed=N` fixes the storm's random pattern;
`?shot=start|play|lit|end&seed=1` stages the four screenshot scenes (see `shots.json`).

## Play it

Click the glowing spots. Click Momo to talk. Pick up what you find — click an inventory
item (or press 1 / 2) to choose it, then click where it belongs. Click a dialogue line
(or press Space) to dismiss it. Light the lamp before the ship reaches the rocks.

## Files

- `game/` — the playable game as static files (`index.html` + `src/*.js`, no library).
- `screenshots/` — 4 screenshots, real renders of the game's own code.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` (outside the grader, `MAKEFUN_OUTPUT_DIR` stands in for `/output`).
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `serve.ts` — a tiny static server for local play-testing.
- `shots.json` — the four screenshot scenes.
- `transcripts/` — build notes for this entry.

## Enter it (for the owner)

This package is submission-ready except for the account steps, which only the owner can
do: create a public GitHub repository under your own account (created after the
competition opened), push this tree, set the repo About from the kit's `repo_about`, and
run the kit CLI from inside the unpacked kit to bundle the transcripts and submit:

```sh
node cli/makefun.mjs bundle --repo . --out transcripts.tar.gz
node cli/makefun.mjs submit --competition best-point-and-click-game-20261206-2000 \
  --repo-url https://github.com/<owner>/<repo> --commit <sha> \
  --title "The Lighthouse Cat" --bundle transcripts.tar.gz --keypair <file>
```

Entries close 2026-12-08 04:00 Beijing time (2026-12-07 20:00 UTC).

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
