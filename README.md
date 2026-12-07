# SENJA CUP — Best Soccer Game
[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/shelbyxxx1/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/shelbyxxx1/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

SENJA CUP is an original, three-minute, five-a-side street-soccer game under the floodlights of an illustrated kampung at dusk, with Garuda Senja in orange facing Macan Malam in purple.
Build passing flow for more accurate finishes, manage each player's stamina, and press together against zonal opponents and reactive keepers. Rising shots, a celebrating crowd, and synthesized sound bring this small court with big dreams to life.

## How to play
- **WASD / arrow keys:** move; control automatically follows the teammate closest to the ball.
- **Click:** pass toward the cursor, choosing a nearby teammate in that direction.
- **Hold click / hold Space, then release:** charge a rising shot; aim with the cursor, or use Space without moving the cursor to aim at goal.
- **Shift:** sprint; stamina drains while sprinting and recovers when walking.
- **Press:** move into an opponent to win the ball. Link up to three passes for a finishing-flow bonus.
- **Esc / Pause:** pause or resume. **Play again / R at full time:** start a new match.
- **Sound:** toggle synthesized kicks, whistles, and crowd cheers. Audio unlocks with your first input.

## Run it
No dependencies, downloads, build tools, or network requests are needed. Serve the `game/` directory and open its `index.html` in desktop Chrome:

```sh
python3 -m http.server 8123 --directory game
```

Open `localhost:8123` in your browser. The interactive match moments `?scene=kickoff`, `?scene=play`, `?scene=goal`, and `?scene=fulltime` use fixed-seed arrangements and stay still until you interact; **Play live** continues the moment, and **Play again** starts a fresh match.

With Node 22 (including native erasable TypeScript support) or newer, produce the static game, four screenshots, and canonical make.fun dossier:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

The default output directory is `/output`; the program only writes inside it and never removes or replaces the directory itself. Rendering uses native canvas and DOM; game modules separately own the match loop, court, ball physics, player AI, input, drawing, sound, and HUD. The included kit library is unchanged.
