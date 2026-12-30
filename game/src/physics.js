// Stone physics: a delivered stone slides with friction, curls toward
// its handle late in the run, loses less ice to sweeping, and trades
// momentum with any stone it meets. Everything here is pure and steppable
// from Node, so the delivery weights can be tuned headlessly.

import { PHYSICS, SHEET, powerToSpeed } from './config.js';

export function makeStone(team, x, y) {
  return {
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    spin: 0, // -1, 0 or 1: the handle the stone was thrown with
    handleAngle: 0, // visual rotation of the handle, radians
    moving: false,
    live: true, // false once the stone is ruled out of play
    swept: 0, // seconds this stone has been swept, for the trail record
  };
}

export function speedOf(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function throwStone(stone, angle, power, spin) {
  const v = powerToSpeed(power);
  stone.vx = Math.cos(angle) * v;
  stone.vy = Math.sin(angle) * v;
  stone.spin = spin;
  stone.moving = true;
  stone.touched = false; // set when this delivery strikes another stone
  stone.thrownSpeed = v;
  stone.path = [{ x: stone.x, y: stone.y }];
  return stone;
}

// Advance every moving stone by dt seconds. `sweeping` is true while the
// delivering team brushes the delivered stone (passed in, so a stone it
// struck and set moving is never the swept one). Returns collision
// events ({x, y, strength}) so the renderer can throw up ice spray.
export function stepStones(stones, dt, sweeping, delivered) {
  const events = [];
  const thrown = delivered || stones.find((s) => s.moving);
  for (const stone of stones) {
    if (!stone.moving) continue;
    const v = speedOf(stone);
    if (v <= 0) {
      stone.moving = false;
      continue;
    }
    const isSwept = sweeping && stone === thrown;
    if (isSwept) stone.swept += dt;

    // Friction along the line of travel.
    const friction = PHYSICS.friction * (isSwept ? PHYSICS.sweepFrictionFactor : 1);
    const drop = friction * dt;
    const scale = Math.max(0, v - drop) / v;
    stone.vx *= scale;
    stone.vy *= scale;

    // Curl: a lateral push toward the handle, growing as the stone slows.
    if (stone.spin !== 0) {
      const vNow = speedOf(stone);
      const late = 1 - Math.min(1, vNow / (stone.thrownSpeed || vNow)) * 0.55;
      const curl = PHYSICS.curlAccel * stone.spin * late * (isSwept ? PHYSICS.sweepCurlFactor : 1);
      const nx = -stone.vy / (vNow || 1);
      const ny = stone.vx / (vNow || 1);
      stone.vx += nx * curl * dt;
      stone.vy += ny * curl * dt;
    }

    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.handleAngle += stone.spin * dt * (0.6 + v * 0.05);
    if (stone.path && stone.path.length < 400) {
      const last = stone.path[stone.path.length - 1];
      if (Math.hypot(stone.x - last.x, stone.y - last.y) > 1.2) {
        stone.path.push({ x: stone.x, y: stone.y });
      }
    }
    if (speedOf(stone) < PHYSICS.stopSpeed) {
      stone.vx = 0;
      stone.vy = 0;
      stone.moving = false;
    }
  }

  // Stone on stone: equal masses, almost elastic, positional separation.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      if (!a.live || !b.live) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = SHEET.stoneR * 2;
      if (dist === 0 || dist >= minDist) continue;
      if (!a.moving && !b.moving) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const relVx = b.vx - a.vx;
      const relVy = b.vy - a.vy;
      const relAlong = relVx * nx + relVy * ny;
      if (relAlong < 0) {
        const impulse = (-(1 + PHYSICS.restitution) * relAlong) / 2;
        a.vx -= impulse * nx;
        a.vy -= impulse * ny;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
        a.moving = speedOf(a) > PHYSICS.stopSpeed;
        b.moving = speedOf(b) > PHYSICS.stopSpeed;
        if (!a.moving) { a.vx = 0; a.vy = 0; }
        if (!b.moving) { b.vx = 0; b.vy = 0; }
        if (thrown && (a === thrown || b === thrown)) thrown.touched = true;
        events.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, -relAlong / 14) });
      }
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving);
}

// Rule the stones after everything stops: a stone that never crossed the
// far hog line (and touched nothing) is removed, one that reached the
// back line or left the sheet sideways is out.
export function settleStones(stones, thrownStone) {
  for (const stone of stones) {
    if (!stone.live) continue;
    if (stone.x - SHEET.stoneR > SHEET.backLineX) stone.live = false;
    if (stone.y < SHEET.stoneR * 0.4 || stone.y > SHEET.width - SHEET.stoneR * 0.4) stone.live = false;
  }
  if (thrownStone && thrownStone.live) {
    const crossed = thrownStone.x + SHEET.stoneR >= SHEET.hogFarX;
    if (!crossed && !thrownStone.touched) thrownStone.live = false;
  }
  return stones.filter((s) => s.live);
}

// Ghost-run one delivery with no other stones on the sheet, for the aim
// preview: returns the points of the arc and where the stone stops.
export function simulatePath(x, y, angle, power, spin, sweeping) {
  const ghost = makeStone('red', x, y);
  throwStone(ghost, angle, power, spin);
  const points = [{ x, y }];
  const dt = 1 / 60;
  let guard = 0;
  while (ghost.moving && guard++ < 60 * 40) {
    stepStones([ghost], dt, sweeping);
    const last = points[points.length - 1];
    if (Math.hypot(ghost.x - last.x, ghost.y - last.y) > 2) {
      points.push({ x: ghost.x, y: ghost.y });
    }
  }
  points.push({ x: ghost.x, y: ghost.y });
  return points;
}
