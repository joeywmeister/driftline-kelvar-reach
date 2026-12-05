// Driftline: The Kelvar Reach — tuning constants for the whole game.
// Everything the designers (us) might want to rebalance lives here and nowhere else.

export const WORLD = {
  width: 4600,
  height: 3200,
};

export const SHIP = {
  radius: 13,
  turnRate: 3.6, // radians per second
  thrustAccel: 235, // units per second squared while the main drive burns
  brakeDamp: 2.6, // velocity multiplier decay per second while braking
  driftKeep: 0.995, // velocity kept per fixed step when coasting (space is slippery)
  thrustFuelPerSecond: 3.1,
  brakeFuelPerSecond: 1.1,
  collisionDamageCooldown: 0.9,
};

export const SCAN = {
  rangePad: 185, // how far past a body's rim the survey scanner still reaches
  upgradedRangePad: 300,
  seconds: 2.3, // hold-to-scan duration
  upgradedSeconds: 1.5,
};

export const START = {
  fuel: 100,
  fuelMax: 100,
  hull: 100,
  hullMax: 100,
  data: 0,
  credits: 25,
  shipX: 700,
  shipY: 2660,
  shipAngle: -0.7,
};

export const GATE_DISCOVERIES_REQUIRED = 5;

export const STEP = 1 / 120; // fixed physics step, seconds

export const VIEW = {
  width: 1280,
  height: 800,
};
