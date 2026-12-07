// The game's rules and state, with no drawing and no browser in it: the keeper's puzzle
// chain (radio clue -> sea chest -> lamp-room door), the inventory, the dialogue line and
// the objective. clickAt() takes a logical point and returns what happened as bit flags,
// so the caller can react (and play sounds) without the world knowing about screens.
import { FIELD, HOTSPOTS, ITEMS } from './config.js';

export const EVENT_DIALOGUE = 1;
export const EVENT_PICKUP = 2;
export const EVENT_RADIO = 4;
export const EVENT_WIN = 8;

const DIALOGUE = {
  intro: 'One more night. The lamp is dark, the ships are out there — and dawn won\'t wait.',
  radio: 'The radio crackles: "...storm took the spare oil... check the sea chest, Elias. The key\'s in your pocket..."',
  radioAgain: 'Only static now. The sea chest — that is where the spare oil waits.',
  chest: 'The brass key turns! Inside: the oil can, heavy and full. Now — the lamp room.',
  chestAgain: 'Empty now, save for an old chart and the smell of salt.',
  doorDry: 'The lamp is dry as bone. It needs oil — and the sea chest holds the spare.',
  doorLit: 'I pour the oil, strike a match... and the dark gives way. The light is back.',
};

const OBJECTIVE = {
  start: 'Objective: Relight the lamp before dawn.',
  radio: 'Objective: Find the spare oil in the sea chest.',
  chest: 'Objective: Carry the oil to the lamp-room door.',
  won: 'The light is back — dawn finds the ships safe.',
};

function hotspotAt(x, y) {
  for (let index = 0; index < HOTSPOTS.length; index += 1) {
    const hot = HOTSPOTS[index];
    if (x >= hot.x && x <= hot.x + hot.width && y >= hot.y && y <= hot.y + hot.height) return hot.id;
  }
  return null;
}

export function createWorld(random) {
  // Stars and gulls are placed once, from the seed, so every run paints the same sky.
  const stars = [];
  for (let index = 0; index < 46; index += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * 220, r: 0.8 + random() * 1.4, phase: random() * Math.PI * 2 });
  }
  const gulls = [];
  for (let index = 0; index < 3; index += 1) {
    gulls.push({ x: random() * FIELD.width, y: 90 + random() * 120, speed: 14 + random() * 10, phase: random() * Math.PI * 2 });
  }

  const state = {
    time: 0,
    elapsed: 0,
    radioHeard: false,
    chestOpen: false,
    lampLit: false,
    won: false,
    inventory: ['key', 'matches'],
    dialogue: { speaker: 'ELIAS, THE KEEPER', line: DIALOGUE.intro },
    objective: OBJECTIVE.start,
    hover: null,
    pulse: { id: null, t: 0 },
    stars,
    gulls,
  };

  function reset() {
    state.time = 0;
    state.elapsed = 0;
    state.radioHeard = false;
    state.chestOpen = false;
    state.lampLit = false;
    state.won = false;
    state.inventory = ['key', 'matches'];
    state.dialogue = { speaker: 'ELIAS, THE KEEPER', line: DIALOGUE.intro };
    state.objective = OBJECTIVE.start;
    state.hover = null;
    state.pulse = { id: null, t: 0 };
  }

  function say(line) {
    state.dialogue = { speaker: 'ELIAS, THE KEEPER', line };
  }

  function has(item) {
    return state.inventory.indexOf(item) !== -1;
  }

  /** One fixed step: the clock for the waves, the keeper's idle sway and the lamp beam. */
  function step(dt) {
    state.time += dt;
    state.elapsed += dt;
    if (state.pulse.t > 0) state.pulse.t = Math.max(0, state.pulse.t - dt);
    for (let index = 0; index < state.gulls.length; index += 1) {
      const gull = state.gulls[index];
      gull.x += gull.speed * dt;
      if (gull.x > FIELD.width + 40) gull.x = -40;
    }
  }

  /**
   * Click a logical point. A hotspot answers with dialogue and, when the chain allows it,
   * an item or the win; anywhere else just clears the hover pulse. Returns event flags.
   */
  function clickAt(x, y) {
    const id = hotspotAt(x, y);
    if (id === null || state.won) return 0;
    state.pulse = { id, t: 0.35 };
    let events = EVENT_DIALOGUE;
    if (id === 'radio') {
      events |= EVENT_RADIO;
      if (!state.radioHeard) {
        state.radioHeard = true;
        state.objective = OBJECTIVE.radio;
        say(DIALOGUE.radio);
      } else {
        say(DIALOGUE.radioAgain);
      }
    } else if (id === 'chest') {
      if (state.chestOpen) {
        say(DIALOGUE.chestAgain);
      } else if (has('key')) {
        state.chestOpen = true;
        state.inventory.push('oil');
        state.objective = OBJECTIVE.chest;
        say(DIALOGUE.chest);
        events |= EVENT_PICKUP;
      }
    } else if (id === 'door') {
      if (has('oil')) {
        state.lampLit = true;
        state.won = true;
        state.objective = OBJECTIVE.won;
        say(DIALOGUE.doorLit);
        events |= EVENT_WIN;
      } else {
        say(DIALOGUE.doorDry);
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, clickAt, has, ITEMS };
}
