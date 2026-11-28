# GOBBLE RUN — 1000 m, 4 stages — outrun the farmer, dodge the oven

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Holladitt/makefun-turkey-run-game-01-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Holladitt/makefun-turkey-run-game-01-entry/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A 2D canvas turkey-escape game for the make.fun bounty
**turkey-run-game-01** — "Make the best turkey escape game".

Thanksgiving is coming and you are the turkey. Sprint 1000 m through
4 stages — the farmyard, the barn, the kitchen, and the woods — while
the farmer chases you with a pitchfork. Jump fences, leap over glowing
ovens, dodge falling carving knives, sidestep bear traps, hide in
haystacks, and grab corn for points. Three lives, one stamina bar, and
a farmer who never stops.

## How to play

Serve the game locally and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: everything the game needs lives under
`game/`.

| Key | Action |
| --- | --- |
| Space / ↑ / W | Jump |
| ↓ / S | Hide in a haystack (or slip out again) |
| Shift | Sprint (drains stamina) |
| P | Pause |
| R | Run again after being caught or escaping |
| M | Mute |

Clicking also jumps; clicking the top-right corner pauses.

## Rules of the run

- **1000 m, 4 stages.** The farmyard (0 m), the barn (250 m), the
  kitchen (500 m), and the woods (750 m) each have their own palette
  and hazards, and the danger gets denser every stage.
- **3 lives.** Fences, ovens, knives, and bear traps each cost one.
  A hit also lets the farmer close in.
- **The farmer.** He chases at a steady gap. Get spotted up close and
  he surges; hide in a haystack and he switches to SEARCHING — but if
  he reaches your haystack, you are caught.
- **Stamina.** Sprinting is fast and drains the bar; it refills while
  you run normally.
- **Corn.** Grab it for points; chains build a combo bonus.
- **Escape** by reaching 1000 m. Get caught and the run ends.

Best score and best distance are remembered between runs.
