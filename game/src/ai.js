// The AI skip. It reads the house the way a club skip does: sit on the
// button when the house is empty, guard when it holds the shot stone,
// take out the stone that is beating it, and curl around a guard that
// is in the way. Its aim and weight carry a seeded human-sized error.

import { SHEET } from './config.js';
import { gauss } from './random.js';
import { inHouse, shotStone } from './rules.js';

function aimFrom(hack, target) {
  return Math.atan2(target.y - hack.y, target.x - hack.x);
}

const HACK = { x: SHEET.hackX, y: SHEET.centreY };

// Decide yellow's next delivery. Returns { angle, power, spin, intent,
// call } where call is the skip's shout for the commentary line.
export function chooseShot(stones, rng, stonesLeftForTeam) {
  const mine = stones.filter((s) => s.live && s.team === 'yellow');
  const theirs = stones.filter((s) => s.live && s.team === 'red');
  const shot = shotStone(stones);
  const houseTheirs = theirs.filter(inHouse);
  const guards = stones.filter(
    (s) => s.live && s.x < SHEET.hogFarX + 6 && s.x > SHEET.hogFarX - 14
      && Math.abs(s.y - SHEET.centreY) < 5,
  );

  let plan;
  if (shot && shot.team === 'red' && houseTheirs.length >= 1) {
    // Beaten at the button: remove the stone that is scoring.
    plan = {
      kind: 'takeout',
      target: { x: shot.x, y: shot.y },
      power: 0.88,
      spin: 0,
      call: 'Take it out!',
      intent: 'Yellow plays the takeout on the red counter',
    };
  } else if (shot && shot.team === 'yellow' && stonesLeftForTeam <= 3) {
    // Holding shot stone late in the end: put a guard in front of it.
    plan = {
      kind: 'guard',
      target: { x: SHEET.houseX - 13, y: SHEET.centreY + gauss(rng) * 1.5 },
      power: 0.24,
      spin: 0,
      call: 'Guard it up',
      intent: 'Yellow guards its shot stone',
    };
  } else if (!shot) {
    // Empty house: draw to the button, curling around any guard.
    const guard = guards.find((g) => g.team === 'red');
    plan = {
      kind: 'draw',
      target: { x: SHEET.houseX, y: SHEET.centreY },
      power: 0.325,
      spin: guard ? (guard.y <= SHEET.centreY ? 1 : -1) : (rng() < 0.5 ? 1 : -1),
      call: 'Draw to the button',
      intent: 'Yellow draws to the button',
    };
  } else if (shot.team === 'red') {
    // Red holds a stone in the house but not shot stone: draw in closer.
    plan = {
      kind: 'draw',
      target: { x: SHEET.houseX - 0.5, y: SHEET.centreY + gauss(rng) },
      power: 0.33,
      spin: rng() < 0.5 ? 1 : -1,
      call: 'Draw it in',
      intent: 'Yellow draws in for shot stone',
    };
  } else {
    // Yellow already holds shot stone: draw a second counter in.
    plan = {
      kind: 'draw',
      target: { x: SHEET.houseX + 1.2, y: SHEET.centreY + 2.2 * (rng() < 0.5 ? 1 : -1) },
      power: 0.335,
      spin: 0,
      call: 'One more in',
      intent: 'Yellow draws for a second counter',
    };
  }

  // Curl bends the stone sideways, so aim off by the bend when spinning:
  // a positive handle drifts toward +y, so the skip aims the other way.
  const drift = plan.spin * 4.2 * (plan.power < 0.5 ? 1 : 0.25);
  const aimPoint = { x: plan.target.x, y: plan.target.y - drift };
  return {
    angle: aimFrom(HACK, aimPoint) + gauss(rng) * 0.006,
    power: Math.min(0.97, Math.max(0.08, plan.power + gauss(rng) * 0.028)),
    spin: plan.spin,
    intent: plan.intent,
    call: plan.call,
    kind: plan.kind,
  };
}
