// Pointer and keyboard input. The canvas is scaled to the window, so pointer positions are
// converted back to the game's 1280x720 logical coordinates before anything else sees them.
import { FIELD } from './config.js';

export function createInput(canvas, world, audio, onAction) {
  let hover = { x: 0, y: 0 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    hover = toLogical(event);
    world.hoverAt(hover.x, hover.y);
    canvas.style.cursor = world.state.hover ? 'pointer' : 'default';
  });

  canvas.addEventListener('pointerdown', (event) => {
    audio.unlock();
    const pos = toLogical(event);
    const result = world.clickAt(pos.x, pos.y);
    onAction(result);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Digit1' || event.code === 'Digit2') {
      const index = event.code === 'Digit1' ? 0 : 1;
      const item = world.state.inventory[index];
      if (item) {
        world.state.selected = world.state.selected === item.id ? null : item.id;
        audio.click();
      }
      event.preventDefault();
    } else if (event.code === 'Space' || event.code === 'Enter') {
      audio.unlock();
      const result = world.clickAt(FIELD.width / 2, FIELD.height / 2);
      onAction(result);
      event.preventDefault();
    } else if (event.code === 'KeyM') {
      audio.setMuted(!audio.isMuted());
      event.preventDefault();
    } else if (event.code === 'Escape') {
      world.state.selected = null;
    }
  });

  window.addEventListener('blur', () => {
    world.hoverAt(-1, -1);
  });

  return {
    hover() { return hover; },
  };
}
