// Staged scenes for the screenshots (?shot=decider|battle|sweep|final).
// Each is a real match state posed mid-moment and drawn by the game's
// own renderer. v2 staging: four different compositions, each pushed in
// tight on its subject — v1's four wide shots all read the same at
// thumbnail size, so the decider fills the frame with the house, the
// battle crowds ten stones into the paint, the sweep rides close
// behind the brooms, and the final keeps its dark panel but frames it
// with the big end-of-match stones at the top and bottom rims.
// v3 staging: same four compositions, each refined against one named
// weakness the v2 frames still showed — the decider's slider now sits
// a literal inch off the shot stone with the sweepers flanking it and
// the button visible between them; the battle's guards pull in toward
// the pack under a slightly bigger camera; the sweep's slider rides
// closer to the house with a fourth stone waiting in the paint; the
// final's camera pulls in so the clipped arena board leaves the frame.

import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function baseState() {
  return {
    stones: [],
    particles: [],
    sprayStreaks: [],
    camera: { x: 60, y: SHEET.centreY, scale: 9.2 },
    phase: 'aim',
    endNumber: 1,
    endScores: [],
    totals: { red: 0, yellow: 0 },
    hammer: 'yellow',
    currentTeam: 'red',
    aim: null,
    sweeping: false,
    thrown: null,
    commentary: '',
    endResult: null,
    winnerLine: '',
    time: 1.3,
  };
}

function stone(team, x, y, extras = {}) {
  return Object.assign(makeStone(team, x, y), extras);
}

// A curving travelled path for a posed sliding stone.
function arcPath(x0, y0, x1, y1, bend) {
  const points = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    points.push({
      x: x0 + (x1 - x0) * t,
      y: y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend,
    });
  }
  return points;
}

function ends(list) {
  return list.map(([red, yellow]) => ({ red, yellow }));
}

function totalsOf(endScores) {
  return endScores.reduce(
    (acc, e) => ({ red: acc.red + e.red, yellow: acc.yellow + e.yellow }),
    { red: 0, yellow: 0 },
  );
}

// 1 — The decider: last stone of the match, an inch off the button,
// camera pushed right into the house. Level 7–7 in the tenth, Yellow
// holds the hammer and is sliding the stone the Frostbell rides on.
function deciderScene() {
  const state = baseState();
  state.phase = 'slide';
  state.endNumber = 10;
  state.endScores = ends([[2, 0], [0, 2], [1, 0], [0, 1], [0, 2], [2, 0], [0, 1], [1, 1], [1, 0]]);
  state.totals = totalsOf(state.endScores); // red 7, yellow 7
  state.hammer = 'yellow';
  state.currentTeam = 'yellow';
  state.camera = { x: 102.5, y: SHEET.centreY, scale: 28 };
  const slider = stone('yellow', 102.35, 16.3, {
    spin: 1,
    handleAngle: 0.5,
    path: arcPath(64, 20.6, 102.35, 16.3, -1.5),
  });
  state.stones = [
    stone('red', 105.3, 16.4, { handleAngle: 1.2 }), // shot stone, on the button
    stone('yellow', 107.4, 14.2, { handleAngle: 2.4 }),
    stone('red', 102.0, 20.6, { handleAngle: 0.7 }),
    stone('yellow', 108.9, 18.8, { handleAngle: 1.9 }),
    stone('red', 96.3, 21.9, { handleAngle: 2.9 }), // the last guard
    slider,
  ];
  state.thrown = slider;
  state.sweeping = true;
  state.commentary = "Yellow's last stone of the match — an inch from the button, and the sweepers are dragging it home!";
  return state;
}

// 2 — The traffic jam: eight stones in and around the paint plus two
// guards out front, camera centred on the house. Nobody is throwing
// this second; the crowd of granite is the subject.
function battleScene() {
  const state = baseState();
  state.phase = 'aim';
  state.endNumber = 8;
  state.endScores = ends([[1, 0], [0, 2], [2, 0], [0, 1], [0, 2], [1, 0], [0, 0]]);
  state.totals = totalsOf(state.endScores); // red 4, yellow 5
  state.hammer = 'red';
  state.currentTeam = 'red';
  state.camera = { x: 99, y: SHEET.centreY, scale: 23 };
  state.stones = [
    stone('red', 103.1, 16.1, { handleAngle: 0.8 }), // shot stone
    stone('yellow', 105.6, 18.4, { handleAngle: 2.2 }),
    stone('red', 101.3, 19.3, { handleAngle: 1.5 }),
    stone('yellow', 107.0, 14.8, { handleAngle: 0.3 }),
    stone('red', 99.9, 14.3, { handleAngle: 2.7 }),
    stone('yellow', 102.3, 12.6, { handleAngle: 1.1 }),
    stone('red', 108.9, 19.9, { handleAngle: 2.0 }),
    stone('yellow', 100.2, 22.1, { handleAngle: 0.6 }), // back of the house
    stone('red', 96.9, 16.6, { handleAngle: 1.8 }), // centre guard, pulled in
    stone('yellow', 95.7, 20.4, { handleAngle: 2.5 }), // corner guard, pulled in
  ];
  state.commentary = 'Eight stones in the paint and two guards out front — the eighth end is a traffic jam.';
  return state;
}

// 3 — The sweep: camera riding close behind a light draw while both
// sweepers work it, brush trail across the frame, the house and its
// stones waiting big at the right.
function sweepScene() {
  const state = baseState();
  state.phase = 'slide';
  state.endNumber = 6;
  state.endScores = ends([[1, 0], [0, 2], [2, 0], [0, 1], [1, 0]]);
  state.totals = totalsOf(state.endScores); // red 4, yellow 3
  state.hammer = 'red';
  state.currentTeam = 'red';
  state.camera = { x: 100, y: SHEET.centreY, scale: 24.5 };
  const slider = stone('red', 94.6, 15.9, {
    vx: 13,
    vy: -0.7,
    moving: true,
    spin: -1,
    handleAngle: 0.4,
    path: arcPath(58, 20.4, 94.6, 15.9, -1.2),
  });
  state.stones = [
    stone('red', 103.5, 17.5, { handleAngle: 1.6 }), // draw at the button
    stone('yellow', 105.9, 15.1, { handleAngle: 2.3 }),
    stone('red', 103.0, 21.6, { handleAngle: 0.9 }), // bottom of the house
    stone('yellow', 106.9, 19.9, { handleAngle: 1.4 }), // back right of the house
    slider,
  ];
  state.thrown = slider;
  state.sweeping = true;
  state.commentary = "Red's draw is light — both sweepers are on it, hard, dragging it toward the paint!";
  return state;
}

// 4 — The final: same 8–7 finish as ever, but the camera sits tight on
// the last house so the end-of-match stones frame the dark result
// panel from the top and bottom rims instead of being cut off outside
// the frame.
function finalScene() {
  const state = baseState();
  state.phase = 'over';
  state.endNumber = 11;
  state.endScores = ends([[2, 0], [0, 1], [0, 2], [1, 0], [0, 3], [2, 0], [0, 0], [1, 0], [1, 0], [0, 2]]);
  state.totals = totalsOf(state.endScores); // red 7, yellow 8
  state.hammer = 'yellow';
  state.currentTeam = 'yellow';
  state.camera = { x: 97, y: SHEET.centreY, scale: 22 };
  state.stones = [
    stone('yellow', 102.4, 11.5, { handleAngle: 0.8 }), // top rim of the house
    stone('red', 105.8, 11.3, { handleAngle: 2.1 }),
    stone('yellow', 108.3, 11.6, { handleAngle: 1.3 }),
    stone('red', 101.9, 22.4, { handleAngle: 2.7 }), // bottom rim
    stone('yellow', 105.2, 22.7, { handleAngle: 0.3 }),
    stone('red', 108.1, 21.9, { handleAngle: 1.8 }),
  ];
  state.winnerLine = 'Two in the tenth end steals the Frostbell for Yellow.';
  state.commentary = "That's the match — Yellow takes the Frostbell, 8 to 7.";
  return state;
}

const SCENES = {
  decider: deciderScene,
  battle: battleScene,
  sweep: sweepScene,
  final: finalScene,
};

export function buildScene(name) {
  const build = SCENES[name];
  return build ? build() : null;
}
