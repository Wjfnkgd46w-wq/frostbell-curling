// Mouse and keyboard input, translated into plain state the match
// controller reads each frame: where the pointer is on the ice, whether
// a charge is being held, and whether the player is sweeping.

import { FOOT_H, VIEW_H } from './config.js';

// The handle selector pills drawn by the HUD, as canvas rectangles.
const PILLS = [
  { spin: -1, x: 16, y: VIEW_H - FOOT_H - 40, w: 122, h: 30 },
  { spin: 1, x: 148, y: VIEW_H - FOOT_H - 40, w: 122, h: 30 },
];

export function createInput(canvas, hooks) {
  const input = {
    mouseX: 900,
    mouseY: 240,
    down: false,
    sweepHeld: false,
  };

  const position = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = position(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });

  canvas.addEventListener('mousedown', (event) => {
    const p = position(event);
    input.down = true;
    const pill = PILLS.find(
      (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h,
    );
    if (pill && hooks.onSpin) {
      hooks.onSpin(pill.spin);
      return;
    }
    if (hooks.onPress) hooks.onPress();
  });

  window.addEventListener('mouseup', () => {
    if (input.down && hooks.onRelease) hooks.onRelease();
    input.down = false;
    input.sweepHeld = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'Space') {
      event.preventDefault();
      if (hooks.onPress) hooks.onPress();
      input.sweepHeld = true;
    }
    if (event.code === 'KeyQ' && hooks.onSpin) hooks.onSpin(-1);
    if (event.code === 'KeyE' && hooks.onSpin) hooks.onSpin(1);
    if (event.code === 'ArrowLeft' && hooks.onNudge) hooks.onNudge(-1);
    if (event.code === 'ArrowRight' && hooks.onNudge) hooks.onNudge(1);
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      if (hooks.onRelease) hooks.onRelease();
      input.sweepHeld = false;
    }
  });

  // Sweeping follows the mouse button or the space bar during a slide.
  Object.defineProperty(input, 'sweeping', {
    get() {
      return input.sweepHeld || input.down;
    },
  });

  return input;
}
