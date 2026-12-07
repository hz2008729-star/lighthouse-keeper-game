[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/hz2008729-star/lighthouse-keeper-game/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/hz2008729-star/lighthouse-keeper-game/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Lighthouse Keeper's Last Night

A cozy point-and-click mystery adventure. Elias, the lighthouse keeper, has one
night to relight the lamp before dawn — the storm took the spare oil, the ships
are out there, and the dark won't wait.

## How to play

Click the glowing hotspots to investigate them. Follow the clues:

1. **Brass Radio** — listen to the crackling broadcast for a hint.
2. **Sea Chest** — locked, but the brass key in your pocket opens it. Inside is
   the spare oil can.
3. **Lamp-Room Door** — carry the oil to the lighthouse and light the lamp.

Every click answers with a line of dialogue, and the objective line at the top
always says what to do next. The whole mystery takes about two minutes.

## Controls

- **Mouse** — hover a hotspot to see it glow, click to use it.
- **Space / Enter** — begin, or play again after the ending.
- **M** — mute the sound.

## Notes

- The game is plain static files under `game/` — open `game/index.html` in a
  desktop browser, or serve it with `node serve.ts` and visit
  http://localhost:8080. It makes no network requests.
- All art is painted in code on canvas and all sound is synthesised with
  WebAudio; there are no image or audio files.
- `?shot=start|play|end&seed=1` stages the three screenshot scenes; the page
  sets `window.__shotReady` once the scene is painted.
