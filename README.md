# Make the best turkey escape game

Entry for the make.fun bounty [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01) — a complete original turkey escape game for desktop browser, judged pairwise by screenshots and source outline.

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Holladitt/makefun-turkey-run-game-01-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Holladitt/makefun-turkey-run-game-01-entry/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

## Entry

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library. The game is a complete original turkey escape game: a turkey fleeing Thanksgiving dinner across the farmyard to the kitchen, chased by the farmer, dodging the oven and the carving knife, with a title screen, a run in play with a HUD of score, distance and lives, and an end screen for caught or escaped with a restart — played with keyboard and mouse, static files, no network.

## Run

```sh
node serve.ts
# open http://localhost:8080 and play
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
