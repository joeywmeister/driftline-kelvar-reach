// Screenshot scenes behind ?shot=cover|survey|deep|complete. Each scene puts the
// expedition into a real mid-game state — discoveries already logged, resources
// already spent, the ship placed by hand — then main.js runs the real physics
// forward for a fixed number of steps under a scripted input, so every frame is
// the game's own rendering of a moment that play can actually reach.
import { bodyById } from './worlds.js';
import { DISCOVERIES, pushLog } from './discoveries.js';

// Marks a body discovered exactly as a finished scan would, at a given log time.
function chart(state, world, id, atTime) {
  const body = bodyById(world, id);
  const found = DISCOVERIES[id];
  if (!body || !found || body.discovered) return;
  body.discovered = true;
  state.discoveryCount += 1;
  state.data += found.data;
  state.credits += found.credits;
  if (found.upgrade) state.upgrades[found.upgrade] = true;
  const keepTime = state.time;
  state.time = atTime;
  pushLog(state, found.log);
  state.time = keepTime;
}

function placeShip(state, x, y, angle, vx = 0, vy = 0) {
  state.ship.x = x;
  state.ship.y = y;
  state.ship.angle = angle;
  state.ship.vx = vx;
  state.ship.vy = vy;
}

export function stageShot(name, state, world) {
  if (name === 'survey') return stageSurvey(state, world);
  if (name === 'deep') return stageDeep(state, world);
  if (name === 'complete') return stageComplete(state, world);
  return stageCover(state, world);
}

// The cover: the Mothlight under thrust toward Veyra Prime, the Chorus Ferns just
// charted — ship, planet, gauges, minimap and a working discovery log in one frame.
function stageCover(state, world) {
  state.time = 372;
  chart(state, world, 'threnody', 96);
  chart(state, world, 'veyra', 372);
  state.fuel = 64;
  state.hull = 92;
  placeShip(state, 972, 1872, 0.62, 42, 26);
  return {
    input: { turn: 0, thrust: true, brake: false },
    steps: 42,
    settle(s) {
      const veyra = DISCOVERIES.veyra;
      s.banner = { title: `DISCOVERY — ${veyra.title}`, text: 'Veyra Prime charted. 2 of 5 finds needed to open the Kelvar Gate.', until: s.time + 999 };
    },
  };
}

// Mid-scan over the ice moon Threnody: the beam is out, the ring is two-thirds
// closed, and the log is still almost empty — the expedition just beginning.
function stageSurvey(state, world) {
  state.time = 148;
  state.fuel = 88;
  placeShip(state, 606, 884, 0.85, 18, 10);
  const threnody = bodyById(world, 'threnody');
  pushLog(state, 'Threnody: cryo-methane signature rising through the ice. Holding position to scan.');
  return {
    input: { turn: 0, thrust: false, brake: false },
    steps: 24,
    settle(s) {
      s.scan = { target: threnody, progress: 0.66 };
      s.prompt = 'Hold E — scanning Threnody — 66%';
    },
  };
}

// Deep in the Reach: four finds charted, fuel down to a third of a tank, the ship
// drifting the Ossuary Reef where the charts were won. Routing is now a decision.
function stageDeep(state, world) {
  state.time = 905;
  chart(state, world, 'threnody', 96);
  chart(state, world, 'veyra', 372);
  chart(state, world, 'auric', 588);
  chart(state, world, 'ossuary', 861);
  state.fuel = 31;
  state.hull = 64;
  state.credits -= 42; // a refuel and a patch at Port Siltlight, honestly spent
  placeShip(state, 2740, 2210, -0.5, -34, 20);
  return {
    input: { turn: 0, thrust: false, brake: false },
    steps: 30,
    settle(s) {
      s.prompt = 'Drift-rock field — the Ossuary Reef. One more discovery opens the Gate.';
    },
  };
}

// The ending: five discoveries charted, the Gate threaded, the expedition home.
function stageComplete(state, world) {
  state.time = 1184;
  chart(state, world, 'threnody', 96);
  chart(state, world, 'veyra', 372);
  chart(state, world, 'auric', 588);
  chart(state, world, 'ossuary', 861);
  chart(state, world, 'choir', 1047);
  state.fuel = 22;
  state.hull = 71;
  state.credits -= 42;
  const gate = bodyById(world, 'gate');
  gate.discovered = true;
  pushLog(state, 'Kelvar Gate: threaded the Gate with the Reach charted. Home is on the other side.');
  placeShip(state, 4148, 566, -0.9, 12, -8);
  state.mode = 'won';
  return { input: { turn: 0, thrust: false, brake: false }, steps: 18 };
}
