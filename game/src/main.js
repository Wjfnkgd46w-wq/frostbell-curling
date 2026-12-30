// Frostbell Curling: the match controller. It runs the turn order, the
// charge-and-release delivery, the slide (with sweeping), the AI's
// turns, end scoring and the camera, and draws every frame through the
// renderer and HUD. Opened with ?shot=cover|aim|takeout|final it poses
// one staged scene instead, which is how the entry's screenshots are
// taken.

import { ENDS_IN_MATCH, PHYSICS, SHEET, STONES_PER_TEAM, VIEW_H, VIEW_W } from './config.js';
import { chooseShot } from './ai.js';
import { createInput } from './input.js';
import { anyMoving, makeStone, settleStones, simulatePath, stepStones, throwStone } from './physics.js';
import { mulberry32 } from './random.js';
import { createRenderer } from './render.js';
import { drawAimUi, drawEndPanel, drawFooter, drawGameOver, drawParticles, drawScoreboard } from './hud.js';
import { nextHammer, scoreEnd, teamToThrow } from './rules.js';
import { buildScene } from './shots.js';

const canvas = document.getElementById('ice');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const renderer = createRenderer(canvas);
const params = new URLSearchParams(window.location.search);
const fast = Math.max(1, Number(params.get('fast') || 1));
const shotScene = params.get('shot') ? buildScene(params.get('shot')) : null;

const OVERVIEW = { x: 60, y: SHEET.centreY, scale: 9.2 };
const HOUSE_CAM = { x: 100, y: SHEET.centreY, scale: 13.2 };

function newMatch() {
  return {
    stones: [],
    particles: [],
    sprayStreaks: [],
    camera: { ...OVERVIEW },
    phase: 'aim', // aim | aiAim | slide | rest | endbreak | over
    endNumber: 1,
    endScores: [],
    totals: { red: 0, yellow: 0 },
    hammer: 'red', // red holds the first end's hammer
    currentTeam: 'yellow', // set by startEnd below
    thrownThisEnd: 0,
    aim: null,
    sweeping: false,
    thrown: null,
    commentary: '',
    endResult: null,
    winnerLine: '',
    time: 0,
    aiTimer: 0,
    restTimer: 0,
    aiPlan: null,
    rng: mulberry32((Date.now() % 2147483647) || 7),
  };
}

const state = shotScene || newMatch();
let chargeDir = 1;
let lastSpin = 1;

function totalStones() {
  return STONES_PER_TEAM * 2;
}

function startEnd() {
  state.stones = [];
  state.thrown = null;
  state.thrownThisEnd = 0;
  state.currentTeam = teamToThrow(0, state.hammer);
  state.commentary = state.endNumber === 1
    ? 'First end. Yellow opens; red holds the hammer.'
    : `End ${state.endNumber}. ${state.currentTeam === 'red' ? 'Red' : 'Yellow'} to open, hammer: ${state.hammer}.`;
  startTurn();
}

function startTurn() {
  state.aim = {
    angle: -0.01,
    power: 0,
    spin: lastSpin,
    charging: false,
    preview: null,
  };
  if (state.currentTeam === 'yellow') {
    state.phase = 'aiAim';
    state.aiTimer = 1.0;
    state.aiPlan = chooseShot(state.stones, state.rng, STONES_PER_TEAM - Math.floor(state.thrownThisEnd / 2));
  } else {
    state.phase = 'aim';
  }
}

function deliver(angle, power, spin) {
  const stone = makeStone(state.currentTeam, SHEET.hackX, SHEET.centreY);
  throwStone(stone, angle, power, spin);
  state.stones.push(stone);
  state.thrown = stone;
  state.sweeping = false;
  state.phase = 'slide';
  state.aim = null;
}

function finishSlide() {
  state.stones = settleStones(state.stones, state.thrown);
  state.thrownThisEnd += 1;
  state.phase = 'rest';
  state.restTimer = 0.75;
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endScores[state.endNumber - 1] = {
    red: result && result.team === 'red' ? result.points : 0,
    yellow: result && result.team === 'yellow' ? result.points : 0,
  };
  if (result) state.totals[result.team] += result.points;
  state.hammer = nextHammer(state.hammer, result);
  state.endResult = result || { team: null, points: 0 };
  state.endNumber += 1;
  state.phase = 'endbreak';
  state.restTimer = 3.0;
}

function advance() {
  if (state.thrownThisEnd >= totalStones()) {
    finishEnd();
    return;
  }
  state.currentTeam = teamToThrow(state.thrownThisEnd, state.hammer);
  startTurn();
}

function aiWantsSweep() {
  const t = state.thrown;
  if (!t || t.team !== 'yellow') return false;
  const v = Math.hypot(t.vx, t.vy);
  return t.x < SHEET.houseX - 5 && v < 10.5 && v > 1.6;
}

function spawnSpray(x, y, strength) {
  const n = 8 + Math.floor(strength * 10);
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 1.5 + state.rng() * 4.5 * strength;
    state.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.55,
      maxLife: 0.55,
      size: 0.16 + state.rng() * 0.2,
    });
  }
}

function spawnSweepSparkle() {
  const t = state.thrown;
  if (!t) return;
  state.particles.push({
    x: t.x + 2.6 + state.rng() * 0.8,
    y: t.y + (state.rng() - 0.5) * 3.4,
    vx: -1 - state.rng() * 1.5,
    vy: (state.rng() - 0.5) * 1.4,
    life: 0.4,
    maxLife: 0.4,
    size: 0.12 + state.rng() * 0.14,
  });
}

const input = createInput(canvas, {
  onPress() {
    if (shotScene) return;
    if (state.phase === 'over') {
      Object.assign(state, newMatch());
      startEnd();
      return;
    }
    if (state.phase === 'aim' && state.aim) {
      state.aim.charging = true;
      chargeDir = 1;
      state.aim.power = 0;
    }
  },
  onRelease() {
    if (shotScene) return;
    if (state.phase === 'aim' && state.aim && state.aim.charging) {
      const { angle, power, spin } = state.aim;
      lastSpin = spin;
      deliver(angle, Math.max(0.05, power), spin);
    }
  },
  onSpin(spin) {
    if (state.aim) state.aim.spin = spin;
  },
  onNudge(dir) {
    if (state.aim) state.aim.angle += dir * 0.004;
  },
});

function mouseWorld() {
  const cam = state.camera;
  return {
    x: cam.x + (input.mouseX - VIEW_W / 2) / cam.scale,
    y: cam.y + (input.mouseY - 255) / cam.scale,
  };
}

function update(dt) {
  state.time += dt;

  // Particles drift and fade in every phase.
  for (const fx of state.particles) {
    fx.life -= dt;
    fx.x += fx.vx * dt;
    fx.y += fx.vy * dt;
  }
  state.particles = state.particles.filter((fx) => fx.life > 0);

  if (shotScene) return;

  if (state.phase === 'aim' && state.aim) {
    const mw = mouseWorld();
    const angle = Math.atan2(mw.y - SHEET.centreY, mw.x - SHEET.hackX);
    state.aim.angle = Math.max(-0.17, Math.min(0.17, angle));
    if (state.aim.charging) {
      state.aim.power += chargeDir * (dt / 1.05);
      if (state.aim.power >= 1) { state.aim.power = 1; chargeDir = -1; }
      if (state.aim.power <= 0) { state.aim.power = 0; chargeDir = 1; }
    }
    state.aim.preview = simulatePath(
      SHEET.hackX, SHEET.centreY,
      state.aim.angle, Math.max(0.05, state.aim.power || 0.34), state.aim.spin, false,
    );
  }

  if (state.phase === 'aiAim') {
    state.aiTimer -= dt;
    if (state.aim && state.aiPlan) {
      state.aim.angle = state.aiPlan.angle;
      state.aim.power = state.aiPlan.power;
      state.aim.spin = state.aiPlan.spin;
      state.aim.preview = simulatePath(
        SHEET.hackX, SHEET.centreY,
        state.aiPlan.angle, state.aiPlan.power, state.aiPlan.spin, false,
      );
    }
    if (state.aiTimer <= 0 && state.aiPlan) {
      state.commentary = `${state.aiPlan.intent} — "${state.aiPlan.call}!"`;
      const plan = state.aiPlan;
      state.aiPlan = null;
      deliver(plan.angle, plan.power, plan.spin);
    }
  }

  if (state.phase === 'slide') {
    const simDt = dt * PHYSICS.simSpeed * fast;
    const steps = Math.max(1, Math.round(simDt / (1 / 240)));
    const stepDt = simDt / steps;
    state.sweeping = state.thrown && state.thrown.team === 'red'
      ? input.sweeping
      : aiWantsSweep();
    for (let i = 0; i < steps; i++) {
      const events = stepStones(state.stones, stepDt, state.sweeping, state.thrown);
      for (const ev of events) spawnSpray(ev.x, ev.y, ev.strength);
    }
    if (state.sweeping) {
      spawnSweepSparkle();
      spawnSweepSparkle();
    }
    if (!anyMoving(state.stones)) finishSlide();
  }

  if (state.phase === 'rest' || state.phase === 'endbreak') {
    state.restTimer -= dt;
    if (state.restTimer <= 0) {
      if (state.phase === 'endbreak') {
        if (state.endNumber > ENDS_IN_MATCH) {
          state.phase = 'over';
          const { red, yellow } = state.totals;
          state.winnerLine = red === yellow
            ? 'Level after ten — an extra end would be needed at a real rink.'
            : `${red > yellow ? 'Red takes' : 'Yellow takes'} the Frostbell by ${Math.abs(red - yellow)}.`;
        } else {
          startEnd();
        }
      } else {
        advance();
      }
    }
  }

  // Camera: overview to aim, follow the slide, settle on the house.
  let target = OVERVIEW;
  if (state.phase === 'slide' && state.thrown) {
    const t = state.thrown;
    target = {
      x: Math.max(38, Math.min(100, t.x + 16)),
      y: SHEET.centreY,
      scale: t.x > 52 ? 13.2 : 10.6,
    };
  } else if (state.phase === 'rest' || state.phase === 'endbreak') {
    target = HOUSE_CAM;
  }
  const k = Math.min(1, dt * 3.2);
  state.camera.x += (target.x - state.camera.x) * k;
  state.camera.y += (target.y - state.camera.y) * k;
  state.camera.scale += (target.scale - state.camera.scale) * k;
}

function draw() {
  const { ctx } = renderer;
  renderer.drawSheet(state.camera);
  if (state.thrown && state.phase === 'slide') renderer.drawTrail(state.camera, state.thrown);
  const sorted = [...state.stones].sort((a, b) => a.y - b.y);
  for (const stone of sorted) renderer.drawStone(state.camera, stone);
  if (state.sweeping && state.thrown && (state.phase === 'slide' || shotScene)) {
    renderer.drawSweeper(state.camera, state.thrown, -1, state.time);
    renderer.drawSweeper(state.camera, state.thrown, 1, state.time);
  }
  drawParticles(ctx, state);
  if ((state.phase === 'aim' || state.phase === 'aiAim') && state.aim) {
    drawAimUi(ctx, state);
  }
  drawScoreboard(ctx, state);
  drawFooter(ctx, state);
  if (state.phase === 'endbreak') drawEndPanel(ctx, state);
  if (state.phase === 'over') drawGameOver(ctx, state);
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

if (!shotScene) startEnd();
window.__frostbell = {
  snapshot() {
    return {
      phase: state.phase,
      endNumber: state.endNumber,
      thrownThisEnd: state.thrownThisEnd,
      stones: state.stones.length,
      totals: { ...state.totals },
      currentTeam: state.currentTeam,
    };
  },
};
requestAnimationFrame(frame);
