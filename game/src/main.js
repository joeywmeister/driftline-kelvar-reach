// Driftline: The Kelvar Reach — the glue. Owns the expedition state, the fixed-step
// loop, scanning / docking / gate logic, damage and endings, and the camera.
// Painting is render.js (the world) and hud.js (the interface).
import { START, STEP, VIEW, SCAN, GATE_DISCOVERIES_REQUIRED } from './config.js';
import { createWorld, bodyById, distanceToBody } from './worlds.js';
import { createStarfield } from './starfield.js';
import { createShip, stepShip, shipSpeed } from './ship.js';
import { applyDiscovery, gateIsOpen, pushLog } from './discoveries.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const SEED = 20261204;
const sfx = createAudio();

function newExpedition() {
  const world = createWorld(SEED);
  const state = {
    mode: 'title',
    started: false,
    time: 0,
    ship: createShip(START.shipX, START.shipY, START.shipAngle),
    fuel: START.fuel, fuelMax: START.fuelMax,
    hull: START.hull, hullMax: START.hullMax,
    data: START.data, credits: START.credits,
    log: [],
    discoveryCount: 0,
    upgrades: { compass: false, charts: false, scanner: false },
    scan: null,
    banner: null,
    prompt: '',
    objective: '',
    waypoint: null,
    particles: [],
    dockCooldown: 0,
    strandTimer: 0,
    loseReason: '',
  };
  pushLog(state, 'Departed Port Siltlight aboard SV Mothlight. Chart the Reach, then thread the Kelvar Gate.');
  return { world, field: createStarfield(SEED), state };
}

let { world, field, state } = newExpedition();
let camera = { x: 0, y: 0 };

function restart() {
  ({ world, field, state } = newExpedition());
  state.mode = 'play';
  state.started = true;
}

function startPlaying() {
  if (state.mode === 'title') {
    state.mode = 'play';
    state.started = true;
    sfx.unlock();
  }
}

const input = createInput(canvas, {
  onConfirm: () => { startPlaying(); },
  onRestart: () => { if (state.mode !== 'title') restart(); },
  onMute: () => { sfx.toggleMute(); },
  onClick: (sx, sy) => {
    sfx.unlock();
    if (state.mode === 'title') { startPlaying(); return; }
    if (state.mode === 'play') {
      state.waypoint = { x: sx + camera.x, y: sy + camera.y };
    }
  },
});
input.attach();

function scanRangeFor(body) {
  return body.r + (state.upgrades.scanner ? SCAN.upgradedRangePad : SCAN.rangePad);
}

function nearestScannable() {
  let best = null;
  let bestD = Infinity;
  for (const body of world.bodies) {
    if (body.discovered || body.kind === 'station') continue;
    const d = distanceToBody(state.ship, body);
    if (d < scanRangeFor(body) && d < bestD) { best = body; bestD = d; }
  }
  return best;
}

function dockAtStation() {
  const missingFuel = state.fuelMax - state.fuel;
  const repair = Math.min(30, state.hullMax - state.hull);
  const cost = Math.min(state.credits, Math.ceil(missingFuel * 0.4) + Math.ceil(repair * 0.5));
  state.credits -= cost;
  state.fuel = state.fuelMax;
  state.hull = Math.min(state.hullMax, state.hull + repair);
  state.dockCooldown = 6;
  pushLog(state, `Port Siltlight: docked, refuelled and patched for ¤${cost}. The dockmaster waves you out.`);
  state.banner = { title: 'DOCKED — PORT SILTLIGHT', text: `Tanks full, hull patched. ${cost} credits to the Survey Guild.`, until: state.time + 4 };
  sfx.dock();
}

function updateScan(dt) {
  state.dockCooldown = Math.max(0, state.dockCooldown - dt);
  const station = bodyById(world, 'siltlight');
  const gate = bodyById(world, 'gate');
  const target = nearestScannable();
  state.prompt = '';

  let action = null; // {body, seconds, run}
  if (target) {
    action = {
      body: target, seconds: state.upgrades.scanner ? SCAN.upgradedSeconds : SCAN.seconds,
      label: `Hold E — scanning ${target.name}`,
      run: () => {
        if (applyDiscovery(state, target)) sfx.discovery();
      },
    };
  } else if (distanceToBody(state.ship, station) < station.r + 130) {
    if (state.dockCooldown <= 0 && (state.fuel < state.fuelMax - 1 || state.hull < state.hullMax)) {
      action = { body: station, seconds: 0.9, label: 'Hold E — dock at Port Siltlight (fuel & repairs)', run: dockAtStation };
    } else {
      state.prompt = 'Port Siltlight — tanks full, hull sound. The Reach awaits.';
    }
  } else if (distanceToBody(state.ship, gate) < scanRangeFor(gate)) {
    if (gateIsOpen(state)) {
      action = {
        body: gate, seconds: 1.2, label: 'Hold E — THREAD THE KELVAR GATE',
        run: () => {
          gate.discovered = true;
          pushLog(state, 'Kelvar Gate: threaded the Gate with the Reach charted. Home is on the other side.');
          state.mode = 'won';
          sfx.win();
        },
      };
    } else {
      state.prompt = `The Kelvar Gate is locked — it needs ${GATE_DISCOVERIES_REQUIRED - state.discoveryCount} more discoveries.`;
    }
  }

  if (action && input.scan) {
    if (!state.scan || state.scan.target !== action.body) {
      state.scan = { target: action.body, progress: 0 };
    }
    state.scan.progress += dt / action.seconds;
    state.prompt = `${action.label} — ${Math.min(99, Math.floor(state.scan.progress * 100))}%`;
    // A tick roughly six times a second while the beam is live, on the mission
    // clock rather than a coin flip, so a held scan always sounds the same.
    state.scanTickClock = (state.scanTickClock || 0) + dt;
    if (state.scanTickClock > 0.16) {
      state.scanTickClock = 0;
      sfx.scanTick();
    }
    if (state.scan.progress >= 1) {
      state.scan = null;
      action.run();
    }
  } else {
    if (action) state.prompt = action.label.replace('Hold E', 'In range: hold E');
    if (state.scan) {
      state.scan.progress -= dt * 1.6;
      if (state.scan.progress <= 0) state.scan = null;
    }
  }
}

function updateObjective() {
  if (gateIsOpen(state)) {
    state.objective = 'The Kelvar Gate is OPEN — fly north-east to it and thread it home.';
    return;
  }
  let best = null;
  let bestD = Infinity;
  for (const body of world.bodies) {
    if (body.discovered || body.kind === 'station') continue;
    const d = distanceToBody(state.ship, body);
    if (d < bestD) { bestD = d; best = body; }
  }
  const need = GATE_DISCOVERIES_REQUIRED - state.discoveryCount;
  state.objective = best
    ? `Chart ${need} more ${need === 1 ? 'discovery' : 'discoveries'} to open the Gate — nearest unscanned: ${best.name}, ${Math.round(bestD)}u.`
    : 'Chart the Reach.';
}

function updatePlay(dt) {
  state.time += dt;
  const events = stepShip(state, world, input, dt);
  for (const event of events) {
    if (event.kind === 'asteroid') {
      state.hull -= 7;
      pushLog(state, 'Hull strike: an Ossuary drift-rock clipped the Mothlight, -7 hull.');
      sfx.thud();
    } else if (event.kind === 'planet') {
      state.hull -= 3;
      pushLog(state, `Hull scrape against ${event.body.name}, -3 hull. The paint remembers.`);
      sfx.thud();
    }
  }
  updateScan(dt);
  updateObjective();

  if (state.hull <= 0) {
    state.hull = 0;
    state.mode = 'lost';
    state.loseReason = 'The hull gave way among the drift-rocks. The Reach keeps another surveyor.';
    sfx.lose();
  } else if (state.fuel <= 0 && shipSpeed(state.ship) < 6) {
    state.strandTimer += dt;
    state.prompt = 'OUT OF FUEL — drifting…';
    if (state.strandTimer > 3) {
      state.mode = 'lost';
      state.loseReason = 'Out of fuel and adrift, the Mothlight cools in the dark. Next time, watch the gauge — and the Port is never far.';
      sfx.lose();
    }
  } else {
    state.strandTimer = 0;
  }

  if (state.waypoint && Math.hypot(state.waypoint.x - state.ship.x, state.waypoint.y - state.ship.y) < 30) {
    state.waypoint = null;
  }
}

function updateCamera() {
  camera.x = Math.min(Math.max(state.ship.x - VIEW.width / 2, 0), 4600 - VIEW.width);
  camera.y = Math.min(Math.max(state.ship.y - VIEW.height / 2, 0), 3200 - VIEW.height);
}

function render() {
  updateCamera();
  drawScene(ctx, state, world, field, VIEW, camera);
  drawHud(ctx, state, world, VIEW);
  if (statusEl) {
    statusEl.textContent = `Driftline: fuel ${Math.ceil(state.fuel)}, hull ${Math.ceil(state.hull)}, data ${state.data}, credits ${state.credits}, discoveries ${state.discoveryCount} of 5.`;
  }
}

// --- Screenshot staging (?shot=<name>&seed=<n>): deterministic scenes for the
// maker's screenshots, frozen after a short simulated run so the frame is the
// game's own rendering of a real mid-expedition moment.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let shotFrozen = false;
if (shotName) {
  const staged = stageShot(shotName, state, world);
  state.started = true;
  if (state.mode === 'title') state.mode = 'play';
  const steps = staged.steps ?? 50;
  for (let i = 0; i < steps; i += 1) {
    state.time += STEP;
    stepShip(state, world, staged.input || {}, STEP);
  }
  if (staged.settle) staged.settle(state, world);
  updateObjective();
  render();
  shotFrozen = true;
  window.__shotReady = true;
}

// --- Main loop: fixed-step physics, one render per animation frame.
let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (shotFrozen) return;
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  accumulator += dt;
  while (accumulator >= STEP) {
    if (state.mode === 'play') updatePlay(STEP);
    else state.time += STEP;
    accumulator -= STEP;
  }
  render();
}
requestAnimationFrame(frame);
