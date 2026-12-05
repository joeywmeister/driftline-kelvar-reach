// The Kelvar Reach sector: nine hand-placed bodies worth flying to, plus a drifting
// asteroid reef. Each body carries its own palette and art style so a single frame
// reads as real, distinct places — never coloured circles with labels.
import { mulberry32, range } from './random.js';

export const BODY_DEFS = [
  {
    id: 'siltlight', name: 'Port Siltlight', kind: 'station', style: 'station',
    x: 520, y: 2580, r: 44,
    tagline: 'Ring dock of the Survey Guild. Fuel, patch kits, gossip.',
    colours: { base: '#8fa3b8', dark: '#4c5a6a', light: '#d7e6f2', glow: '#ffd98a' },
  },
  {
    id: 'veyra', name: 'Veyra Prime', kind: 'planet', style: 'jungle',
    x: 1180, y: 2020, r: 94,
    tagline: 'A green world that hums at night. Nobody has recorded the song.',
    colours: { base: '#2e8f5b', dark: '#14532d', light: '#8fe3a8', glow: '#c8ffb0' },
  },
  {
    id: 'threnody', name: 'Threnody', kind: 'planet', style: 'ice',
    x: 780, y: 1020, r: 66,
    tagline: 'An ice moon ringing a dead star lane. Its crust is mostly fuel.',
    colours: { base: '#a8d4e6', dark: '#4d7fa0', light: '#ffffff', glow: '#dff6ff' },
  },
  {
    id: 'cinder', name: 'Cinder Hollow', kind: 'planet', style: 'volcano',
    x: 1900, y: 2680, r: 86,
    tagline: 'A volcanic world cooling around a pearl of molten glass.',
    colours: { base: '#7a3b2e', dark: '#33150f', light: '#e2703a', glow: '#ffb347' },
  },
  {
    id: 'auric', name: 'The Auric Shoal', kind: 'field', style: 'crystal',
    x: 2200, y: 1480, r: 74,
    tagline: 'A shoal of lattice crystals, growing where two lanes cross.',
    colours: { base: '#c9a227', dark: '#6e5510', light: '#ffe98a', glow: '#fff3b0' },
  },
  {
    id: 'ossuary', name: 'The Ossuary Reef', kind: 'anomaly', style: 'reef',
    x: 2960, y: 2380, r: 68,
    tagline: 'Old ships and older charts, tangled in a slow asteroid reef.',
    colours: { base: '#9b8ea6', dark: '#463a52', light: '#e2d8f0', glow: '#cdbcf5' },
  },
  {
    id: 'siltmother', name: 'Mother Silt', kind: 'planet', style: 'ocean',
    x: 3080, y: 820, r: 98,
    tagline: 'An ocean world with no shore. Something below sings back.',
    colours: { base: '#1f6f9f', dark: '#0b3552', light: '#5ec8e6', glow: '#a8ecff' },
  },
  {
    id: 'choir', name: 'The Glass Choir', kind: 'anomaly', style: 'choir',
    x: 3780, y: 1780, r: 60,
    tagline: 'Shards of glass in perfect formation, resonating at 432 Hz.',
    colours: { base: '#7fd4c9', dark: '#2a6e68', light: '#d8fff8', glow: '#9ffff2' },
  },
  {
    id: 'gate', name: 'The Kelvar Gate', kind: 'gate', style: 'gate',
    x: 4280, y: 470, r: 74,
    tagline: 'The way home — and the whole point of the expedition.',
    colours: { base: '#b48ae0', dark: '#4a2a73', light: '#ecd9ff', glow: '#d9a8ff' },
  },
];

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const bodies = BODY_DEFS.map((def, index) => ({
    ...def,
    discovered: false,
    featureSeed: 1000 + index * 137,
    spin: range(rng, 0.02, 0.09) * (index % 2 === 0 ? 1 : -1),
    phase: range(rng, 0, Math.PI * 2),
  }));

  // A diagonal reef of slow asteroids between the inner worlds and the deep sector:
  // crossing it carelessly costs hull, crossing it well is the fast route out.
  const asteroids = [];
  for (let i = 0; i < 64; i += 1) {
    const t = rng();
    const alongX = 1500 + t * 2100;
    const alongY = 2350 - t * 1050;
    const spread = (rng() - 0.5) * 560;
    const r = range(rng, 9, 30);
    const verts = [];
    const points = 8;
    for (let p = 0; p < points; p += 1) {
      verts.push(0.72 + rng() * 0.5);
    }
    asteroids.push({
      x: alongX + spread * 0.6,
      y: alongY + spread,
      r,
      vx: range(rng, -7, 7),
      vy: range(rng, -5, 5),
      rot: range(rng, 0, Math.PI * 2),
      vr: range(rng, -0.4, 0.4),
      verts,
    });
  }
  // A sparse scatter elsewhere, so empty space still has texture and risk.
  for (let i = 0; i < 22; i += 1) {
    const r = range(rng, 7, 18);
    const verts = [];
    for (let p = 0; p < 8; p += 1) verts.push(0.72 + rng() * 0.5);
    asteroids.push({
      x: range(rng, 200, 4400), y: range(rng, 200, 3000), r,
      vx: range(rng, -5, 5), vy: range(rng, -4, 4),
      rot: range(rng, 0, Math.PI * 2), vr: range(rng, -0.3, 0.3), verts,
    });
  }
  return { bodies, asteroids };
}

export function bodyById(world, id) {
  return world.bodies.find((b) => b.id === id) || null;
}

export function distanceToBody(ship, body) {
  const dx = ship.x - body.x;
  const dy = ship.y - body.y;
  return Math.hypot(dx, dy);
}
