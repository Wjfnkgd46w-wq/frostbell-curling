// Frostbell Curling: sheet geometry, physics tuning and team colours.
// One world unit is a stylised pace of ice; the overview camera fits the
// whole sheet into the 1280x480 canvas with room for the arena around it.

export const VIEW_W = 1280;
export const VIEW_H = 480;
export const HUD_H = 64; // scoreboard band at the top of the canvas
export const FOOT_H = 34; // commentary and controls band at the bottom

export const SHEET = {
  length: 120, // x from 0 (delivery end) to 120 (far boards)
  width: 34, // y from 0 to 34, centre line at 17
  centreY: 17,
  hackX: 7, // where a delivered stone starts
  houseX: 104, // the button (tee) of the far house
  houseR: 6, // twelve-foot ring radius
  ring8R: 4, // eight-foot ring radius
  ring4R: 2, // four-foot ring radius
  buttonR: 0.75,
  hogFarX: 83, // a stone must fully cross this line to stay in play
  backLineX: 110.5, // a stone touching this line is out
  stoneR: 1.45,
};

export const PHYSICS = {
  friction: 1.55, // ice deceleration, units per second squared
  sweepFrictionFactor: 0.78, // sweeping sheds about a fifth of the friction
  sweepCurlFactor: 0.55, // and mostly straightens the curl
  curlAccel: 0.22, // lateral acceleration at full handle, late in the slide
  restitution: 0.96, // stone on stone bounce
  stopSpeed: 0.07, // below this a stone is at rest
  minPowerSpeed: 11, // delivery speed at power 0
  maxPowerSpeed: 31, // delivery speed at power 1
  simSpeed: 1.75, // the match runs a little faster than real time
};

export const TEAMS = {
  red: {
    id: 'red',
    name: 'RED',
    handle: '#c2262f',
    handleDark: '#7e1420',
    label: 'You',
  },
  yellow: {
    id: 'yellow',
    name: 'YELLOW',
    handle: '#e8b81c',
    handleDark: '#9a7410',
    label: 'Skip AI',
  },
};

export const STONES_PER_TEAM = 8;
export const ENDS_IN_MATCH = 10;

// Weight zones on the power bar, as a skip calls them.
export const WEIGHT_ZONES = [
  { upTo: 0.22, name: 'GUARD' },
  { upTo: 0.45, name: 'DRAW' },
  { upTo: 0.68, name: 'BOARD' },
  { upTo: 1.01, name: 'TAKEOUT' },
];

export function powerToSpeed(power) {
  return PHYSICS.minPowerSpeed + power * (PHYSICS.maxPowerSpeed - PHYSICS.minPowerSpeed);
}

export function weightName(power) {
  for (const zone of WEIGHT_ZONES) if (power <= zone.upTo) return zone.name;
  return 'TAKEOUT';
}
