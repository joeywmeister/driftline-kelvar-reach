// What a scan finds at each body, what it pays, and how it changes the expedition.
// Discoveries are not just points: they refuel you, repair you, upgrade the scanner,
// chart the sector, and point you at the next decision. The Gate needs five of them.
import { GATE_DISCOVERIES_REQUIRED } from './config.js';

export const DISCOVERIES = {
  threnody: {
    title: 'Cryo-Methane Veins',
    log: 'Threnody: scooped cryo-methane ice, +30 fuel. The crust really is mostly fuel.',
    data: 10, credits: 0, fuel: 30, hull: 0,
  },
  veyra: {
    title: 'The Chorus Ferns',
    log: 'Veyra Prime: recorded the Chorus Ferns singing at dusk, +18 data. Spore compass fitted.',
    data: 18, credits: 0, fuel: 0, hull: 0, upgrade: 'compass',
  },
  cinder: {
    title: 'A Pearl of Molten Glass',
    log: 'Cinder Hollow: lifted a magma pearl from the caldera, +40 credits. Gloves strongly advised.',
    data: 6, credits: 40, fuel: 0, hull: 0,
  },
  auric: {
    title: 'Lattice Crystal Harvest',
    log: 'Auric Shoal: cut three lattice crystals, +65 credits. The shoal is already regrowing them.',
    data: 8, credits: 65, fuel: 0, hull: 0,
  },
  ossuary: {
    title: "The Navigator's Charts",
    log: "Ossuary Reef: recovered a dead navigator's charts, +25 data. Every body in the Reach is now charted.",
    data: 25, credits: 10, fuel: 0, hull: 0, upgrade: 'charts',
  },
  siltmother: {
    title: 'The Abyssal Answer',
    log: 'Mother Silt: something below answered our song, +22 data. Sealing plankton patched the hull, +12.',
    data: 22, credits: 0, fuel: 0, hull: 12,
  },
  choir: {
    title: 'Choir Resonance Array',
    log: 'Glass Choir: tuned the shards into a resonance array. Scanner range and speed upgraded.',
    data: 14, credits: 0, fuel: 0, hull: 0, upgrade: 'scanner',
  },
};

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `T+${mm}:${ss}`;
}

export function pushLog(state, text) {
  state.log.push({ t: state.time, text });
  if (state.log.length > 40) state.log.shift();
}

// Applies the discovery for `body` to the expedition state and returns the record,
// or null when the body has no scan discovery (station and gate are handled apart).
export function applyDiscovery(state, body) {
  const found = DISCOVERIES[body.id];
  if (!found || body.discovered) return null;
  body.discovered = true;
  state.discoveryCount += 1;
  state.data += found.data;
  state.credits += found.credits;
  state.fuel = Math.min(state.fuelMax, state.fuel + found.fuel);
  state.hull = Math.min(state.hullMax, state.hull + found.hull);
  if (found.upgrade) state.upgrades[found.upgrade] = true;
  pushLog(state, found.log);
  state.banner = { title: `DISCOVERY — ${found.title}`, text: `${body.name} charted. ${state.discoveryCount} of ${GATE_DISCOVERIES_REQUIRED} finds needed to open the Kelvar Gate.`, until: state.time + 5 };
  return found;
}

export function gateIsOpen(state) {
  return state.discoveryCount >= GATE_DISCOVERIES_REQUIRED;
}
