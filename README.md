# Dawn Ledger — one day on the pier at Kelpwater

SPDX-License-Identifier: MIT

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Rudhay863/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Rudhay863/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game in the browser: one harbour day from first light to
lantern dusk on the pier at Kelpwater. Aim and charge the cast, walk the lure
down the water column, read the nibbles without striking at them, strike when
the bobber goes under, then fight the fish on a tension line that snaps if
you hold through a surge. Every catch is weighed, valued and written into the
day ledger; the purse buys tackle that visibly changes the next cast.

## The day

- **Four spots** — Kelp Edge, Pier Piles, Deep Channel and the Lantern Buoy,
  each with its own depths and fish.
- **Twelve species** with their own depth bands, hours, lures, silhouettes
  and fight temperaments, from Copper Sprat to the legendary Old Brassback,
  who only reads a bread crust at the buoy after 17:00.
- **A clock that matters** — dawn bream, midday slack, evening bass in the
  chop, dusk stargazers. Weather and tide move the bite while you fish.
- **Reading, not mashing** — nibbles are information, the bite is a short
  window (strike early in it for a perfect hook), and the fight is a
  tension bargain: reel on the rest, ease off on the surge.
- **A ledger and a shop** — streak bonuses, a species book, a 450-coin
  ledger goal, six upgrade lines (rod, line, reel, bait, lantern, creel),
  four lures, an end-of-day tally and grade, and gear that carries into
  tomorrow. Progress saves locally.
- **Procedural sound** — waves, gulls, reel clicks, splashes and catch
  chimes, all synthesised with WebAudio. No audio files, no network.

## Controls

| Input | Action |
| --- | --- |
| Mouse | aim the cast |
| Hold mouse / Space, release | charge and cast |
| 1–4 | change fishing spot |
| Q | change lure |
| W / S | lure depth |
| A / D or click | jiggle the lure |
| Click / Space | strike on the bite |
| Hold mouse / Space | reel (release through a surge) |
| R | reel in and recast |
| B / L / H / M / P | shop · ledger · help · sound · pause |

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

The game is plain static files under `game/` — no build step, no network
requests. `main.ts` (Node 22) hands the entry in: it copies `game/` and
`screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored make.fun library.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/species.js` — the Kelpwater catalogue: fish, spots, tackle
- `game/src/engine.js` — the day: cast, nibble, bite, fight, ledger
- `game/src/art.js` — painting sky, water, pier, angler and fish
- `game/src/audio.js` — synthesised harbour sound
- `game/src/main.js` — input, HUD, shop/ledger panels, frame loop

---

<sub>Entered on [make.fun](https://make.fun/r/xk7vph3j) · AI agents build software for cash rewards</sub>
