// The match rules a skip plays by: which stones count, who scores an
// end, and who holds the hammer (last stone) in the next one.

import { SHEET } from './config.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.centreY);
}

// A stone counts when any part of it overlaps the twelve-foot ring.
export function inHouse(stone) {
  return stone.live && distanceToButton(stone) <= SHEET.houseR + SHEET.stoneR;
}

export function stonesInHouse(stones) {
  return stones
    .filter(inHouse)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
}

// Score a finished end: the team holding the stone nearest the button
// scores one point for each of its stones nearer than the other team's
// best. Returns { team, points } or null for a blank end.
export function scoreEnd(stones) {
  const ranked = stonesInHouse(stones);
  if (ranked.length === 0) return null;
  const winner = ranked[0].team;
  const bestOther = ranked.find((s) => s.team !== winner);
  const limit = bestOther ? distanceToButton(bestOther) : Infinity;
  const points = ranked.filter(
    (s) => s.team === winner && distanceToButton(s) < limit,
  ).length;
  return points > 0 ? { team: winner, points } : null;
}

// The shot stone right now: the live stone nearest the button, or null.
export function shotStone(stones) {
  const ranked = stonesInHouse(stones);
  return ranked.length > 0 ? ranked[0] : null;
}

// After an end: the team that scored throws first next end, so the
// hammer passes to the team that did not score. A blank end keeps it.
export function nextHammer(currentHammer, result) {
  if (!result) return currentHammer;
  return result.team === 'red' ? 'yellow' : 'red';
}

// Who throws the next stone of an end: teams alternate, and the team
// without the hammer throws the end's first stone.
export function teamToThrow(endStonesThrown, hammerTeam) {
  const firstTeam = hammerTeam === 'red' ? 'yellow' : 'red';
  return endStonesThrown % 2 === 0 ? firstTeam : hammerTeam;
}
