# xiaoxin-turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/xi-lu-zou/xiaoxin-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/xi-lu-zou/xiaoxin-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Run — The Great Thanksgiving Escape.** You are the turkey, and dinner is at six. Sprint across an autumn farmyard in this endless runner while the farmer chases you with a net: jump the glowing ovens and hay bales, duck the flying carving knives, eat corn for points (every 8th corn wins a heart back) and grab peppers for a burst of untouchable speed. Three stumbles — or letting the farmer get his hands on you — and you are Caught! Reach 1000 m and you have Escaped! The game is pure static files with all art drawn in code on a canvas: parallax sky, hills, autumn trees, a red barn and a scrolling fence, an animated running turkey and farmer, a HUD with score, distance and hearts, title and end screens, and synthesized WebAudio sound effects. No build step, no network, just open and play.

## Run it

```sh
# serve the game folder with any static file server, then open it in a browser:
npx serve game
# or simply open game/index.html in desktop Chrome.
# To hand the entry in (copies game/ and screenshots/ out and writes dossier.json):
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Controls: **Space / ↑** jump, **↓** duck, **← →** shuffle sideways, click or tap to jump, **Enter** to start and restart.

## How it is built

- `game/index.html` + `game/style.css` — the page shell.
- `game/sprites.js` — every character, obstacle and background layer, drawn with Canvas paths.
- `game/world.js` — the simulation: physics, spawning, collisions and the farmer chase.
- `game/game.js` — the main loop, HUD, title and end screens, and input.
- `game/audio.js` — synthesized sound effects (WebAudio, no audio files).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=41tj274x&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
