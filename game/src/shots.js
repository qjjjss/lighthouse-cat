// The screenshot scenes behind ?shot=start|play|lit|end. Each one plays the real rules
// forward from a fresh world by calling the same clickAt the player uses, so every frame is
// what a real play-through looks like, and the same seed always gives the same frame.
import { STEP, HOTSPOTS } from './config.js';
import { SCREEN_PLAY, SCREEN_WON } from './world.js';

function centre(id) {
  const h = HOTSPOTS[id];
  return { x: h.x + h.w / 2, y: h.y + h.h / 2 };
}

function runSteps(world, seconds) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i += 1) world.step(STEP);
}

/** Play the full puzzle chain: mat -> key, chest + key -> open, chest -> matches, lamp + matches -> lit. */
function solvePuzzle(world) {
  const mat = centre('mat');
  world.clickAt(mat.x, mat.y);
  world.state.dialogue = null;
  const chest = centre('chest');
  world.clickAt(chest.x, chest.y);
  world.state.dialogue = null;
  world.clickAt(chest.x, chest.y);
  world.state.dialogue = null;
}

/**
 * Set `world` to the named scene (start, play, lit or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  world.startGame();
  if (name === 'start') {
    // Opening line showing, nothing picked up yet.
    runSteps(world, 2);
    return { screen: SCREEN_PLAY };
  }
  // The opening line is showing; a real player's first click dismisses it, so the
  // staged clicks below start from a clear dialogue, exactly as a player would.
  world.state.dialogue = null;
  solvePuzzle(world);
  if (name === 'play') {
    // Both objects in the inventory, chest open, lamp still dark, hint line showing.
    world.say('chestOpen');
    runSteps(world, 2);
    return { screen: SCREEN_PLAY };
  }
  const lamp = centre('lamp');
  world.clickAt(lamp.x, lamp.y);
  if (name === 'lit') {
    // The lamp just flared: beam sweeping, lit line showing.
    runSteps(world, 1.2);
    return { screen: SCREEN_PLAY };
  }
  // end: let the beam sweep until the win card appears.
  runSteps(world, 4);
  return { screen: world.state.phase === SCREEN_WON ? SCREEN_WON : SCREEN_PLAY };
}
