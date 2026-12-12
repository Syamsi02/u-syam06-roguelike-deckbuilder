# u-syam06-roguelike-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Syamsi02/u-syam06-roguelike-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Syamsi02/u-syam06-roguelike-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall** — a complete roguelike deckbuilder in the browser. Climb a branching
12-floor map of battles, elites, rest camps, shops, events and treasure, draft a deck
from 28 cards (attacks, skills, powers — every one upgradeable), collect relics and
potions, read each enemy's intent before it hits, and kill the Furnace King at the
summit. Turn-based card combat with energy, draw/discard piles, block, vulnerable/weak,
strength, thorns and regen; seeded runs; synthesized sound; no assets, no network.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand the entry in (copies `game/` and `screenshots/` out and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — page shell and all styling
- `game/src/cards.js` — the 28-card pool as data
- `game/src/enemies.js` — bestiary, move patterns, intents, encounter tables
- `game/src/state.js` — seeded RNG, branching map generation, relics, potions
- `game/src/combat.js` — pure combat engine (no DOM)
- `game/src/render.js` — cards, top bar, map and combat DOM
- `game/src/main.js` — game flow: title, rooms, rewards, shop, events, endings
- `game/src/audio.js` — WebAudio sound effects, synthesized
- `main.ts` — hand-in program; `vendor/makefun-game.ts` is the kit's dossier library

---

<sub>Entered on [make.fun](https://make.fun/?ref=fgwhnby2&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
