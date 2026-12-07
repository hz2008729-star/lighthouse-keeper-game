// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between three screens: title, play and the ending.
//
// ?seed=N fixes the star and gull pattern. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, HOTSPOTS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DIALOGUE, EVENT_PICKUP, EVENT_RADIO, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** Bit 2 of the input actions: the M key, which mutes the sound. */
const ACTION_MUTE = 2;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

/** The hotspot under a logical point, or null: hover and clicks share these bounds. */
function hotspotAt(x, y) {
  for (let index = 0; index < HOTSPOTS.length; index += 1) {
    const hot = HOTSPOTS[index];
    if (x >= hot.x && x <= hot.x + hot.width && y >= hot.y && y <= hot.y + hot.height) return hot.id;
  }
  return null;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (x, y) => renderer.toLogical(x, y));
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each line.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Relight the lamp before dawn.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const seconds = Math.round(world.state.elapsed);
    if (best === 0 || seconds < best) {
      best = seconds;
      saveBest(best);
    }
    announce(`The light is back. Finished in ${seconds} seconds.`);
  }

  /** One click on the scene: the world answers, the sound follows, the line is announced. */
  function handleClick(point) {
    sound.unlock();
    if (screen !== SCREEN_PLAY) return;
    const events = world.clickAt(point.x, point.y);
    if (events === 0) return;
    sound.click();
    if (events & EVENT_RADIO) sound.radio();
    if (events & EVENT_PICKUP) sound.chest();
    if (events & EVENT_WIN) {
      sound.win();
      endGame();
    } else if (events & EVENT_DIALOGUE) {
      announce(world.state.dialogue.line);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      sound.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        sound.unlock();
        startGame();
      } else {
        handleClick(click);
      }
    }
    // Hover follows the pointer, so hotspots glow before they are clicked.
    const hover = input.hover();
    world.state.hover = hover.inside ? hotspotAt(hover.x, hover.y) : null;
    canvas.style.cursor = world.state.hover ? 'pointer' : 'default';
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
    }
    renderer.draw(world.state, screen, best);
  }

  // Exposed for automated checks: the live state and screen, nothing a player cannot see.
  window.__game = {
    state: world.state,
    screen() {
      return screen;
    },
  };

  announce('The Lighthouse Keeper\'s Last Night. Click or press Space to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
