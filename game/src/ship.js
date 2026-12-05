// The survey ship Mothlight: thrust-and-drift flight. The drive pushes along the
// nose, momentum is kept, and the brake is the only thing that spends fuel to slow
// down — so every route is a choice between burning fuel and drifting smart.
import { SHIP, WORLD } from './config.js';

export function createShip(x, y, angle) {
  return {
    x, y, vx: 0, vy: 0, angle,
    radius: SHIP.radius,
    thrusting: false,
    braking: false,
    flame: 0, // 0..1, how hard the drive is visibly burning this frame
    damageCooldown: 0,
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// Advances the ship one fixed step. `input` is {turn:-1..1, thrust:bool, brake:bool}.
// Returns a list of collision events ({kind:'planet'|'asteroid', body?}) for the caller
// to turn into damage, sound and log lines.
export function stepShip(state, world, input, dt) {
  const ship = state.ship;
  const events = [];
  ship.thrusting = Boolean(input.thrust) && state.fuel > 0;
  ship.braking = Boolean(input.brake) && state.fuel > 0;

  ship.angle += (input.turn || 0) * SHIP.turnRate * dt;

  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    state.fuel = Math.max(0, state.fuel - SHIP.thrustFuelPerSecond * dt);
    ship.flame = Math.min(1, ship.flame + dt * 9);
    // Drive exhaust: a short-lived particle trail the renderer draws behind the ship.
    state.particles.push({
      x: ship.x - Math.cos(ship.angle) * 16,
      y: ship.y - Math.sin(ship.angle) * 16,
      vx: -Math.cos(ship.angle) * 60 + ship.vx * 0.4,
      vy: -Math.sin(ship.angle) * 60 + ship.vy * 0.4,
      life: 0.45, maxLife: 0.45,
    });
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 6);
  }

  if (ship.braking) {
    const damp = Math.exp(-SHIP.brakeDamp * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    state.fuel = Math.max(0, state.fuel - SHIP.brakeFuelPerSecond * dt);
  }

  const keep = Math.pow(SHIP.driftKeep, dt * 120);
  ship.vx *= keep;
  ship.vy *= keep;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The sector edge is a soft wall of warning buoys: bounce, never leave the chart.
  if (ship.x < ship.radius) { ship.x = ship.radius; ship.vx = Math.abs(ship.vx) * 0.6; }
  if (ship.y < ship.radius) { ship.y = ship.radius; ship.vy = Math.abs(ship.vy) * 0.6; }
  if (ship.x > WORLD.width - ship.radius) { ship.x = WORLD.width - ship.radius; ship.vx = -Math.abs(ship.vx) * 0.6; }
  if (ship.y > WORLD.height - ship.radius) { ship.y = WORLD.height - ship.radius; ship.vy = -Math.abs(ship.vy) * 0.6; }

  ship.damageCooldown = Math.max(0, ship.damageCooldown - dt);

  // Planets and stations are solid: slide off the rim instead of sinking in.
  for (const body of world.bodies) {
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.hypot(dx, dy);
    const minDist = body.r + ship.radius;
    if (dist > 0 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = body.x + nx * minDist;
      ship.y = body.y + ny * minDist;
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) {
        ship.vx -= into * nx * 1.5;
        ship.vy -= into * ny * 1.5;
        if (ship.damageCooldown <= 0 && Math.abs(into) > 55) {
          events.push({ kind: 'planet', body, impact: Math.abs(into) });
          ship.damageCooldown = SHIP.collisionDamageCooldown;
        }
      }
    }
  }

  // Asteroids drift on their own courses; meeting one is a negotiation you lose.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    if (rock.x < -40) rock.x = WORLD.width + 40;
    if (rock.x > WORLD.width + 40) rock.x = -40;
    if (rock.y < -40) rock.y = WORLD.height + 40;
    if (rock.y > WORLD.height + 40) rock.y = -40;
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const dist = Math.hypot(dx, dy);
    const minDist = rock.r + ship.radius;
    if (dist > 0 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = rock.x + nx * minDist;
      ship.y = rock.y + ny * minDist;
      ship.vx = nx * Math.max(40, shipSpeed(ship) * 0.5) + rock.vx;
      ship.vy = ny * Math.max(40, shipSpeed(ship) * 0.5) + rock.vy;
      if (ship.damageCooldown <= 0) {
        events.push({ kind: 'asteroid', body: null, impact: 80 });
        ship.damageCooldown = SHIP.collisionDamageCooldown;
      }
    }
  }

  // Age the exhaust trail.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  return events;
}
