// All canvas painting of the world itself: bodies, asteroids, the ship, scan beams
// and effects. The HUD lives in hud.js; this file only draws what is "out there".
import { mulberry32 } from './random.js';
import { drawStarfield } from './starfield.js';
import { gateIsOpen } from './discoveries.js';
import { SCAN } from './config.js';

export function worldToScreen(camera, x, y) {
  return { x: x - camera.x, y: y - camera.y };
}

function planetBase(ctx, body, sx, sy) {
  const grad = ctx.createRadialGradient(
    sx - body.r * 0.4, sy - body.r * 0.45, body.r * 0.15,
    sx, sy, body.r,
  );
  grad.addColorStop(0, body.colours.light);
  grad.addColorStop(0.45, body.colours.base);
  grad.addColorStop(1, body.colours.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, body.r, 0, Math.PI * 2);
  ctx.fill();
  // Terminator: a soft night side so the sphere reads as a place, not a disc.
  const shade = ctx.createRadialGradient(sx + body.r * 0.55, sy + body.r * 0.4, body.r * 0.2, sx, sy, body.r * 1.25);
  shade.addColorStop(0, 'rgba(2, 4, 18, 0)');
  shade.addColorStop(1, 'rgba(2, 4, 18, 0.55)');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.arc(sx, sy, body.r, 0, Math.PI * 2);
  ctx.fill();
  // Atmosphere rim.
  ctx.strokeStyle = body.colours.glow;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, body.r + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function clipToPlanet(ctx, body, sx, sy, fn) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, body.r, 0, Math.PI * 2);
  ctx.clip();
  fn();
  ctx.restore();
}

function drawJungle(ctx, body, sx, sy) {
  planetBase(ctx, body, sx, sy);
  const rng = mulberry32(body.featureSeed);
  clipToPlanet(ctx, body, sx, sy, () => {
    for (let i = 0; i < 16; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(16, 84, 44, 0.5)' : 'rgba(150, 240, 170, 0.28)';
      ctx.beginPath();
      ctx.ellipse(sx + (rng() - 0.5) * body.r * 1.5, sy + (rng() - 0.5) * body.r * 1.5, body.r * (0.1 + rng() * 0.22), body.r * (0.07 + rng() * 0.14), rng() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawIce(ctx, body, sx, sy) {
  planetBase(ctx, body, sx, sy);
  const rng = mulberry32(body.featureSeed);
  clipToPlanet(ctx, body, sx, sy, () => {
    ctx.strokeStyle = 'rgba(70, 120, 160, 0.65)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i += 1) {
      let x = sx + (rng() - 0.5) * body.r * 1.4;
      let y = sy + (rng() - 0.5) * body.r * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s += 1) { x += (rng() - 0.5) * 34; y += (rng() - 0.5) * 34; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(sx, sy - body.r * 0.78, body.r * 0.55, body.r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawVolcano(ctx, body, sx, sy) {
  planetBase(ctx, body, sx, sy);
  const rng = mulberry32(body.featureSeed);
  clipToPlanet(ctx, body, sx, sy, () => {
    for (let i = 0; i < 11; i += 1) {
      const x = sx + (rng() - 0.5) * body.r * 1.5;
      const y = sy + (rng() - 0.5) * body.r * 1.5;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, body.r * 0.22);
      glow.addColorStop(0, 'rgba(255, 190, 80, 0.95)');
      glow.addColorStop(0.4, 'rgba(230, 90, 40, 0.55)');
      glow.addColorStop(1, 'rgba(230, 90, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, body.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawOcean(ctx, body, sx, sy) {
  planetBase(ctx, body, sx, sy);
  const rng = mulberry32(body.featureSeed);
  clipToPlanet(ctx, body, sx, sy, () => {
    ctx.strokeStyle = 'rgba(190, 240, 255, 0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.arc(sx + (rng() - 0.5) * body.r, sy + (rng() - 0.5) * body.r, body.r * (0.16 + rng() * 0.3), rng() * 3, rng() * 3 + 1.6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    ctx.beginPath();
    ctx.ellipse(sx - body.r * 0.35, sy - body.r * 0.4, body.r * 0.34, body.r * 0.16, -0.6, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawCrystalField(ctx, body, sx, sy, time) {
  const rng = mulberry32(body.featureSeed);
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, body.r * 1.25);
  glow.addColorStop(0, 'rgba(255, 220, 110, 0.20)');
  glow.addColorStop(1, 'rgba(255, 220, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - body.r * 1.25, sy - body.r * 1.25, body.r * 2.5, body.r * 2.5);
  for (let i = 0; i < 15; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = rng() * body.r * 0.8;
    const x = sx + Math.cos(a) * d;
    const y = sy + Math.sin(a) * d;
    const len = body.r * (0.22 + rng() * 0.4);
    const w = len * 0.26;
    const rot = a + Math.sin(time * 0.7 + i) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = i % 3 ? 'rgba(240, 200, 70, 0.9)' : 'rgba(255, 244, 170, 0.95)';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(w, 0);
    ctx.lineTo(0, len * 0.5);
    ctx.lineTo(-w, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawReef(ctx, body, sx, sy) {
  const rng = mulberry32(body.featureSeed);
  for (let i = 0; i < 12; i += 1) {
    const a = rng() * Math.PI * 2;
    const d = rng() * body.r * 0.85;
    const x = sx + Math.cos(a) * d;
    const y = sy + Math.sin(a) * d;
    const r = 7 + rng() * 15;
    ctx.fillStyle = i % 2 ? '#6f6280' : '#574a68';
    ctx.beginPath();
    for (let p = 0; p < 7; p += 1) {
      const pa = (p / 7) * Math.PI * 2;
      const pr = r * (0.75 + ((p * 37) % 10) / 22);
      if (p === 0) ctx.moveTo(x + Math.cos(pa) * pr, y + Math.sin(pa) * pr);
      else ctx.lineTo(x + Math.cos(pa) * pr, y + Math.sin(pa) * pr);
    }
    ctx.closePath();
    ctx.fill();
  }
  // The wreck at the reef's heart: a broken survey hull, keel up.
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.7);
  ctx.fillStyle = '#c9cede';
  ctx.beginPath();
  ctx.moveTo(-26, 6);
  ctx.lineTo(14, -8);
  ctx.lineTo(30, 2);
  ctx.lineTo(10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a4152';
  ctx.fillRect(-8, -3, 12, 6);
  ctx.restore();
}

function drawChoir(ctx, body, sx, sy, time) {
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, body.r * 1.4);
  glow.addColorStop(0, 'rgba(140, 255, 240, 0.22)');
  glow.addColorStop(1, 'rgba(140, 255, 240, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - body.r * 1.4, sy - body.r * 1.4, body.r * 2.8, body.r * 2.8);
  for (let ring = 0; ring < 3; ring += 1) {
    const rr = body.r * (0.4 + ring * 0.3);
    const shards = 6 + ring * 3;
    for (let i = 0; i < shards; i += 1) {
      const a = (i / shards) * Math.PI * 2 + time * 0.12 * (ring % 2 ? -1 : 1) + body.phase;
      const x = sx + Math.cos(a) * rr;
      const y = sy + Math.sin(a) * rr;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = 'rgba(190, 255, 248, 0.75)';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(4.5, 8);
      ctx.lineTo(-4.5, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.fillStyle = '#eafffb';
  ctx.beginPath();
  ctx.arc(sx, sy, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawGate(ctx, body, sx, sy, time, open) {
  const spin = time * 0.25 + body.phase;
  ctx.save();
  ctx.translate(sx, sy);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, body.r * 1.3);
  glow.addColorStop(0, open ? 'rgba(215, 160, 255, 0.4)' : 'rgba(150, 120, 200, 0.16)');
  glow.addColorStop(1, 'rgba(150, 120, 200, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-body.r * 1.3, -body.r * 1.3, body.r * 2.6, body.r * 2.6);
  for (let ring = 0; ring < 3; ring += 1) {
    const rr = body.r * (0.45 + ring * 0.26);
    ctx.strokeStyle = open ? '#dcb0ff' : '#8d76b8';
    ctx.globalAlpha = open ? 0.95 : 0.6;
    ctx.lineWidth = 5 - ring;
    ctx.beginPath();
    ctx.arc(0, 0, rr, spin * (ring % 2 ? -1 : 1), spin * (ring % 2 ? -1 : 1) + Math.PI * 1.45);
    ctx.stroke();
    for (let d = 0; d < 5; d += 1) {
      const a = spin * (ring % 2 ? -1 : 1) + (d / 5) * Math.PI * 2;
      ctx.fillStyle = open ? '#f2e2ff' : '#a793c9';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = open ? '#f6ecff' : '#6d5a94';
  ctx.beginPath();
  ctx.arc(0, 0, body.r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStation(ctx, body, sx, sy, time) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.sin(time * 0.15 + body.phase) * 0.12);
  // Solar wings.
  ctx.fillStyle = '#2c4a73';
  ctx.fillRect(-64, -7, 34, 14);
  ctx.fillRect(30, -7, 34, 14);
  ctx.strokeStyle = '#5f83ad';
  ctx.strokeRect(-64, -7, 34, 14);
  ctx.strokeRect(30, -7, 34, 14);
  // The ring.
  ctx.strokeStyle = body.colours.base;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = body.colours.light;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  // Spokes and hub.
  ctx.strokeStyle = body.colours.dark;
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + time * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.stroke();
  }
  ctx.fillStyle = body.colours.light;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  // Docking lights.
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.fillStyle = Math.sin(time * 3 + i) > 0 ? '#ffd98a' : '#7a6a45';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 34, Math.sin(a) * 34, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBody(ctx, state, body, camera, time) {
  const { x: sx, y: sy } = worldToScreen(camera, body.x, body.y);
  const margin = body.r * 1.6 + 80;
  if (sx < -margin || sy < -margin || sx > camera.viewW + margin || sy > camera.viewH + margin) return;

  if (body.style === 'jungle') drawJungle(ctx, body, sx, sy);
  else if (body.style === 'ice') drawIce(ctx, body, sx, sy);
  else if (body.style === 'volcano') drawVolcano(ctx, body, sx, sy);
  else if (body.style === 'ocean') drawOcean(ctx, body, sx, sy);
  else if (body.style === 'crystal') drawCrystalField(ctx, body, sx, sy, time);
  else if (body.style === 'reef') drawReef(ctx, body, sx, sy);
  else if (body.style === 'choir') drawChoir(ctx, body, sx, sy, time);
  else if (body.style === 'gate') drawGate(ctx, body, sx, sy, time, gateIsOpen(state));
  else if (body.style === 'station') drawStation(ctx, body, sx, sy, time);

  // Scan-range ring, shown when the ship is close enough to work the scanner.
  const shipDist = Math.hypot(state.ship.x - body.x, state.ship.y - body.y);
  const range = body.r + (state.upgrades.scanner ? SCAN.upgradedRangePad : SCAN.rangePad);
  if (!body.discovered && body.kind !== 'station' && shipDist < range + 130) {
    ctx.strokeStyle = 'rgba(140, 230, 255, 0.4)';
    ctx.setLineDash([7, 9]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, sy, range, time * 0.4, time * 0.4 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Name and status: the fiction, readable at a glance.
  ctx.textAlign = 'center';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#eaf2ff';
  ctx.fillText(body.name, sx, sy + body.r + 24);
  ctx.font = '11px system-ui, sans-serif';
  let status;
  if (body.kind === 'station') status = 'DOCK — fuel & repairs';
  else if (body.kind === 'gate' && body.discovered) status = 'THREADED ✓ — expedition complete';
  else if (body.kind === 'gate') status = gateIsOpen(state) ? 'GATE OPEN — fly in and press E' : `LOCKED — needs ${Math.max(0, 5 - state.discoveryCount)} more discoveries`;
  else status = body.discovered ? 'CHARTED ✓' : 'UNSCANNED';
  ctx.fillStyle = body.discovered ? '#8fe3a8' : 'rgba(190, 205, 235, 0.85)';
  ctx.fillText(status, sx, sy + body.r + 41);
}

function drawShipShape(ctx, state) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Drive flame: visible thrust, flickering with the burn.
  if (ship.flame > 0.03) {
    const len = 20 + ship.flame * 26 + Math.sin(state.time * 41) * 4;
    const flameGrad = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    flameGrad.addColorStop(0, 'rgba(160, 240, 255, 0.95)');
    flameGrad.addColorStop(0.35, 'rgba(255, 180, 80, 0.9)');
    flameGrad.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-14 - len, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Swept moth wings.
  ctx.fillStyle = '#5b7292';
  ctx.beginPath();
  ctx.moveTo(2, -4);
  ctx.lineTo(-14, -19);
  ctx.lineTo(-19, -17);
  ctx.lineTo(-10, -3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 4);
  ctx.lineTo(-14, 19);
  ctx.lineTo(-19, 17);
  ctx.lineTo(-10, 3);
  ctx.closePath();
  ctx.fill();
  // Wing-tip lights.
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(-17, -17, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8fe3ff';
  ctx.beginPath(); ctx.arc(-17, 17, 2.2, 0, Math.PI * 2); ctx.fill();
  // Hull: a long survey teardrop with a pale spine.
  const hull = ctx.createLinearGradient(0, -8, 0, 8);
  hull.addColorStop(0, '#e8eef7');
  hull.addColorStop(0.5, '#aebfd6');
  hull.addColorStop(1, '#67798f');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(21, 0);
  ctx.quadraticCurveTo(8, -8, -8, -7);
  ctx.lineTo(-14, -3);
  ctx.lineTo(-14, 3);
  ctx.lineTo(-8, 7);
  ctx.quadraticCurveTo(8, 8, 21, 0);
  ctx.fill();
  // Cockpit dome.
  ctx.fillStyle = '#9fe8ff';
  ctx.beginPath();
  ctx.ellipse(9, 0, 5.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Soft engine glow under the ship while burning.
  if (ship.flame > 0.03) {
    const glow = ctx.createRadialGradient(ship.x, ship.y, 0, ship.x, ship.y, 44);
    glow.addColorStop(0, 'rgba(140, 210, 255, 0.18)');
    glow.addColorStop(1, 'rgba(140, 210, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ship.x - 44, ship.y - 44, 88, 88);
  }
}

export function drawScene(ctx, state, world, field, view, camera) {
  const cam = { ...camera, viewW: view.width, viewH: view.height };
  drawStarfield(ctx, field, camera, view, state.time);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // Sector boundary.
  ctx.strokeStyle = 'rgba(120, 150, 220, 0.35)';
  ctx.setLineDash([14, 12]);
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 4600, 3200);
  ctx.setLineDash([]);

  // Asteroids.
  for (const rock of world.asteroids) {
    const sx = rock.x - camera.x;
    const sy = rock.y - camera.y;
    if (sx < -50 || sy < -50 || sx > view.width + 50 || sy > view.height + 50) continue;
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#6d6478';
    ctx.strokeStyle = '#948aa6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let p = 0; p < rock.verts.length; p += 1) {
      const a = (p / rock.verts.length) * Math.PI * 2;
      const rr = rock.r * rock.verts[p];
      if (p === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Exhaust particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, (p.life / p.maxLife)) * 0.7;
    ctx.fillStyle = '#ffb060';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Waypoint marker the player set with the mouse.
  if (state.waypoint) {
    const w = state.waypoint;
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(w.x, w.y, 11 + Math.sin(state.time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w.x - 16, w.y); ctx.lineTo(w.x + 16, w.y);
    ctx.moveTo(w.x, w.y - 16); ctx.lineTo(w.x, w.y + 16);
    ctx.stroke();
  }

  // Scan beam and progress arc while a scan is running.
  if (state.scan && state.scan.target) {
    const body = state.scan.target;
    ctx.strokeStyle = 'rgba(140, 240, 255, 0.55)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(body.x, body.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#8ceeff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.r + 14, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * Math.PI * 2);
    ctx.stroke();
  }

  drawShipShape(ctx, state);
  ctx.restore();

  // Bodies are drawn in screen space for crisp labels and gradients.
  for (const body of world.bodies) drawBody(ctx, state, body, cam, state.time);

  // Compass (Veyra's gift): a slim arrow at the ship pointing to the nearest
  // unscanned body, with its distance — the find that changes the next move.
  if (state.upgrades.compass && state.mode === 'play') {
    let best = null;
    let bestD = Infinity;
    for (const body of world.bodies) {
      if (body.discovered || body.kind === 'station') continue;
      const d = Math.hypot(body.x - state.ship.x, body.y - state.ship.y);
      if (d < bestD) { bestD = d; best = body; }
    }
    if (best) {
      const sp = worldToScreen(camera, state.ship.x, state.ship.y);
      const a = Math.atan2(best.y - state.ship.y, best.x - state.ship.x);
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(a);
      ctx.fillStyle = 'rgba(200, 255, 176, 0.9)';
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(20, -5);
      ctx.lineTo(20, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(200, 255, 176, 0.85)';
      ctx.fillText(`${best.name} · ${Math.round(bestD)}u`, sp.x, sp.y - 48);
    }
  }
}
