// The game state and rules: a small point-and-click adventure. Momo the cat keeps the
// lighthouse on Gull Rock. The lamp has gone out in a storm and a ship is coming: find the
// brass key under the doormat, open the old sea chest, take the matches, and light the lamp
// before the ship reaches the rocks.
//
// Every interaction goes through clickAt(x, y), so the screenshot stager plays the same real
// rules a player does.
import { FIELD, HOTSPOTS, SHIP_TIME, STEP, DIALOGUE, INVENTORY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';

export const EVENT_NONE = 0;
export const EVENT_DIALOGUE = 1;
export const EVENT_PICKUP = 2;
export const EVENT_WIN = 4;
export const EVENT_LOSE = 8;
export const EVENT_UNLOCK = 16;

const LINES = {
  opening: { who: 'Momo', text: 'The lamp is out and a ship is coming through the storm! Find the key, open the chest, and light the lamp!' },
  catIdle: { who: 'Momo', text: 'Don’t just stand there — the ship won’t wait for us!' },
  catHint: { who: 'Momo', text: 'I always hide the spare key under the doormat. Old habit.' },
  chestLocked: { who: 'Momo', text: 'Locked tight. The key must be somewhere nearby…' },
  chestNeedsKey: { who: 'Momo', text: 'The chest is locked. It needs the brass key.' },
  matKey: { who: 'Momo', text: 'Under the mat — the brass key! I knew I left it somewhere.' },
  matEmpty: { who: 'Momo', text: 'Just the mat. The key is already in my pocket.' },
  chestOpen: { who: 'Momo', text: 'The chest creaks open. Inside: a box of matches, still dry!' },
  matchesTaken: { who: 'Momo', text: 'Matches, safe in my pocket. Now — the lamp!' },
  lampDark: { who: 'Momo', text: 'The lamp is dark. I need a flame to light it.' },
  lampLit: { who: 'Momo', text: 'Strike! The lamp flares to life — the beam sweeps the sea!' },
  lampAlready: { who: 'Momo', text: 'The lamp is burning bright. Look at that beam go!' },
  win: { who: 'Momo', text: 'The light is back! The ship sees the beam and turns to safe water. We did it!' },
  lose: { who: 'Momo', text: 'Oh no — the ship is on the rocks… Let’s try again, faster this time!' },
  chestEmpty: { who: 'Momo', text: 'The chest is empty now. The matches are with me.' },
};

export function createWorld(random) {
  const state = {
    phase: SCREEN_TITLE,
    time: 0,
    shipX: 1260,
    shipSafe: false,
    lampLit: false,
    beamAngle: -0.5,
    keyFound: false,
    matLifted: false,
    chestOpen: false,
    matchesTaken: false,
    inventory: [],
    selected: null,
    dialogue: null,
    hover: null,
    hoverPos: { x: 0, y: 0 },
    rain: [],
    wonAt: 0,
    winTimer: 0,
    playSeconds: 0,
  };

  // Rain streaks: seeded positions, so a fixed seed paints the same storm.
  for (let i = 0; i < 90; i += 1) {
    state.rain.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      len: 14 + random() * 16,
      speed: 420 + random() * 260,
    });
  }

  function hasItem(id) {
    return state.inventory.some((item) => item.id === id);
  }

  function say(key) {
    state.dialogue = LINES[key];
    return EVENT_DIALOGUE;
  }

  function startGame() {
    state.phase = SCREEN_PLAY;
    state.playSeconds = 0;
    say('opening');
  }

  function winGame() {
    state.phase = SCREEN_WON;
    state.wonAt = state.time;
    say('win');
    return EVENT_WIN;
  }

  function loseGame() {
    state.phase = SCREEN_LOST;
    say('lose');
    return EVENT_LOSE;
  }

  function reset() {
    state.phase = SCREEN_TITLE;
    state.time = 0;
    state.shipX = 1260;
    state.shipSafe = false;
    state.lampLit = false;
    state.beamAngle = -0.5;
    state.keyFound = false;
    state.matLifted = false;
    state.chestOpen = false;
    state.matchesTaken = false;
    state.inventory = [];
    state.selected = null;
    state.dialogue = null;
    state.hover = null;
    state.wonAt = 0;
    state.winTimer = 0;
    state.playSeconds = 0;
  }

  function useKeyOnChest() {
    state.chestOpen = true;
    state.selected = null;
    return say('chestOpen') | EVENT_UNLOCK;
  }

  function takeMatches() {
    state.matchesTaken = true;
    state.inventory.push({ id: 'matches', name: 'Matches' });
    state.selected = 'matches';
    return say('matchesTaken');
  }

  function lightLamp() {
    state.lampLit = true;
    state.shipSafe = true;
    state.selected = null;
    say('lampLit');
    return EVENT_DIALOGUE;
  }

  function interact(id) {
    if (id === 'mat') {
      if (!state.keyFound) {
        state.keyFound = true;
        state.matLifted = true;
        state.inventory.push({ id: 'key', name: 'Brass key' });
        state.selected = 'key';
        return say('matKey') | EVENT_PICKUP;
      }
      return say('matEmpty');
    }
    if (id === 'chest') {
      if (!state.chestOpen) {
        if (state.selected === 'key' || hasItem('key')) return useKeyOnChest();
        return say('chestLocked');
      }
      if (!state.matchesTaken) return takeMatches() | EVENT_PICKUP;
      return say('chestEmpty');
    }
    if (id === 'lamp') {
      if (state.lampLit) return say('lampAlready');
      if (state.selected === 'matches' || hasItem('matches')) return lightLamp();
      return say('lampDark');
    }
    if (id === 'cat') {
      if (!state.keyFound) return say('catHint');
      return say('catIdle');
    }
    return EVENT_NONE;
  }

  function hitHotspot(x, y) {
    for (const id of ['lamp', 'chest', 'mat', 'cat']) {
      const h = HOTSPOTS[id];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return id;
    }
    return null;
  }

  function hitInventory(x, y) {
    if (y < INVENTORY.y || y > INVENTORY.y + INVENTORY.h) return null;
    const slotW = 150;
    for (let i = 0; i < state.inventory.length; i += 1) {
      const sx = INVENTORY.x + 96 + i * (slotW + 10);
      if (x >= sx && x <= sx + slotW) return state.inventory[i].id;
    }
    return null;
  }

  function clickAt(x, y) {
    if (state.phase === SCREEN_TITLE) {
      startGame();
      return EVENT_DIALOGUE;
    }
    if (state.phase === SCREEN_WON || state.phase === SCREEN_LOST) {
      // The win/lose card's button sits centre-screen; any click there restarts.
      if (x >= 490 && x <= 790 && y >= 500 && y <= 548) {
        reset();
        startGame();
        return EVENT_DIALOGUE;
      }
      return EVENT_NONE;
    }
    if (state.dialogue) {
      // A click anywhere while a line is showing dismisses it (unless it picks an item).
      const item = hitInventory(x, y);
      if (item) {
        state.selected = state.selected === item ? null : item;
        state.dialogue = null;
        return EVENT_NONE;
      }
      state.dialogue = null;
      return EVENT_NONE;
    }
    const item = hitInventory(x, y);
    if (item) {
      state.selected = state.selected === item ? null : item;
      return EVENT_NONE;
    }
    const hot = hitHotspot(x, y);
    if (hot) return interact(hot);
    state.selected = null;
    return EVENT_NONE;
  }

  function hoverAt(x, y) {
    if (state.phase !== SCREEN_PLAY || state.dialogue) {
      state.hover = null;
      return;
    }
    state.hover = hitHotspot(x, y) || hitInventory(x, y) || null;
    state.hoverPos = { x, y };
  }

  function step(dt) {
    state.time += dt;
    if (state.phase === SCREEN_PLAY) state.playSeconds += dt;
    // Rain falls and wraps.
    for (const drop of state.rain) {
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * 0.18 * dt;
      if (drop.y > FIELD.height) {
        drop.y = -20;
        drop.x = random() * (FIELD.width + 100);
      }
    }
    // The beam sweeps once the lamp is lit.
    if (state.lampLit) state.beamAngle += dt * 0.55;
    // The ship sails in from the right while the lamp is dark; it turns away once lit.
    // It covers the 560 px from the horizon to the rocks in SHIP_TIME seconds.
    if (!state.lampLit && state.phase === SCREEN_PLAY) {
      state.shipX -= (560 / SHIP_TIME) * dt;
      if (state.shipX <= 700) return loseGame();
    } else if (state.lampLit && state.shipX < 1260) {
      state.shipX += 40 * dt;
    }
    // A few seconds of beam, then the win card.
    if (state.lampLit && state.phase === SCREEN_PLAY) {
      state.winTimer += dt;
      if (state.winTimer > 2.5) return winGame();
    }
    return EVENT_NONE;
  }

  return {
    state,
    reset,
    startGame,
    clickAt,
    hoverAt,
    step,
    hasItem,
    say,
  };
}
