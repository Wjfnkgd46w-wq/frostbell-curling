// Staged scenes for the screenshots (?shot=cover|aim|takeout|final).
// Each is a real match state posed mid-moment and drawn by the game's
// own renderer: the cover's sliding stone carries the path it travelled,
// the takeout's stones still streak from the hit.

import { SHEET } from './config.js';
import { makeStone, simulatePath } from './physics.js';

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

function coverScene() {
  const state = baseState();
  state.phase = 'slide';
  state.endNumber = 7;
  state.endScores = ends([[2, 0], [0, 1], [1, 0], [0, 2], [2, 0], [0, 1]]);
  state.totals = totalsOf(state.endScores); // red 5, yellow 4
  state.hammer = 'yellow';
  state.currentTeam = 'yellow';
  state.camera = { x: 94, y: SHEET.centreY, scale: 15.2 };
  const slider = stone('yellow', 88.5, 16.1, {
    spin: 1,
    handleAngle: 0.5,
    path: arcPath(28, 18.4, 88.5, 16.1, -1.6),
  });
  state.stones = [
    stone('red', 96.5, 14.9), // guard on the centre line
    stone('red', 103.1, 17.9, { handleAngle: 1.2 }), // draw at the button
    stone('yellow', 105.9, 15.4, { handleAngle: 2.4 }),
    stone('red', 101.4, 21.0, { handleAngle: 0.7 }),
    stone('yellow', 107.6, 19.6, { handleAngle: 1.9 }),
    stone('red', 97.6, 22.6, { handleAngle: 2.9 }), // wide, out of the house
    slider,
  ];
  state.thrown = slider;
  state.sweeping = true;
  state.commentary = "Yellow's last stone of the end — a draw for the tie, and the sweepers are on it!";
  return state;
}

function aimScene() {
  const state = baseState();
  state.phase = 'aim';
  state.endNumber = 3;
  state.endScores = ends([[0, 2], [1, 0]]);
  state.totals = totalsOf(state.endScores); // red 1, yellow 2
  state.hammer = 'red';
  state.currentTeam = 'red';
  state.stones = [
    stone('yellow', 95.0, 18.6, { handleAngle: 0.4 }), // guard
    stone('red', 103.0, 16.3, { handleAngle: 1.6 }),
    stone('yellow', 106.6, 19.9, { handleAngle: 2.2 }),
    stone('red', 99.4, 13.6, { handleAngle: 0.9 }), // wide guard
  ];
  const angle = -0.018;
  const power = 0.335;
  const spin = 1;
  state.aim = {
    angle,
    power,
    spin,
    charging: true,
    preview: simulatePath(SHEET.hackX, SHEET.centreY, angle, power, spin, false),
  };
  state.commentary = 'Red to play, down one — the draw is there if the weight is right.';
  return state;
}

function takeoutScene() {
  const state = baseState();
  state.phase = 'slide';
  state.endNumber = 9;
  state.endScores = ends([[2, 0], [0, 1], [0, 2], [1, 0], [0, 3], [2, 0], [0, 0], [1, 0]]);
  state.totals = totalsOf(state.endScores); // red 6, yellow 6
  state.hammer = 'red';
  state.currentTeam = 'red';
  state.camera = { x: 94, y: SHEET.centreY, scale: 15.2 };
  const hitter = stone('red', 101.6, 16.7, { vx: 16, vy: 1.2, moving: true, handleAngle: 0.2 });
  const victim = stone('yellow', 109.6, 20.8, { vx: 9, vy: 4.6, moving: true, handleAngle: 2.8 });
  state.stones = [
    stone('yellow', 104.3, 17.3, { handleAngle: 1.1 }), // the counter, just clipped
    stone('red', 94.0, 15.3, { handleAngle: 0.5 }), // guard
    stone('yellow', 100.4, 21.9, { handleAngle: 2.0 }),
    stone('red', 105.6, 13.8, { handleAngle: 1.4 }),
    hitter,
    victim,
  ];
  state.thrown = hitter;
  for (let i = 0; i < 9; i++) {
    const a = -0.9 + i * 0.33;
    state.sprayStreaks.push({
      x: 103.4 + Math.cos(a) * 1.2,
      y: 17.2 + Math.sin(a) * 1.2,
      angle: a,
      len: 1.1 + (i % 3) * 0.5,
    });
  }
  state.commentary = 'Takeout! The yellow counter is spun clean out of the house!';
  return state;
}

function finalScene() {
  const state = baseState();
  state.phase = 'over';
  state.endNumber = 11;
  state.endScores = ends([[2, 0], [0, 1], [0, 2], [1, 0], [0, 3], [2, 0], [0, 0], [1, 0], [1, 0], [0, 2]]);
  state.totals = totalsOf(state.endScores); // red 7, yellow 8
  state.hammer = 'yellow';
  state.currentTeam = 'yellow';
  state.stones = [
    stone('yellow', 104.2, 17.1, { handleAngle: 0.8 }), // shot stone
    stone('yellow', 102.6, 19.3, { handleAngle: 2.1 }),
    stone('red', 105.8, 15.2, { handleAngle: 1.3 }),
    stone('yellow', 107.9, 18.9, { handleAngle: 2.7 }),
    stone('red', 100.9, 20.6, { handleAngle: 0.3 }),
    stone('red', 95.8, 16.0, { handleAngle: 1.8 }), // the last guard
  ];
  state.winnerLine = 'Two in the tenth end steals the Frostbell for Yellow.';
  state.commentary = "That's the match — Yellow takes the Frostbell, 8 to 7.";
  return state;
}

const SCENES = {
  cover: coverScene,
  aim: aimScene,
  takeout: takeoutScene,
  final: finalScene,
};

export function buildScene(name) {
  const build = SCENES[name];
  return build ? build() : null;
}
