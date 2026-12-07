// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world, clicking the same hotspots a player would, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const START_SECONDS = 2;
const PLAY_SECONDS = 1.5;
const END_SECONDS = 3;

/** Advance the world's clock by `seconds` in fixed steps, so waves and the beam settle. */
function advance(world, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) world.step(STEP);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return
 * the screen to draw over it and the best time to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Mid-game: the radio has spoken and the chest stands open, oil can in hand.
    world.clickAt(167, 478); // the brass radio
    world.clickAt(650, 500); // the sea chest
    advance(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // The full chain: radio, chest, then the lamp-room door — the lamp burns.
    world.clickAt(167, 478); // the brass radio
    world.clickAt(650, 500); // the sea chest
    world.clickAt(1073, 460); // the lamp-room door
    advance(world, END_SECONDS);
    return { screen: SCREEN_OVER, best: 38 };
  }
  advance(world, START_SECONDS);
  return { screen: SCREEN_PLAY, best: 0 };
}
