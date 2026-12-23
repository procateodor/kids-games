import { TAU, noise } from '../../kit/canvas';
import { BODY, blob, dot, drop, line, registerWear, snowflake, zig, type Wear } from './art';
import { disc, hill, hills, peak, registerFarSkies, type Scene } from './backdrop';

/**
 * What the eleven skies past the first have of their own (D-200): the lake, the orchard's trees, the great sun at
 * dusk, the moon and the pines, the rainbow, the mountains, the northern lights, the moon's ground, the comet, the
 * ringed planet and the sun's palace. A file apart from backdrop.ts, fetched when a run in one of them begins (and
 * with the camp's map): the first sky never draws any of it. With them, what the clouds of those skies wear and
 * carry (goggles, an umbrella, a spyglass, a cloud of their own). It gives its painters to backdrop.ts and art.ts as
 * it loads.
 */

type Ctx = CanvasRenderingContext2D;

/** What hangs in the sky, behind the first layer of drifting things. */
function feature(ctx: Ctx, sc: Scene): void {
  const { sky, pal, sk, box, u, time, sway, w, h, far, b } = sc;
  switch (sky) {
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
}

/** What stands at the horizon. */
function horizon(ctx: Ctx, sc: Scene): void {
  const { sky, sk, box, u, sway, w, far, near, b } = sc;
  switch (sky) {
    case 2: case 5:
      hills(ctx, sc);
      if (sky === 2) for (let i = 0; i < 7; i++) {
        // the orchard's round trees, with their apples
        const x = near + (i - 3) * Math.max(u * 2.3, w / 8);
        const y = b - u * (1.5 + 0.4 * noise(i + 40));
        ctx.fillStyle = sk.far; disc(ctx, x, y, u * 0.8);
        ctx.fillStyle = sk.glow; disc(ctx, x - u * 0.3, y - u * 0.1, u * 0.12); disc(ctx, x + u * 0.24, y + u * 0.22, u * 0.12); disc(ctx, x + u * 0.1, y - u * 0.36, u * 0.12);
      }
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
}

/** What a cloud of a later sky carries or wears, over its body and under its face (`back`) or over both. */
const wear: Wear = (ctx, kind, r, pal, t, mood, back, turn) => {
  const lip = r * 0.1;
  // what is held towards the rocket, or trails behind, turns with the field
  if (turn && (kind === 'umbrella' || kind === 'aimer' || kind === 'streaker' || kind === 'orbiter')) {
    ctx.save();
    ctx.rotate(turn);
    wear(ctx, kind, r, pal, t, mood, back, 0);
    ctx.restore();
    return;
  }
  switch (kind) {
    case 'drizzler':
      if (back) for (const x of [-0.36, 0.04, 0.42]) drop(ctx, x * r, r * 0.86, r * 0.17, pal);
      break;
    case 'zigzag':
      if (!back) line(ctx, pal.hazard.bolt.face, r * 0.13, -r * 0.82, r * 0.42, -r * 0.5, r * 0.6, -r * 0.18, r * 0.42, r * 0.14, r * 0.6, r * 0.46, r * 0.42, r * 0.8, r * 0.6);
      break;
    case 'puffer': case 'windy':
      if (!back && mood !== 1) { dot(ctx, -r * 0.62, r * 0.26, r * 0.25, t.light); dot(ctx, r * 0.62, r * 0.26, r * 0.25, t.light); }
      if (!back && kind === 'windy') for (const d of [-1, 1]) {
        ctx.strokeStyle = pal.white; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(d * r * 1.04, r * 0.3, r * 0.2, d > 0 ? -Math.PI * 0.8 : -Math.PI * 0.2, d > 0 ? Math.PI * 0.7 : Math.PI * 0.3 - TAU, d < 0); ctx.stroke();
      }
      break;
    case 'diver':
      if (!back) {
        // flying goggles
        line(ctx, pal.hazard.pebble.edge, r * 0.12, -r * 0.7, -r * 0.08, r * 0.7, -r * 0.08);
        for (const d of [-1, 1]) { dot(ctx, d * r * 0.27, -r * 0.04, r * 0.27, pal.gold.face); dot(ctx, d * r * 0.27, -r * 0.04, r * 0.19, pal.glass); }
      }
      break;
    case 'umbrella':
      if (back) {
        // an umbrella held under it, open downwards: beams from straight below stop here
        line(ctx, pal.hazard.pebble.edge, r * 0.1, 0, r * 0.3, 0, r * 0.98);
        ctx.fillStyle = pal.hazard.meteor.edge; ctx.beginPath(); ctx.ellipse(0, r * 0.74 + lip, r * 0.74, r * 0.46, 0, 0, Math.PI); ctx.fill();
        ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.ellipse(0, r * 0.74, r * 0.74, r * 0.46, 0, 0, Math.PI); ctx.fill();
        ctx.fillStyle = pal.white; ctx.beginPath(); ctx.ellipse(0, r * 0.74, r * 0.25, r * 0.46, 0, 0, Math.PI); ctx.fill();
      }
      break;
    case 'snowy':
      if (!back) {
        blob(ctx, [-0.3, -0.62, 0.28, 0.06, -0.74, 0.32, 0.4, -0.6, 0.26], r, 0, pal.white);
        snowflake(ctx, r * 0.02, r * 0.74, r * 0.2, pal.white, r * 0.07);
      }
      break;
    case 'aimer':
      if (!back) {
        // a spyglass, pointing at the rocket
        ctx.fillStyle = pal.gold.edge; ctx.beginPath(); ctx.roundRect(-r * 0.15, r * 0.38, r * 0.3, r * 0.62, r * 0.06); ctx.fill();
        ctx.fillStyle = pal.gold.face; ctx.beginPath(); ctx.roundRect(-r * 0.2, r * 0.84, r * 0.4, r * 0.2, r * 0.06); ctx.fill();
      }
      break;
    case 'zapper':
      if (!back) { zig(ctx, -r * 0.36, -r * 0.9, r * 0.5, pal.hazard.bolt.face); zig(ctx, r * 0.4, -r * 0.86, r * 0.42, pal.hazard.bolt.face); }
      break;
    case 'gloomer':
      if (!back) {
        // a little cloud of its own over its head
        blob(ctx, BODY.small, r * 0.34, -r * 0.98 + lip * 0.6, pal.sulk.storm.edge);
        blob(ctx, BODY.small, r * 0.34, -r * 0.98, pal.sulk.storm.face);
      }
      break;
    case 'rumbler':
      if (!back) for (const [x, y, s] of [[-0.7, 0.16, 0.1], [0.66, -0.12, 0.12], [0.2, 0.52, 0.09], [-0.34, -0.46, 0.08], [0.78, 0.3, 0.07]] as const) dot(ctx, x * r, y * r, s * r, t.edge);
      break;
    case 'streaker':
      if (back) for (const [y, w] of [[-0.3, 0.5], [0.02, 0.7], [0.32, 0.44]] as const) line(ctx, pal.white, r * 0.09, -r * 1.02, y * r, -r * (1.02 + w), y * r);
      break;
    case 'orbiter':
      if (back) { ctx.strokeStyle = t.light; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.5, r * 0.62, 0, 0, TAU); ctx.stroke(); }
      break;
    case 'shy':
      if (!back) { dot(ctx, -r * 0.5, r * 0.18, r * 0.17, pal.cheek); dot(ctx, r * 0.5, r * 0.18, r * 0.17, pal.cheek); }
      break;
    default:
  }
};

registerFarSkies({ feature, horizon });
registerWear(wear);
