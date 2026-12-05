// The ship's interface: resource gauges, the discovery log, the sector minimap,
// prompts and banners, and the title / ending screens. If it is read on a panel,
// it is drawn here; if it floats in space, render.js drew it.
import { WORLD } from './config.js';
import { formatClock } from './discoveries.js';

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(8, 13, 30, ${alpha})`;
  ctx.strokeStyle = 'rgba(130, 180, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function bar(ctx, x, y, w, frac, colour) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 9);
}

export function drawResourcePanel(ctx, state) {
  panel(ctx, 12, 12, 262, 132);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SV MOTHLIGHT — KELVAR SURVEY', 24, 33);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#ffb060';
  ctx.fillText('FUEL', 24, 56);
  bar(ctx, 74, 48, 120, state.fuel / state.fuelMax, state.fuel < 25 ? '#ff5f4a' : '#ffb060');
  ctx.fillStyle = '#eaf2ff';
  ctx.fillText(`${Math.ceil(state.fuel)} / ${state.fuelMax}`, 202, 56);
  ctx.fillStyle = '#7fe0a8';
  ctx.fillText('HULL', 24, 78);
  bar(ctx, 74, 70, 120, state.hull / state.hullMax, state.hull < 30 ? '#ff5f4a' : '#7fe0a8');
  ctx.fillStyle = '#eaf2ff';
  ctx.fillText(`${Math.ceil(state.hull)} / ${state.hullMax}`, 202, 78);
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#8ceeff';
  ctx.fillText(`DATA ◆ ${state.data}`, 24, 104);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`CREDITS ¤ ${state.credits}`, 138, 104);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`${formatClock(state.time)} · FINDS ${state.discoveryCount} / 5 FOR THE GATE`, 24, 126);
}

export function drawDiscoveryLog(ctx, state, view) {
  const w = 372;
  const x = view.width - w - 12;
  const entries = state.log.slice(-5);
  ctx.font = '11.5px system-ui, sans-serif';
  const wrapped = entries.map((e) => ({ t: e.t, lines: wrapText(ctx, e.text, w - 78).slice(0, 2) }));
  const h = 34 + wrapped.reduce((sum, e) => sum + e.lines.length * 15 + 5, 0);
  panel(ctx, x, 12, w, Math.max(52, h));
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', x + 12, 31);
  ctx.font = '11.5px system-ui, sans-serif';
  let y = 50;
  if (wrapped.length === 0) {
    ctx.fillStyle = 'rgba(200, 214, 240, 0.7)';
    ctx.fillText('Nothing charted yet. The Reach is waiting.', x + 12, y);
  }
  for (const entry of wrapped) {
    ctx.fillStyle = '#8ceeff';
    ctx.fillText(formatClock(entry.t), x + 12, y);
    ctx.fillStyle = '#e6eefc';
    entry.lines.forEach((line, i) => ctx.fillText(line, x + 66, y + i * 15));
    y += entry.lines.length * 15 + 5;
  }
}

export function drawMinimap(ctx, state, world, view) {
  const w = 228;
  const h = 158;
  const x = view.width - w - 12;
  const y = view.height - h - 12;
  panel(ctx, x, y, w, h, 0.97);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '700 10.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SECTOR CHART — KELVAR REACH', x + 10, y + 16);
  const mx = x + 10;
  const my = y + 24;
  const mw = w - 20;
  const mh = h - 34;
  ctx.strokeStyle = 'rgba(130, 180, 255, 0.3)';
  ctx.strokeRect(mx, my, mw, mh);
  for (const body of world.bodies) {
    const bx = mx + (body.x / WORLD.width) * mw;
    const by = my + (body.y / WORLD.height) * mh;
    ctx.fillStyle = body.kind === 'gate' ? '#d9a8ff' : body.discovered ? '#8fe3a8' : body.colours.base;
    ctx.beginPath();
    ctx.arc(bx, by, body.kind === 'gate' ? 5 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (body.discovered) {
      ctx.fillStyle = '#0a2013';
      ctx.font = '700 6.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', bx, by + 2.4);
      ctx.textAlign = 'left';
    }
  }
  const sx = mx + (state.ship.x / WORLD.width) * mw;
  const sy = my + (state.ship.y / WORLD.height) * mh;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(sx, sy, 6 + Math.sin(state.time * 4) * 1.4, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawHelp(ctx, view) {
  ctx.textAlign = 'left';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(190, 208, 240, 0.75)';
  const lines = [
    'UP / W thrust · LEFT RIGHT / A D turn · DOWN / Shift brake (drift is free)',
    'Hold E / Space to scan · dock at Port Siltlight to refuel',
    'Click: set waypoint · R restart · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 14, view.height - 38 + i * 15));
}

export function drawPromptAndBanner(ctx, state, view) {
  if (state.prompt && state.mode === 'play') {
    ctx.font = '600 14px system-ui, sans-serif';
    const w = ctx.measureText(state.prompt).width + 30;
    panel(ctx, (view.width - w) / 2, view.height - 52, w, 34, 0.82);
    ctx.fillStyle = '#ffe9b8';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, view.width / 2, view.height - 30);
  }
  if (state.banner && state.time < state.banner.until && state.mode === 'play') {
    // Below the top panels, so a discovery never covers the log that records it.
    const w = 560;
    const y = 154;
    panel(ctx, (view.width - w) / 2, y, w, 58, 0.88);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a';
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(state.banner.title, view.width / 2, y + 24);
    ctx.fillStyle = '#e6eefc';
    ctx.font = '12px system-ui, sans-serif';
    const lines = wrapText(ctx, state.banner.text, w - 36).slice(0, 2);
    lines.forEach((line, i) => ctx.fillText(line, view.width / 2, y + 43 + i * 14));
  }
  if (state.objective && state.mode === 'play') {
    ctx.textAlign = 'left';
    ctx.font = '11.5px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200, 255, 176, 0.9)';
    ctx.fillText(`OBJECTIVE — ${state.objective}`, 14, 162);
  }
}

function overlayBase(ctx, view) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.66)';
  ctx.fillRect(0, 0, view.width, view.height);
}

export function drawTitleScreen(ctx, state, view) {
  overlayBase(ctx, view);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8ceeff';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('A SURVEY EXPEDITION IN NINE STRANGE PLACES', view.width / 2, 190);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('DRIFTLINE', view.width / 2, 258);
  ctx.fillStyle = '#ffd98a';
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('THE KELVAR REACH', view.width / 2, 296);
  ctx.fillStyle = '#d7e4f8';
  ctx.font = '15px system-ui, sans-serif';
  const story = [
    'Pilot the survey ship Mothlight. Chart five discoveries among the Reach\'s',
    'jungle worlds, ice moons, crystal shoals and singing anomalies — then spend',
    'what you have earned, husband your fuel, and thread the Kelvar Gate home.',
  ];
  story.forEach((line, i) => ctx.fillText(line, view.width / 2, 348 + i * 22));
  ctx.font = '13.5px system-ui, sans-serif';
  ctx.fillStyle = '#aFC6e8';
  const controls = [
    'UP / W — thrust (watch the fuel gauge)      A D — turn      DOWN / Shift — brake',
    'Hold E — scan a world, dock at the Port, thread the Gate      Click — set a waypoint',
  ];
  controls.forEach((line, i) => ctx.fillText(line, view.width / 2, 448 + i * 22));
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(state.started ? 'PRESS ENTER TO FLY' : 'PRESS ENTER OR CLICK TO LAUNCH', view.width / 2, 530);
}

export function drawEndScreen(ctx, state, view) {
  overlayBase(ctx, view);
  ctx.textAlign = 'center';
  const won = state.mode === 'won';
  ctx.fillStyle = won ? '#8fe3a8' : '#ff9a86';
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(won ? 'EXPEDITION COMPLETE' : 'THE MOTHLIGHT IS LOST', view.width / 2, 220);
  ctx.fillStyle = '#e6eefc';
  ctx.font = '16px system-ui, sans-serif';
  const message = won
    ? 'The Gate threads shut behind you. The Reach is charted, and the charts are yours.'
    : state.loseReason;
  wrapText(ctx, message, 640).forEach((line, i) => ctx.fillText(line, view.width / 2, 262 + i * 22));
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Flight time ${formatClock(state.time)} · Data ◆ ${state.data} · Credits ¤ ${state.credits} · Discoveries ${state.discoveryCount}`, view.width / 2, 340);
  ctx.fillStyle = '#cfe4ff';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY THE REACH AGAIN', view.width / 2, 392);
}

export function drawHud(ctx, state, world, view) {
  drawResourcePanel(ctx, state);
  drawDiscoveryLog(ctx, state, view);
  drawMinimap(ctx, state, world, view);
  drawHelp(ctx, view);
  drawPromptAndBanner(ctx, state, view);
  if (state.mode === 'title') drawTitleScreen(ctx, state, view);
  if (state.mode === 'won' || state.mode === 'lost') drawEndScreen(ctx, state, view);
}
