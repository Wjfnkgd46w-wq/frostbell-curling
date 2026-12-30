// Heads-up display: the club scoreboard with an end-by-end grid, the
// commentary line, the aiming furniture (preview arc, weight bar, handle
// selector) and the end-of-end and final panels.

import { ENDS_IN_MATCH, FOOT_H, HUD_H, SHEET, TEAMS, VIEW_H, VIEW_W, weightName } from './config.js';
import { worldToScreen } from './render.js';

const INK = '#101a23';
const PAPER = '#e9f1f4';
const FAINT = '#8fa5b0';
const GOLD = '#e8c766';

export function drawScoreboard(ctx, state) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, HUD_H - 2, VIEW_W, 2);

  // Wordmark and the end in play.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = GOLD;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText('FROSTBELL', 16, 27);
  ctx.fillStyle = PAPER;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText('C U R L I N G   C L U B', 17, 43);
  ctx.fillStyle = FAINT;
  ctx.font = '600 12px system-ui, sans-serif';
  const endLabel = state.phase === 'over'
    ? 'FINAL RESULT'
    : `END ${Math.min(state.endNumber, ENDS_IN_MATCH)} OF ${ENDS_IN_MATCH}`;
  ctx.fillText(endLabel, 17, 59);

  // The grid: one column an end, the scoring team's points in its row.
  const gridX = 268;
  const labelW = 58;
  const cellW = 46;
  const totW = 58;
  const headY = 14;
  const rowH = 20;
  ctx.textAlign = 'center';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = FAINT;
  for (let e = 0; e < ENDS_IN_MATCH; e++) {
    ctx.fillText(String(e + 1), gridX + labelW + cellW * e + cellW / 2, headY);
  }
  ctx.fillText('TOT', gridX + labelW + cellW * ENDS_IN_MATCH + totW / 2, headY);

  const rows = ['red', 'yellow'];
  rows.forEach((teamId, ri) => {
    const team = TEAMS[teamId];
    const y = headY + 20 + rowH * ri;
    // Team chip and name.
    ctx.fillStyle = team.handle;
    ctx.beginPath();
    ctx.roundRect(gridX + 2, y - 11, 12, 12, 3);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(team.name, gridX + 18, y + 1);
    ctx.textAlign = 'center';
    // To-throw marker.
    if (state.phase !== 'over' && state.currentTeam === teamId) {
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.moveTo(gridX - 8, y - 5);
      ctx.lineTo(gridX - 1, y);
      ctx.lineTo(gridX - 8, y + 5);
      ctx.fill();
    }
    ctx.font = '600 13px system-ui, sans-serif';
    for (let e = 0; e < ENDS_IN_MATCH; e++) {
      const cx = gridX + labelW + cellW * e + cellW / 2;
      const rec = state.endScores[e];
      if (e === state.endNumber - 1 && state.phase !== 'over') {
        ctx.fillStyle = 'rgba(232,199,102,0.16)';
        ctx.fillRect(gridX + labelW + cellW * e + 2, y - 14, cellW - 4, rowH - 1);
      }
      if (!rec) {
        ctx.fillStyle = 'rgba(143,165,176,0.4)';
        ctx.fillText('·', cx, y + 1);
      } else if (rec[teamId] > 0) {
        ctx.fillStyle = PAPER;
        ctx.fillText(String(rec[teamId]), cx, y + 1);
      } else {
        ctx.fillStyle = 'rgba(143,165,176,0.55)';
        ctx.fillText('0', cx, y + 1);
      }
    }
    // Running total.
    ctx.fillStyle = GOLD;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(
      String(state.totals[teamId]),
      gridX + labelW + cellW * ENDS_IN_MATCH + totW / 2,
      y + 2,
    );
    // Row rule.
    ctx.fillStyle = 'rgba(233,241,244,0.14)';
    ctx.fillRect(gridX, y + 6, labelW + cellW * ENDS_IN_MATCH + totW, 1);
  });

  // Hammer tag on the right.
  const hx = gridX + labelW + cellW * ENDS_IN_MATCH + totW + 26;
  ctx.textAlign = 'left';
  ctx.fillStyle = FAINT;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText('HAMMER', hx, 20);
  const hammer = TEAMS[state.hammer];
  ctx.fillStyle = hammer.handle;
  ctx.beginPath();
  ctx.roundRect(hx, 26, 14, 14, 3);
  ctx.fill();
  ctx.fillStyle = PAPER;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(hammer.name, hx + 20, 38);
  ctx.fillStyle = FAINT;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('last stone of the end', hx, 55);
}

export function drawFooter(ctx, state) {
  const y = VIEW_H - FOOT_H;
  ctx.fillStyle = INK;
  ctx.fillRect(0, y, VIEW_W, FOOT_H);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PAPER;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(state.commentary || '', 16, y + FOOT_H / 2 + 1, 760);
  ctx.textAlign = 'right';
  ctx.fillStyle = FAINT;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(
    'Move mouse to aim · hold click to charge, release to throw · Q / E handle · hold SPACE in the slide to sweep',
    VIEW_W - 16,
    y + FOOT_H / 2 + 1,
  );
}

export function drawAimUi(ctx, state) {
  const aim = state.aim;
  if (!aim) return;
  // The preview arc: the ghost of the delivery, dashed in the throwing
  // team's colour over a pale halo so it reads against the centre line.
  if (aim.preview && aim.preview.length > 1) {
    ctx.save();
    for (const [style, width] of [['rgba(255,255,255,0.6)', 5.5], [TEAMS[state.currentTeam].handle, 2.6]]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.setLineDash([9, 8]);
      ctx.beginPath();
      aim.preview.forEach((pt, i) => {
        const p = worldToScreen(state.camera, pt.x, pt.y);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const end = aim.preview[aim.preview.length - 1];
    const ep = worldToScreen(state.camera, end.x, end.y);
    ctx.strokeStyle = 'rgba(20,40,55,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, SHEET.stoneR * state.camera.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Handle selector pills, bottom left of the sheet.
  const pills = [
    { spin: -1, label: 'OUT-TURN', arrow: '⟲', x: 16 },
    { spin: 1, label: 'IN-TURN', arrow: '⟳', x: 148 },
  ];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pill of pills) {
    const active = aim.spin === pill.spin;
    ctx.fillStyle = active ? 'rgba(16,26,35,0.92)' : 'rgba(16,26,35,0.55)';
    ctx.beginPath();
    ctx.roundRect(pill.x, VIEW_H - FOOT_H - 40, 122, 30, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.fillStyle = active ? GOLD : PAPER;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(`${pill.arrow} ${pill.label}`, pill.x + 61, VIEW_H - FOOT_H - 24);
  }

  // Weight bar: four called weights, filled to the charged power.
  const barX = 430;
  const barW = 470;
  const barY = VIEW_H - FOOT_H - 34;
  const zones = [
    { upTo: 0.22, name: 'GUARD', colour: '#7fb069' },
    { upTo: 0.45, name: 'DRAW', colour: '#4d96ff' },
    { upTo: 0.68, name: 'BOARD', colour: '#e8b81c' },
    { upTo: 1.01, name: 'TAKEOUT', colour: '#c2262f' },
  ];
  ctx.textAlign = 'center';
  let from = 0;
  for (const zone of zones) {
    const w = (Math.min(zone.upTo, 1) - from) * barW;
    const x = barX + from * barW;
    ctx.fillStyle = zone.colour;
    ctx.globalAlpha = aim.power >= from ? 0.95 : 0.35;
    ctx.fillRect(x, barY, w - 2, 15);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(16,26,35,0.85)';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillText(zone.name, x + w / 2, barY + 8);
    from = zone.upTo;
  }
  const markerX = barX + aim.power * barW;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(markerX - 1.5, barY - 5, 3, 25);
  ctx.fillStyle = INK;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(
    aim.charging ? `WEIGHT: ${weightName(aim.power)}` : 'HOLD CLICK TO CHARGE THE WEIGHT',
    barX,
    barY - 12,
  );
}

export function drawParticles(ctx, state) {
  for (const fx of state.particles) {
    const p = worldToScreen(state.camera, fx.x, fx.y);
    const a = Math.max(0, fx.life / fx.maxLife);
    ctx.fillStyle = `rgba(255,255,255,${0.75 * a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, fx.size * state.camera.scale * a + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Posed ice chips for the staged scenes.
  for (const streak of state.sprayStreaks || []) {
    const p = worldToScreen(state.camera, streak.x, streak.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(
      p.x + Math.cos(streak.angle) * streak.len * state.camera.scale,
      p.y + Math.sin(streak.angle) * streak.len * state.camera.scale,
    );
    ctx.stroke();
  }
}

export function drawEndPanel(ctx, state) {
  const result = state.endResult;
  if (!result) return;
  panel(ctx, 500, 118);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`END ${state.endNumber - 1} COMPLETE`, VIEW_W / 2, VIEW_H / 2 - 34);
  ctx.fillStyle = PAPER;
  ctx.font = '700 30px Georgia, serif';
  const headline = result.points === 0
    ? 'BLANK END — NO SCORE'
    : `${TEAMS[result.team].name} SCORES ${result.points}`;
  ctx.fillText(headline, VIEW_W / 2, VIEW_H / 2 + 2);
  ctx.fillStyle = FAINT;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(
    `Red ${state.totals.red} — Yellow ${state.totals.yellow} · hammer: ${TEAMS[state.hammer].name}`,
    VIEW_W / 2,
    VIEW_H / 2 + 30,
  );
}

export function drawGameOver(ctx, state) {
  panel(ctx, 620, 168);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('THE FROSTBELL — FINAL', VIEW_W / 2, VIEW_H / 2 - 52);
  ctx.fillStyle = PAPER;
  ctx.font = '700 34px Georgia, serif';
  const { red, yellow } = state.totals;
  const headline = red === yellow
    ? `DRAWN MATCH, ${red} — ${yellow}`
    : `${red > yellow ? 'RED' : 'YELLOW'} WINS ${Math.max(red, yellow)} — ${Math.min(red, yellow)}`;
  ctx.fillText(headline, VIEW_W / 2, VIEW_H / 2 - 12);
  ctx.fillStyle = FAINT;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(
    state.winnerLine || 'Ten ends played. The sheet is swept and still.',
    VIEW_W / 2,
    VIEW_H / 2 + 20,
  );
  ctx.fillStyle = GOLD;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('CLICK TO PLAY AGAIN', VIEW_W / 2, VIEW_H / 2 + 52);
}

function panel(ctx, w, h) {
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2;
  ctx.fillStyle = 'rgba(13,22,30,0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}
