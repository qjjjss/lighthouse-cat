// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is there.
// The game moves between four screens: title, play, won and lost.
//
// ?seed=N fixes the storm's random pattern. ?shot=start|play|lit|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_WIN, EVENT_LOSE, EVENT_PICKUP, EVENT_UNLOCK, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WON, SCREEN_LOST } from './world.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const audio = createAudio();
const renderer = createRenderer(canvas);

// Exposed for play-testing: the live state and a way to read the phase.
window.__game = { world, state: world.state };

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

function announce(message) {
  status.textContent = message;
}

function onAction(result) {
  if (result & EVENT_PICKUP) audio.pickup();
  else if (result & EVENT_UNLOCK) audio.clunk();
  else if (result & EVENT_WIN) audio.win();
  else if (result & EVENT_LOSE) audio.lose();
  else audio.click();
  if (world.state.dialogue) announce(`${world.state.dialogue.who}: ${world.state.dialogue.text}`);
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    world.state.muted = audio.isMuted();
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(canvas, world, audio, onAction);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const prevPhase = world.state.phase;
    while (accumulator >= STEP) {
      world.step(STEP);
      accumulator -= STEP;
      if (world.state.phase !== prevPhase) break;
    }
    if (world.state.phase !== prevPhase) {
      if (world.state.phase === SCREEN_WON) {
        onAction(EVENT_WIN);
        const seconds = Math.round(world.state.playSeconds);
        if (best === 0 || seconds < best) {
          best = seconds;
          saveBest(best);
        }
        announce(`You win! The light is back. Finished in ${seconds} seconds.`);
      } else if (world.state.phase === SCREEN_LOST) {
        onAction(EVENT_LOSE);
        announce('Too late — the ship reached the rocks. Try again.');
      }
    }
    world.state.muted = audio.isMuted();
    renderer.draw(world.state, world.state.phase);
  }

  announce('The Lighthouse Cat. Click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
