# button-and-broom

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/js2005happy/button-and-broom/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/js2005happy/button-and-broom/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Button & Broom — Harbor Curling Club.** A complete curling match in the browser: four ends, eight stones a side per end, Lantern Gold (you) against Harbor Teal. The sheet is seen from above — hack, hog line, the house with its rings and button — and the club scoreboard always shows the end, who holds the hammer, and the score.

- **Aim** with the mouse; the dotted line is the curl you are calling, with a ring where the stone would come to rest.
- **Weight** with ↑ ↓ or the 1–4 presets (Guard / Draw / Firm / Takeout); **curl** direction with ← →.
- **Deliver** with a click or Enter. While your stone slides, **hold the mouse (or S) to sweep**: the broom trail polishes the ice, carrying the stone farther and straightening its line.
- Stones slide, bend late as they slow, and collide as equal masses — draws, guards, freezes and takeouts all play the way the physics says. Stones stopping short of the hog line or crossing the back line are removed.
- The Teal skip reads the house and calls centre guards, draws behind cover, side draws and takeouts, with human-sized error. Closest stone to the button scores; the team scored on takes the hammer; a blank end keeps it.
- Synthesised rink sound (stone rumble, granite clicks, broom swish) with WebAudio — no audio files, no network requests, no libraries.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

`game/` is plain static files and also opens directly from disk. The entry program hands the game in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

It copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library (byte-identical copy from the kit).

Source layout: `game/src/config.js` (sheet, teams, weights), `physics.js` (friction, curl, sweeping, collisions, scoring), `ai.js` (the Teal skip), `render.js` (sheet, stones, brush trail, scoreboard), `audio.js` (synthesised sound), `main.js` (match flow and input).

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
