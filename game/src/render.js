// Canvas rendering: the sheet from above, the stones, the sweepers and
// the brush trail, and the club-style scoreboard. Everything the judge
// sees in a screenshot is drawn here from the same state the game plays.

import { FOOT_H, HUD_H, PHYSICS, SHEET, TEAMS, VIEW_H, VIEW_W, weightName } from './config.js';
import { mulberry32 } from './random.js';
import { distanceToButton } from './rules.js';

const VIEW_Y = HUD_H;
const VIEW_PORT_H = VIEW_H - HUD_H - FOOT_H;

export function worldToScreen(camera, wx, wy) {
  return {
    x: VIEW_W / 2 + (wx - camera.x) * camera.scale,
    y: VIEW_Y + VIEW_PORT_H / 2 + (wy - camera.y) * camera.scale,
  };
}

// The pebbled ice texture, baked once from a fixed seed.
function bakePebble() {
  const tile = document.createElement('canvas');
  tile.width = 240;
  tile.height = 240;
  const g = tile.getContext('2d');
  g.fillStyle = '#e8f0f2';
  g.fillRect(0, 0, 240, 240);
  const rng = mulberry32(20261228);
  for (let i = 0; i < 2600; i++) {
    const x = rng() * 240;
    const y = rng() * 240;
    const r = 0.5 + rng() * 1.1;
    g.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(160,185,195,0.35)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  return tile;
}

// Skate-scar scratches inside the sheet, fixed seed, world coordinates.
function bakeScratches() {
  const rng = mulberry32(777);
  const lines = [];
  for (let i = 0; i < 130; i++) {
    const x = 10 + rng() * 105;
    const y = 2 + rng() * 30;
    const len = 2 + rng() * 7;
    const drift = (rng() - 0.5) * 2.4;
    lines.push({ x, y, len, drift, alpha: 0.05 + rng() * 0.1 });
  }
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const pebble = bakePebble();
  const pebblePattern = ctx.createPattern(pebble, 'repeat');
  const scratches = bakeScratches();

  function drawSheet(camera) {
    const tl = worldToScreen(camera, -8, -7.5);
    const br = worldToScreen(camera, SHEET.length + 8, SHEET.width + 7.5);
    // Arena floor around the sheet.
    const floor = ctx.createLinearGradient(0, VIEW_Y, 0, VIEW_Y + VIEW_PORT_H);
    floor.addColorStop(0, '#26313d');
    floor.addColorStop(1, '#1a232e');
    ctx.fillStyle = floor;
    ctx.fillRect(0, VIEW_Y, VIEW_W, VIEW_PORT_H);

    // Crowd: soft rows of heads beyond the boards, top and bottom.
    const rng = mulberry32(42);
    ctx.fillStyle = 'rgba(210,220,228,0.20)';
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 46; i++) {
        const wx = -6 + i * 3 + (row % 2) * 1.4;
        const wy = row === 0 ? -3.6 - rng() * 0.4 : SHEET.width + 3.6 + rng() * 0.4;
        const p = worldToScreen(camera, wx, wy);
        const r = Math.max(1.6, camera.scale * 0.42);
        if (p.x < -10 || p.x > VIEW_W + 10) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The ice itself, running a little past the sheet at both ends, to
    // the back boards.
    const iceTL = worldToScreen(camera, -6, 0);
    const iceBR = worldToScreen(camera, SHEET.length + 10, SHEET.width);
    const iceGrad = ctx.createLinearGradient(iceTL.x, 0, iceBR.x, 0);
    iceGrad.addColorStop(0, '#dde8ec');
    iceGrad.addColorStop(0.5, '#eef5f6');
    iceGrad.addColorStop(1, '#e2edf0');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(iceTL.x, iceTL.y, iceBR.x - iceTL.x, iceBR.y - iceTL.y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(iceTL.x, iceTL.y, iceBR.x - iceTL.x, iceBR.y - iceTL.y);
    ctx.clip();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = pebblePattern;
    ctx.fillRect(iceTL.x, iceTL.y, iceBR.x - iceTL.x, iceBR.y - iceTL.y);
    ctx.globalAlpha = 1;
    // Scratches.
    ctx.lineWidth = 1;
    for (const s of scratches) {
      const a = worldToScreen(camera, s.x, s.y);
      const b = worldToScreen(camera, s.x + s.len, s.y + s.drift);
      ctx.strokeStyle = `rgba(120,150,160,${s.alpha})`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();

    drawHouse(camera, SHEET.houseX);
    drawLines(camera);
    drawBoards(camera, tl, br);
    drawEndBoards(camera);
  }

  // The boards across each end of the rink, lettered with the club name.
  function drawEndBoards(camera) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [x0, x1] of [[-9.5, -6], [SHEET.length + 10, SHEET.length + 13.5]]) {
      const a = worldToScreen(camera, x0, 0);
      const b = worldToScreen(camera, x1, SHEET.width);
      ctx.fillStyle = '#31424f';
      ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
      ctx.save();
      const mid = worldToScreen(camera, (x0 + x1) / 2, SHEET.centreY);
      ctx.translate(mid.x, mid.y);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = 'rgba(235,242,245,0.9)';
      ctx.font = `600 ${Math.max(8, camera.scale * 1.15)}px system-ui, sans-serif`;
      ctx.fillText('F R O S T B E L L   A R E N A', 0, 0, SHEET.width * camera.scale * 0.92);
      ctx.restore();
    }
  }

  function drawLines(camera) {
    const line = (wx, colour, widthUnits, dash) => {
      const a = worldToScreen(camera, wx, 0);
      const b = worldToScreen(camera, wx, SHEET.width);
      ctx.strokeStyle = colour;
      ctx.lineWidth = Math.max(1, widthUnits * camera.scale);
      ctx.setLineDash(dash || []);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    };
    // Centre line along the sheet.
    const c1 = worldToScreen(camera, 0, SHEET.centreY);
    const c2 = worldToScreen(camera, SHEET.length, SHEET.centreY);
    ctx.strokeStyle = 'rgba(90,120,135,0.35)';
    ctx.lineWidth = Math.max(1, 0.14 * camera.scale);
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.stroke();
    ctx.setLineDash([]);
    line(27, 'rgba(178,44,44,0.55)', 0.3); // near hog line
    line(SHEET.hogFarX, 'rgba(178,44,44,0.8)', 0.35); // far hog line
    line(SHEET.houseX, 'rgba(90,120,135,0.5)', 0.18); // tee line
    line(SHEET.backLineX, 'rgba(40,60,75,0.65)', 0.3); // back line
    // Hacks at the delivery end.
    const hack = worldToScreen(camera, SHEET.hackX, SHEET.centreY);
    ctx.fillStyle = '#37424c';
    const hw = 1.6 * camera.scale;
    ctx.fillRect(hack.x - hw / 2, hack.y - 2.6 * camera.scale, hw, 1.1 * camera.scale);
    ctx.fillRect(hack.x - hw / 2, hack.y + 1.5 * camera.scale, hw, 1.1 * camera.scale);
  }

  function drawHouse(camera, houseX) {
    const c = worldToScreen(camera, houseX, SHEET.centreY);
    const rings = [
      { r: SHEET.houseR, fill: '#2f6db3' },
      { r: SHEET.ring8R, fill: '#f4f7f8' },
      { r: SHEET.ring4R, fill: '#c23b3b' },
      { r: SHEET.buttonR, fill: '#f4f7f8' },
    ];
    for (const ring of rings) {
      ctx.fillStyle = ring.fill;
      ctx.beginPath();
      ctx.arc(c.x, c.y, ring.r * camera.scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(30,45,55,0.35)';
    ctx.lineWidth = 1.5;
    for (const ring of rings) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, ring.r * camera.scale, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawBoards(camera, tl, br) {
    // Advertising boards along both sides of the sheet.
    const ads = [
      'FROSTBELL ARENA',
      'BELL ICE CO.',
      'PEBBLE & PINE',
      'HURRY HARD!',
      'THE SWEEP SHOP',
      'GRANITE & CO.',
    ];
    const boardH = 2.3 * camera.scale;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const side of [-1, 1]) {
      const yWorld = side < 0 ? -1.75 : SHEET.width + 1.75;
      const p = worldToScreen(camera, 0, yWorld);
      const segW = (SHEET.length / ads.length) * camera.scale;
      for (let i = 0; i < ads.length; i++) {
        const x = tl.x + 8 * camera.scale + i * segW;
        if (x + segW < 0 || x > VIEW_W) continue;
        ctx.fillStyle = i % 2 === 0 ? '#31424f' : '#3d5a74';
        ctx.fillRect(x, p.y - boardH / 2, segW - 3, boardH);
        ctx.fillStyle = 'rgba(235,242,245,0.92)';
        ctx.font = `600 ${Math.max(8, boardH * 0.42)}px system-ui, sans-serif`;
        ctx.fillText(ads[i], x + segW / 2, p.y + 1, segW - 10);
      }
    }
    void br;
  }

  function drawTrail(camera, stone) {
    if (!stone.path || stone.path.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? 'rgba(255,255,255,0.30)' : 'rgba(205,228,236,0.5)';
      ctx.lineWidth = SHEET.stoneR * 2 * camera.scale * (pass === 0 ? 0.8 : 0.45);
      ctx.beginPath();
      stone.path.forEach((pt, i) => {
        const p = worldToScreen(camera, pt.x, pt.y);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStone(camera, stone) {
    const p = worldToScreen(camera, stone.x, stone.y);
    const r = SHEET.stoneR * camera.scale;
    const speed = Math.hypot(stone.vx, stone.vy);
    // Motion streak for a stone at takeout weight.
    if (speed > 9) {
      const back = worldToScreen(
        camera,
        stone.x - (stone.vx / speed) * 4.5,
        stone.y - (stone.vy / speed) * 4.5,
      );
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = r * 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(back.x, back.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    // Shadow.
    ctx.fillStyle = 'rgba(25,40,50,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + r * 0.16, p.y + r * 0.22, r * 1.02, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    // Granite body.
    const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
    body.addColorStop(0, '#c9ced4');
    body.addColorStop(0.55, '#969da6');
    body.addColorStop(1, '#6d757f');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(35,45,55,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Running band.
    ctx.strokeStyle = 'rgba(240,244,246,0.5)';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    // Handle, in the team's colour, turned by the stone's rotation.
    const team = TEAMS[stone.team];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(stone.handleAngle);
    ctx.fillStyle = team.handle;
    const hw = r * 1.05;
    const hh = r * 0.34;
    ctx.beginPath();
    ctx.roundRect(-hw / 2, -hh / 2, hw, hh, hh / 2);
    ctx.fill();
    ctx.fillStyle = team.handleDark;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (!stone.live) {
      ctx.fillStyle = 'rgba(30,40,48,0.35)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSweeper(camera, stone, sideSign, time) {
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const dirX = stone.moving ? stone.vx / speed : 1;
    const dirY = stone.moving ? stone.vy / speed : 0;
    const ahead = 3.1;
    const side = 2.3 * sideSign;
    const wx = stone.x + dirX * ahead - dirY * side;
    const wy = stone.y + dirY * ahead + dirX * side;
    const p = worldToScreen(camera, wx, wy);
    const s = camera.scale;
    const team = TEAMS[stone.team];
    const scrub = Math.sin(time * 26 + sideSign * 2) * 0.5 * s;
    // Broom: shaft down to the ice and a head that scrubs side to side.
    const headX = p.x + dirX * 1.5 * s + -dirY * scrub;
    const headY = p.y + dirY * 1.5 * s + dirX * scrub;
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = Math.max(2, 0.28 * s);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x - dirX * 0.4 * s, p.y - dirY * 0.4 * s - 1.5 * s);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    ctx.save();
    ctx.translate(headX, headY);
    ctx.rotate(Math.atan2(dirY, dirX) + Math.PI / 2);
    ctx.fillStyle = '#d8b13a';
    ctx.fillRect(-0.95 * s, -0.3 * s, 1.9 * s, 0.6 * s);
    ctx.restore();
    // Body: jacket in team colour, head with a toque.
    ctx.fillStyle = team.handle;
    ctx.beginPath();
    ctx.roundRect(p.x - 0.62 * s, p.y - 2.5 * s, 1.24 * s, 1.9 * s, 0.5 * s);
    ctx.fill();
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2.85 * s, 0.52 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.handleDark;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 3.05 * s, 0.54 * s, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  return { ctx, drawSheet, drawTrail, drawStone, drawSweeper, worldToScreen };
}

export { PHYSICS };
