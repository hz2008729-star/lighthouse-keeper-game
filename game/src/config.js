// Every tuning number and colour in one place. The scene is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where the sea meets the sky, and where the rocky shore begins. */
export const HORIZON_Y = 400;
export const SHORE_Y = 500;

/** The three hotspots, in logical coordinates: id, rect, and the label chip drawn under each. */
export const HOTSPOTS = [
  { id: 'radio', label: 'Brass Radio', x: 92, y: 418, width: 150, height: 128 },
  { id: 'chest', label: 'Sea Chest', x: 566, y: 446, width: 168, height: 102 },
  { id: 'door', label: 'Lamp-Room Door', x: 1004, y: 372, width: 138, height: 176 },
];

/** The keeper stands here (feet position), between the radio and the chest. */
export const KEEPER = { x: 408, feetY: 552, height: 168 };

/** The lighthouse tower and its lamp room, in logical coordinates. */
export const LIGHTHOUSE = { x: 992, width: 162, baseY: 552, topY: 118, lampHeight: 62 };

/** Inventory items the keeper can carry, in the order they appear in the strip. */
export const ITEMS = {
  key: { name: 'Brass Key', hint: 'Opens the sea chest' },
  matches: { name: 'Matches', hint: 'For lighting the lamp' },
  oil: { name: 'Oil Can', hint: 'Lamp oil for the lamp room' },
};

export const PALETTE = {
  backdrop: '#1a1226',
  skyTop: '#2b1e4e',
  skyMid: '#7a3b63',
  skyLow: '#e07a4e',
  sun: '#ffb347',
  sunGlow: '#ff8c42',
  seaDeep: '#1d3a5c',
  seaLight: '#3f6d8e',
  seaSpark: '#ffb347',
  rockDark: '#241d2e',
  rockLight: '#3a2f45',
  tower: '#f4ead8',
  towerShade: '#d8cbb2',
  towerRed: '#b8452f',
  lampGlass: '#2c2438',
  beam: '#ffd97a',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  brass: '#d9a441',
  brassLight: '#f2c94c',
  keeperCoat: '#2e3a52',
  keeperSkin: '#e8b98a',
  keeperBeard: '#e8e2d4',
  panel: '#241a2e',
  panelEdge: '#d9a441',
  text: '#f4ead8',
  muted: '#c9b8a3',
  dialogue: '#2a1f33',
  inventory: '#1d1424',
  slot: '#33263f',
  slotEdge: '#6b5580',
  objective: '#ffd97a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const SERIF = 'Georgia, "Times New Roman", serif';

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'lighthouse-keeper.best';
