// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Sea horizon and cliff top, in logical pixels. */
export const SEA_Y = 400;
export const GROUND_Y = 520;

/** UI bands at the bottom of the screen. */
export const DIALOGUE = { x: 24, y: 620, w: 1232, h: 52 };
export const INVENTORY = { x: 24, y: 676, w: 1232, h: 40 };

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'lighthouse-cat.best-seconds';

/** The ship takes this long to reach the rocks if the lamp stays dark. */
export const SHIP_TIME = 120;

/** Hotspot rectangles (logical pixels) in the scene. */
export const HOTSPOTS = {
  lamp: { x: 196, y: 82, w: 118, h: 84, label: 'Lamp room' },
  chest: { x: 386, y: 548, w: 104, h: 72, label: 'Old sea chest' },
  mat: { x: 216, y: 598, w: 96, h: 24, label: 'Doormat' },
  cat: { x: 556, y: 520, w: 110, h: 100, label: 'Momo the cat' },
};

export const PALETTE = {
  skyTop: '#0d2233',
  skyMid: '#16364e',
  skyLow: '#1d4a63',
  seaDeep: '#0e2f42',
  sea: '#155066',
  seaFoam: '#bfe3d8',
  cliff: '#3a2f26',
  cliffTop: '#5d4a33',
  tower: '#f2e7d0',
  towerRed: '#c65a4a',
  towerShade: '#d9c8a8',
  lampGlass: '#2a2118',
  lampGlow: '#ffd98a',
  lampBeam: '#ffe9b0',
  wood: '#7a5230',
  woodDark: '#5a3a20',
  brass: '#d9a441',
  cat: '#e8a34c',
  catDark: '#b97a2e',
  catCream: '#f7e3c0',
  panel: '#1c130c',
  panelEdge: '#8a6a42',
  text: '#f7ead0',
  muted: '#b9a888',
  gold: '#ffcf5c',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_HAND = '"Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive';
