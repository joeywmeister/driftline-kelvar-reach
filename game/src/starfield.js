// The backdrop of the Reach: two parallax star layers and slow nebula clouds,
// generated once from a seed and drawn relative to the camera, so flying feels
// like moving through a place instead of scrolling a picture.
import { mulberry32, range } from './random.js';
import { WORLD } from './config.js';

export function createStarfield(seed) {
  const rng = mulberry32(seed ^ 0x51ab);
  const far = [];
  const near = [];
  for (let i = 0; i < 620; i += 1) {
    far.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: range(rng, 0.5, 1.2), tw: range(rng, 0, 6.28) });
  }
  for (let i = 0; i < 260; i += 1) {
    near.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: range(rng, 1, 2.1), tw: range(rng, 0, 6.28) });
  }
  const nebulae = [
    { x: 900, y: 700, r: 620, hue: '88, 60, 160' },
    { x: 2400, y: 2600, r: 760, hue: '20, 90, 110' },
    { x: 3600, y: 900, r: 680, hue: '130, 50, 120' },
    { x: 1500, y: 1900, r: 520, hue: '30, 70, 140' },
    { x: 4300, y: 2400, r: 560, hue: '90, 40, 90' },
  ];
  return { far, near, nebulae };
}

function drawLayer(ctx, stars, camera, view, parallax, time) {
  ctx.save();
  for (const star of stars) {
    let x = star.x - camera.x * parallax;
    let y = star.y - camera.y * parallax;
    x = ((x % WORLD.width) + WORLD.width) % WORLD.width;
    y = ((y % WORLD.height) + WORLD.height) % WORLD.height;
    // Wrap a second copy near the edges so the field never shows a seam.
    for (const ox of [0, -WORLD.width * 0]) {
      const sx = x + ox;
      if (sx < -4 || sx > view.width + 4 || y < -4 || y > view.height + 4) continue;
      const flicker = 0.72 + 0.28 * Math.sin(time * 1.7 + star.tw);
      ctx.globalAlpha = flicker;
      ctx.fillStyle = '#dfe9ff';
      ctx.beginPath();
      ctx.arc(sx, y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawStarfield(ctx, field, camera, view, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, view.height);
  bg.addColorStop(0, '#070a1c');
  bg.addColorStop(0.55, '#0a1030');
  bg.addColorStop(1, '#05060f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, view.width, view.height);

  for (const cloud of field.nebulae) {
    const x = cloud.x - camera.x;
    const y = cloud.y - camera.y;
    if (x < -cloud.r || x > view.width + cloud.r || y < -cloud.r || y > view.height + cloud.r) continue;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, cloud.r);
    grad.addColorStop(0, `rgba(${cloud.hue}, 0.20)`);
    grad.addColorStop(1, `rgba(${cloud.hue}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(x - cloud.r, y - cloud.r, cloud.r * 2, cloud.r * 2);
  }

  drawLayer(ctx, field.far, camera, view, 0.25, time);
  drawLayer(ctx, field.near, camera, view, 0.55, time * 1.4);
}
