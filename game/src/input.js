// Pointer and keyboard input for a point-and-click game. Pointer moves report a hover
// position in the game's logical coordinates (the renderer owns the scale); pointer
// presses are queued as clicks and taken once by the loop, so a click between two frames
// is never lost and never counted twice. Space / Enter confirms (start or play again).

export const ACTION_CONFIRM = 1;

const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas, toLogical) {
  let actions = 0;
  let hover = { x: -1, y: -1, inside: false };
  let clicks = [];

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= 2; // ACTION_MUTE
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    hover = toLogical(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    if (point.inside) clicks.push(point);
  });

  return {
    /** The pointer's logical position, or inside: false when it has left the canvas. */
    hover() {
      return hover;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The clicks since the last call, in logical coordinates, oldest first. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
