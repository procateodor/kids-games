import { TAU, noise, starPath } from '../../kit/canvas';
import type { Palette, SkyTones } from './palette';

/**
 * The twelve skies (D-200), each drawn to the screen's edges: two flat bands of air, what stands at the horizon
 * (meadow, lake, orchard, hills, mountains, the moon's ground, a ringed planet, the sun's palace), and two layers of
 * small things drifting down past the rocket at their own speeds, so the sky has depth. The horizon leans a little
 * against the rocket's own way. Nothing is made while drawing: every place comes from the kit's `noise`.
 */
export interface Box { l: number; t: number; r: number; b: number }

type Ctx = CanvasRenderingContext2D;

const disc = (ctx: Ctx, x: number, y: number, r: number): void => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
function hill(ctx: Ctx, x: number, y: number, rx: number, ry: number): void { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, Math.PI, TAU); ctx.fill(); }
function peak(ctx: Ctx, x: number, base: number, w: number, h: number): void { ctx.beginPath(); ctx.moveTo(x - w, base); ctx.lineTo(x, base - h); ctx.lineTo(x + w, base); ctx.closePath(); ctx.fill(); }

/** Small things drifting down: cloudlets by day, stars by night. `speed` in units a second. */
function drift(ctx: Ctx, sk: SkyTones, box: Box, u: number, time: number, layer: number, sway: number): void {
  const w = box.r - box.l;
  const h = box.b - box.t;
  const n = sk.night ? (layer ? 16 : 26) : layer ? 5 : 7;
  const speed = (sk.night ? 0.12 : 0.35) * (layer ? 2.4 : 1) * u;
  const size = (layer ? 1.5 : 1) * u;
  ctx.fillStyle = sk.drift;
  for (let i = 0; i < n; i++) {
    const k = i * 13 + layer * 101;
    const x = box.l + noise(k + 1) * w + sway * (layer ? 0.5 : 0.2) * u;
    const y = box.t + ((noise(k + 2) * (h + size * 2) + time * speed * (0.7 + 0.6 * noise(k + 3))) % (h + size * 2)) - size;
    if (sk.night) {
      ctx.globalAlpha = 0.35 + 0.55 * noise(k + 4);
      const r = size * (0.035 + 0.05 * noise(k + 5));
      if (i % 5 === 0) { ctx.beginPath(); starPath(ctx, x, y, r * 2.6); ctx.fill(); } else disc(ctx, x, y, r);
    } else {
      ctx.globalAlpha = layer ? 0.5 : 0.34;
      const r = size * (0.2 + 0.16 * noise(k + 5));
      disc(ctx, x - r * 0.9, y + r * 0.2, r * 0.7); disc(ctx, x, y, r); disc(ctx, x + r * 0.95, y + r * 0.24, r * 0.66);
      ctx.fillRect(x - r * 0.9, y + r * 0.2, r * 1.85, r * 0.72);
    }
  }
  ctx.globalAlpha = 1;
}

export function drawBackdrop(ctx: Ctx, sky: number, pal: Palette, box: Box, u: number, time: number, sway: number): void {
  const sk = pal.skies[sky % pal.skies.length]!;
  const w = box.r - box.l;
  const h = box.b - box.t;
  const cx = (box.l + box.r) / 2;
  const far = cx - sway * u * 0.25;
  const near = cx - sway * u * 0.6;
  const b = box.b;
  ctx.fillStyle = sk.top;
  ctx.fillRect(box.l, box.t, w, h);
  // the lower air, its edge scalloped like a bank of cloud
  ctx.fillStyle = sk.low;
  const edge = b - h * 0.3;
  ctx.fillRect(box.l, edge, w, h * 0.3);
  const lobe = Math.max(u * 2.2, w / 9);
  for (let x = box.l - lobe + ((far - cx) % lobe); x < box.r + lobe; x += lobe) disc(ctx, x, edge + lobe * 0.2, lobe * 0.62);

  switch (sky % 12) {
    case 3: case 11: {
      // a great sun at the horizon, with its rays
      ctx.fillStyle = sk.glow;
      ctx.globalAlpha = 0.35; disc(ctx, far, b, u * 5.2);
      ctx.globalAlpha = 0.6; disc(ctx, far, b, u * 3.8);
      ctx.globalAlpha = 1; disc(ctx, far, b, u * 2.6);
      break;
    }
    case 5: {
      // the rainbow, from one side of the sky to the other
      ctx.lineWidth = u * 0.42;
      ctx.globalAlpha = 0.62;
      pal.rainbow.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(far, b + u * 1.5, Math.max(w * 0.42, u * 6.2) - i * u * 0.42, Math.PI, TAU); ctx.stroke(); });
      ctx.globalAlpha = 1;
      break;
    }
    case 7: {
      // the northern lights: three slow ribbons
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 1 ? sk.glow : sk.far;
        ctx.globalAlpha = 0.2;
        ctx.lineWidth = u * (1.5 - i * 0.3);
        ctx.beginPath();
        for (let k = 0; k <= 8; k++) {
          const x = box.l + (w * k) / 8;
          const y = box.t + h * (0.18 + i * 0.13) + Math.sin(k * 0.9 + i * 2 + time * 0.12) * u * 1.3;
          if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 9: {
      // the comet, its tail across the sky
      const x = box.l + w * 0.76 - sway * u * 0.2;
      const y = box.t + h * 0.2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = sk.far;
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.16 + i * 0.1; ctx.lineWidth = u * (1.5 - i * 0.5); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - w * (0.7 - i * 0.12), y + h * (0.34 - i * 0.05)); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = sk.near; disc(ctx, x, y, u * 0.7);
      break;
    }
    case 10: {
      // the ringed planet, low at one side
      const x = box.l + w * 0.2 - sway * u * 0.3;
      const y = b - h * 0.2;
      const r = Math.max(u * 3, w * 0.14);
      ctx.strokeStyle = sk.near; ctx.lineWidth = r * 0.16;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.8, r * 0.5, -0.3, Math.PI, TAU); ctx.stroke();
      ctx.fillStyle = sk.far; disc(ctx, x, y, r);
      ctx.fillStyle = sk.glow; ctx.globalAlpha = 0.4;
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
      ctx.fillRect(x - r, y - r * 0.3, r * 2, r * 0.22); ctx.fillRect(x - r, y + r * 0.28, r * 2, r * 0.14);
      ctx.restore(); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.8, r * 0.5, -0.3, 0, Math.PI); ctx.stroke();
      break;
    }
    case 4: {
      // a thin moon, high up
      ctx.fillStyle = sk.glow; disc(ctx, box.l + w * 0.8 - sway * u * 0.1, box.t + h * 0.16, u * 0.9);
      ctx.fillStyle = sk.top; disc(ctx, box.l + w * 0.8 - sway * u * 0.1 + u * 0.4, box.t + h * 0.16 - u * 0.2, u * 0.8);
      break;
    }
    default:
  }

  drift(ctx, sk, box, u, time, 0, sway);

  // what stands at the horizon
  switch (sky % 12) {
    case 0: case 2: case 5:
      ctx.fillStyle = sk.far; hill(ctx, far - w * 0.3, b, w * 0.5, u * 2.4); hill(ctx, far + w * 0.36, b, w * 0.46, u * 1.9);
      ctx.fillStyle = sk.near; hill(ctx, near + w * 0.05, b, w * 0.62, u * 1.25);
      if (sky % 12 === 2) for (let i = 0; i < 7; i++) {
        // the orchard's round trees, with their apples
        const x = near + (i - 3) * Math.max(u * 2.3, w / 8);
        const y = b - u * (1.5 + 0.4 * noise(i + 40));
        ctx.fillStyle = sk.far; disc(ctx, x, y, u * 0.8);
        ctx.fillStyle = sk.glow; disc(ctx, x - u * 0.3, y - u * 0.1, u * 0.12); disc(ctx, x + u * 0.24, y + u * 0.22, u * 0.12); disc(ctx, x + u * 0.1, y - u * 0.36, u * 0.12);
      }
      if (sky % 12 === 0) { ctx.fillStyle = sk.glow; for (let i = 0; i < 9; i++) disc(ctx, near + (noise(i + 9) - 0.5) * w * 0.8, b - u * (0.2 + noise(i + 20) * 0.6), u * 0.09); }
      break;
    case 1:
      ctx.fillStyle = sk.far; hill(ctx, far - w * 0.2, b - u * 1.3, w * 0.4, u * 1.1); hill(ctx, far + w * 0.34, b - u * 1.3, w * 0.34, u * 0.8);
      ctx.fillStyle = sk.near; ctx.fillRect(box.l, b - u * 1.4, w, u * 1.4);
      ctx.fillStyle = sk.drift; ctx.globalAlpha = 0.4;
      for (let i = 0; i < 8; i++) ctx.fillRect(box.l + noise(i + 60) * w + sway * u * 0.4, b - u * (0.2 + noise(i + 70) * 1), u * (0.8 + noise(i + 80)), u * 0.07);
      ctx.globalAlpha = 1;
      break;
    case 3:
      ctx.fillStyle = sk.far; hill(ctx, far - w * 0.26, b, w * 0.42, u * 2.5); hill(ctx, far + w * 0.3, b, w * 0.5, u * 2);
      ctx.fillStyle = sk.near; hill(ctx, near - w * 0.1, b, w * 0.5, u * 1.3); hill(ctx, near + w * 0.44, b, w * 0.4, u * 1.05);
      break;
    case 4: case 7:
      ctx.fillStyle = sk.near; hill(ctx, near - w * 0.24, b, w * 0.5, u * 1.7); hill(ctx, near + w * 0.34, b, w * 0.46, u * 1.3);
      // pines on the ridge
      for (let i = 0; i < 9; i++) peak(ctx, near + (noise(i + 30) - 0.5) * w * 0.95, b - u * (0.7 + 0.7 * noise(i + 31)), u * 0.3, u * (0.9 + 0.5 * noise(i + 32)));
      break;
    case 6:
      ctx.fillStyle = sk.far;
      for (let i = 0; i < 5; i++) peak(ctx, far + (i - 2) * Math.max(u * 3.4, w / 5), b, Math.max(u * 2.6, w / 6.5), u * (3.4 + 1.6 * noise(i + 50)));
      ctx.fillStyle = sk.drift;
      for (let i = 0; i < 5; i++) { const hh = u * (3.4 + 1.6 * noise(i + 50)); peak(ctx, far + (i - 2) * Math.max(u * 3.4, w / 5), b - hh * 0.72, Math.max(u * 2.6, w / 6.5) * 0.28, hh * 0.28); }
      ctx.fillStyle = sk.near;
      for (let i = 0; i < 4; i++) peak(ctx, near + (i - 1.5) * Math.max(u * 4.2, w / 4), b, Math.max(u * 3, w / 5.4), u * (1.6 + noise(i + 55)));
      break;
    case 8:
      // the moon's own ground, with its craters
      ctx.fillStyle = sk.far; hill(ctx, far, b + u * 0.4, Math.max(w * 0.7, u * 8), u * 2.6);
      ctx.fillStyle = sk.near;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(far + (noise(i + 90) - 0.5) * Math.max(w * 0.8, u * 9), b - u * (0.3 + noise(i + 91) * 1.3), u * (0.4 + noise(i + 92) * 0.5), u * 0.16, 0, 0, TAU); ctx.fill(); }
      break;
    case 11:
      // the palace: towers with pointed roofs
      for (let i = 0; i < 5; i++) {
        const x = near + (i - 2) * u * 1.7;
        const hh = u * (i === 2 ? 3.6 : i % 2 ? 2.6 : 1.9);
        ctx.fillStyle = sk.far; ctx.fillRect(x - u * 0.5, b - hh, u, hh);
        ctx.fillStyle = sk.near; peak(ctx, x, b - hh, u * 0.66, u * 1.1);
        ctx.fillStyle = sk.drift; disc(ctx, x, b - hh * 0.62, u * 0.17);
      }
      break;
    default:
  }

  drift(ctx, sk, box, u, time, 1, sway);
}
