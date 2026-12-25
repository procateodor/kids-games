import { TAU, clamp01, easeOutBack, noise, starPath } from '../../kit/canvas';
import type { FriendId } from '../../kit/cast';
import { drawWatcher, type Feeling } from '../../kit/watchers';
import { BODY, blob, dot, drop, line, registerWear, snowflake, zig, type Wear } from './art';
import { disc, hill, hills, peak, registerFarSkies, type Scene } from './backdrop';

/**
 * What the twelve skies have of their own (D-200): the meadow's mill, the lake, the orchard's trees, the great sun at
 * dusk, the moon and the pines, the rainbow, the mountains, the northern lights, the moon's ground, the comet, the
 * ringed planet and the sun's palace. A file apart from backdrop.ts, fetched as a run begins (and
 * with the camp's map). With them, what the clouds of those skies wear and
 * carry (goggles, an umbrella, a spyglass, a cloud of their own). It gives its painters to backdrop.ts and art.ts as
 * it loads.
 */

type Ctx = CanvasRenderingContext2D;

/* ---------------- what answers to the flight ---------------- */

/** Great pale banks of cloud, far off and slow, so a tall sky by day is deep and not one flat blue. */
function banks(ctx: Ctx, sc: Scene): void {
  const { sk, box, u, time, sway, w, h, sky } = sc;
  ctx.fillStyle = sk.drift;
  ctx.globalAlpha = sc.pal.dark ? 0.12 : 0.24;
  const r = Math.min(w * 0.17, u * 2.5);
  const span = w + r * 8;
  for (let i = 0; i < 3; i++) {
    const x = box.l - r * 4 + ((((noise(i * 3 + sky * 11 + 401) + i / 3) * span + time * u * 0.07) % span) + span) % span - sway * u * 0.15;
    const y = box.t + h * (0.24 + i * 0.17 + noise(i + sky * 7 + 420) * 0.05);
    ctx.beginPath();
    // (one outline: a row of domes over a flat foot)
    ctx.moveTo(x - r * 2.2, y);
    for (const [dx, q] of [[-1.75, 0.45], [-0.75, 0.8], [0.5, 0.62], [1.55, 0.5]] as const) ctx.arc(x + dx * r, y - r * 0.2, q * r, Math.PI, 0);
    ctx.lineTo(x + r * 2.2, y);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** How far the way is done, told by the sky: a rainbow that grows from one side to the other by day, a row of stars that are joined one by one by night. */
function way(ctx: Ctx, sc: Scene): void {
  const { life, pal, sk, box, u, w, h, b } = sc;
  if (!life) return;
  const R = Math.min(w * 0.64, h * 0.6);
  const x = (box.l + box.r) / 2;
  const y = b + u * 0.5;
  // (from where it comes in at the screen's side)
  const a = Math.acos(Math.min(1, (w * 0.5) / R));
  const from = Math.PI + a;
  const sweep = Math.PI - a * 2;
  if (!sk.night) {
    const wide = u * 0.34;
    const to = from + sweep * life.done;
    if (life.done > 0) {
      ctx.lineCap = 'round'; ctx.lineWidth = wide + 0.5; ctx.globalAlpha = pal.dark ? 0.26 : 0.38;
      for (let i = 0; i < 6; i++) { ctx.strokeStyle = pal.rainbow[i]!; ctx.beginPath(); ctx.arc(x, y, R - i * wide, from, to); ctx.stroke(); }
      if (life.grows) { ctx.globalAlpha = 0.9; ctx.fillStyle = sk.drift; for (let i = 0; i < 3; i++) { ctx.beginPath(); starPath(ctx, x + Math.cos(to) * (R - i * wide * 2.2), y + Math.sin(to) * (R - i * wide * 2.2), u * (0.2 - i * 0.04), sc.time * 2 + i); ctx.fill(); } }
      ctx.globalAlpha = 1;
    }
    return;
  }
  const n = 8;
  const at = (i: number): readonly [number, number] => { const q = from + (sweep * (i + 0.5)) / n; const d = R * (0.94 + noise(i + sc.sky * 5 + 440) * 0.12); return [x + Math.cos(q) * d, y + Math.sin(q) * d]; };
  const lit = life.done * n;
  ctx.strokeStyle = ctx.fillStyle = sk.drift; ctx.lineWidth = Math.max(1, u * 0.05); ctx.lineCap = 'round'; ctx.globalAlpha = 0.4;
  ctx.beginPath();
  for (let i = 0; i < n - 1 && i + 1 < lit; i++) { const [px, py] = at(i); const [qx, qy] = at(i + 1); const k = Math.min(1, lit - i - 1); ctx.moveTo(px, py); ctx.lineTo(px + (qx - px) * k, py + (qy - py) * k); }
  ctx.stroke();
  for (let i = 0; i < n; i++) { const on = Math.max(0, Math.min(1, lit - i)); const [px, py] = at(i); ctx.globalAlpha = 0.3 + 0.55 * on; ctx.beginPath(); starPath(ctx, px, py, u * (0.1 + 0.13 * on)); ctx.fill(); }
  ctx.globalAlpha = 1;
}

/** Those who look up from the ground, by sky; the pilot is not among them. */
const CREW: readonly FriendId[] = ['tup', 'oac', 'mimi', 'martinel', 'nori', 'ilinca', 'sori'];
const FEEL: Feeling = { now: 0, still: false, joy: 0, gasp: false };
/** The `i`th friend of this sky with the feet at (x, y). */
function friend(ctx: Ctx, sc: Scene, i: number, x: number, y: number): void {
  const { life, u, sky, time } = sc;
  if (!life || life.side < 0) return;
  const crew = CREW.length - 1;
  let id = CREW[(i + sky * 2) % CREW.length]!;
  if (id === life.pilot) id = CREW[(CREW.indexOf(id) + crew - 2) % CREW.length]!;
  const r = Math.max(10, u * 0.46);
  FEEL.now = time * 1000 + 5000; FEEL.still = life.still; FEEL.joy = life.joy; FEEL.gasp = life.gasp;
  drawWatcher(ctx, id, x, y - r, r, i, FEEL, (life.x - x) / (u * 4), -0.9, 'rgb(0 0 0 / 0.14)');
}
/** Whether a friend at `x` is out of the rocket's way. */
function clear(sc: Scene, x: number): boolean { const { side } = sc.life!; return side === 0 || (x < sc.box.l + side - sc.u * 0.6 && x > sc.box.l + sc.u * 0.6); }
/** Friends standing on the near hill (`cx`, `rx` in widths of the screen, `ry` in units), at `ks` of it. */
function onHill(ctx: Ctx, sc: Scene, ks: readonly number[], cx: number, rx: number, ry: number): void {
  const wide = Math.min(sc.w, sc.u * 14);
  const side = sc.life!.side;
  ks.forEach((k, i) => { const x = side > 0 ? sc.box.l + side - sc.u * (0.75 + i * 1.3) - sc.near : k * wide; if (side > 0 && side < sc.u * (1.3 + i * 1.3)) return; const t = (x / sc.w - cx) / rx; friend(ctx, sc, i, sc.near + x, sc.b - sc.u * (ry * Math.sqrt(Math.max(0, 1 - t * t)) - 0.28)); });
}
/** The friends on the ground of a sky that has some. */
function crowd(ctx: Ctx, sc: Scene): void {
  const { sky, u, w, near, far, b, box, pal } = sc;
  if (!sc.life) return;
  switch (sky) {
    case 0: onHill(ctx, sc, [-0.13, 0.03, 0.15], 0.05, 0.62, 1.25); break;
    case 1: {
      // on a small pier, over the water
      const side = sc.life.side;
      const end = box.l + (side > 0 ? Math.min(side, u * 4.6) : Math.min(w * 0.4, u * 4.6));
      ctx.fillStyle = pal.hazard.pebble.edge;
      for (let x = end - u * 0.3; x > box.l; x -= u * 1.2) ctx.fillRect(x, b - u * 0.62, u * 0.14, u * 0.7);
      ctx.beginPath(); ctx.roundRect(box.l - u, b - u * 0.8, end - box.l + u, u * 0.22, u * 0.08); ctx.fill();
      friend(ctx, sc, 0, end - u * 0.75, b - u * 0.76); friend(ctx, sc, 1, end - u * 2, b - u * 0.76);
      break;
    }
    case 2: { const step = Math.max(u * 2.3, w / 8); for (const [i, k] of [[0, -0.5], [1, 0.5], [2, -1.5], [3, -2.5], [4, -3.5]] as const) if ((i > 2) === sc.life.side > 0 && clear(sc, near + k * step)) friend(ctx, sc, i, near + k * step, b - u * 0.42); break; }
    case 3: onHill(ctx, sc, [-0.22, -0.07, 0.08], -0.1, 0.5, 1.3); break;
    case 4: case 7: onHill(ctx, sc, [-0.13, 0.0], -0.24, 0.5, 1.7); break;
    case 5: onHill(ctx, sc, [-0.2, -0.04, 0.12], 0.05, 0.62, 1.25); break;
    // two who climbed up to see
    case 6: for (const i of [1, 2, 0]) if (i ? clear(sc, near + (i - 1.5) * Math.max(u * 4.2, w / 4)) : sc.life.side > 0) friend(ctx, sc, i, near + (i - 1.5) * Math.max(u * 4.2, w / 4), b - u * (1.6 + noise(i + 55)) + u * 0.2); break;
    case 8: for (const i of [0, 1]) {
      const x = sc.life.side > 0 ? box.l + sc.life.side - u * (1 + i * 1.7) : far + (0.04 + i * 0.14) * Math.max(w * 0.7, u * 8);
      if (sc.life.side < 0 || x < box.l + u) continue;
      const t = (x - far) / Math.max(w * 0.7, u * 8);
      friend(ctx, sc, i, x, b + u * (0.65 - 2.6 * Math.sqrt(Math.max(0, 1 - t * t))));
    } break;
    case 11: if (sc.life.side === 0) { friend(ctx, sc, 0, near - u * 0.86, b - u * 0.05); friend(ctx, sc, 1, near + u * 0.86, b - u * 0.05); } break;
    default:
  }
}

/**
 * The clouds made glad come to watch (D-220): with every wave a few more small white heads look over the edge of the
 * lower air, so the sky fills with whom the child has cheered up. Behind everything, half hidden, quite still but for
 * a hop when a wave is won.
 */
function gallery(ctx: Ctx, sc: Scene): void {
  const { life, sk, box, u, w, h, far, b, time, pal } = sc;
  if (!life || life.done < 0.02) return;
  const lobe = Math.max(u * 2.2, w / 9);
  const edge = b - h * 0.3 + lobe * 0.2;
  const first = box.l - lobe + ((far - (box.l + box.r) / 2) % lobe);
  const n = Math.max(1, Math.round((w + lobe) / lobe));
  for (let i = 0; i <= n; i++) {
    // (from the middle out, by turns)
    const place = Math.abs(i * 2 - n);
    const k = clamp01(life.done * (n + 1.5) - place * 0.94);
    if (k <= 0) continue;
    const x = first + i * lobe;
    const r = u * (0.3 + noise(i + sc.sky * 5 + 700) * 0.08);
    const hop = life.still ? 0 : Math.abs(Math.sin(time * 6 + i * 1.3)) * life.joy * r * 0.9;
    const y = edge - lobe * 0.62 + r * (1.2 - 1.55 * easeOutBack(k)) - hop;
    ctx.fillStyle = pal.happy.edge; disc(ctx, x - r * 0.62, y + r * 0.3, r * 0.56); disc(ctx, x + r * 0.62, y + r * 0.3, r * 0.56); disc(ctx, x, y + r * 0.08, r * 0.94);
    ctx.fillStyle = pal.happy.face; disc(ctx, x - r * 0.62, y + r * 0.24, r * 0.54); disc(ctx, x + r * 0.62, y + r * 0.24, r * 0.54); disc(ctx, x, y, r * 0.92);
    const look = Math.max(-1, Math.min(1, (life.x - x) / (u * 4))) * r * 0.1;
    ctx.fillStyle = pal.eye; disc(ctx, x - r * 0.3 + look, y - r * 0.12, r * 0.11); disc(ctx, x + r * 0.3 + look, y - r * 0.12, r * 0.11);
    ctx.fillStyle = pal.cheek; disc(ctx, x - r * 0.56 + look, y + r * 0.12, r * 0.13); disc(ctx, x + r * 0.56 + look, y + r * 0.12, r * 0.13);
    if (life.gasp) { ctx.fillStyle = pal.eye; disc(ctx, x + look, y + r * 0.2, r * 0.12); }
    else { ctx.strokeStyle = pal.eye; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, r * 0.11); ctx.beginPath(); ctx.arc(x + look, y + r * 0.02, r * 0.22, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
    // (the edge it looks over)
    ctx.fillStyle = sk.low; disc(ctx, x, edge, lobe * 0.62);
  }
}

/** What hangs in the sky, behind the first layer of drifting things. */
function feature(ctx: Ctx, sc: Scene): void {
  if (!sc.sk.night) banks(ctx, sc);
  gallery(ctx, sc);
  if (sc.sky !== 5) way(ctx, sc);
  things(ctx, sc);
}
function things(ctx: Ctx, sc: Scene): void {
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
      const R = Math.max(w * 0.44, u * 6.2);
      ctx.lineWidth = u * 0.5;
      ctx.globalAlpha = pal.dark ? 0.5 : 0.8;
      pal.rainbow.forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(far, b + u * 0.6, R - i * u * 0.48, Math.PI, TAU); ctx.stroke(); });
      ctx.globalAlpha = 1;
      break;
    }
    case 7: {
      // the northern lights: three slow curtains, each a soft band with a brighter hem
      ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
      for (let i = 0; i < 3; i++) {
        const at = (k: number): number => box.t + h * (0.16 + i * 0.13) + (Math.sin(k * 5.2 + i * 2 + time * 0.12) + 0.5 * Math.sin(k * 11 + i * 4 - time * 0.09)) * u * 0.9;
        ctx.fillStyle = i === 1 ? sk.glow : sk.far;
        for (let q = 0; q < 3; q++) {
          ctx.globalAlpha = 0.1;
          ctx.beginPath(); ctx.moveTo(box.l, at(0));
          for (let k = 1; k <= 28; k++) ctx.lineTo(box.l + (w * k) / 28, at(k / 28));
          for (let k = 28; k >= 0; k--) ctx.lineTo(box.l + (w * k) / 28, at(k / 28) - u * (0.7 + q * 0.75) * (0.8 + 0.3 * Math.sin(k * 0.9 + i)));
          ctx.fill();
        }
        ctx.strokeStyle = ctx.fillStyle; ctx.globalAlpha = 0.4; ctx.lineWidth = u * 0.1;
        ctx.beginPath(); for (let k = 0; k <= 28; k++) { if (k) ctx.lineTo(box.l + (w * k) / 28, at(k / 28)); else ctx.moveTo(box.l, at(0)); } ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 8: {
      // home, far away: the blue planet over the moon's ground
      const x = box.l + w * 0.78 - sway * u * 0.12;
      const y = box.t + h * 0.6;
      const r = Math.max(u * 1.3, w * 0.05);
      ctx.fillStyle = pal.beam.bubble.face; ctx.globalAlpha = 0.16; disc(ctx, x, y, r * 1.3);
      ctx.globalAlpha = 0.6; ctx.fillStyle = pal.drop.face; disc(ctx, x, y, r);
      ctx.fillStyle = pal.beam.firefly.face; ctx.beginPath(); ctx.ellipse(x - r * 0.36, y - r * 0.24, r * 0.42, r * 0.3, 0.5, 0, TAU); ctx.ellipse(x + r * 0.34, y + r * 0.34, r * 0.34, r * 0.22, -0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = pal.white; ctx.beginPath(); ctx.roundRect(x - r * 0.1, y - r * 0.5, r * 0.8, r * 0.14, r * 0.07); ctx.roundRect(x - r * 0.8, y + r * 0.2, r * 0.7, r * 0.13, r * 0.06); ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 9: {
      // the comet: a bright head, and three tails that thin out across the sky
      const x = box.l + w * 0.76 - sway * u * 0.2;
      const y = box.t + h * 0.2;
      const r = u * 0.72;
      ctx.fillStyle = sk.far;
      for (let i = 0; i < 3; i++) {
        const tx = x - w * (0.78 - i * 0.2);
        const ty = y + h * (0.34 - i * 0.03) + (i - 1) * u * 0.9;
        const n = Math.hypot(tx - x, ty - y) || 1;
        const px = (-(ty - y) / n) * r * (1.15 - i * 0.24);
        const py = ((tx - x) / n) * r * (1.15 - i * 0.24);
        ctx.globalAlpha = 0.16 + i * 0.08;
        ctx.beginPath(); ctx.moveTo(x + px, y + py); ctx.quadraticCurveTo((x + tx) / 2 + px * 0.9, (y + ty) / 2 + py * 0.9 + u * 0.4, tx, ty); ctx.quadraticCurveTo((x + tx) / 2 - px * 0.7, (y + ty) / 2 - py * 0.7 + u * 0.4, x - px, y - py); ctx.fill();
      }
      ctx.globalAlpha = 0.25; disc(ctx, x, y, r * 1.6);
      ctx.globalAlpha = 1; ctx.fillStyle = sk.near; disc(ctx, x, y, r);
      ctx.fillStyle = sk.drift; ctx.globalAlpha = 0.8; disc(ctx, x + r * 0.2, y - r * 0.2, r * 0.6);
      ctx.globalAlpha = 1;
      break;
    }
    case 10: {
      // the ringed planet, low at one side: its bands, its shaded side and its ring in two tones
      const x = box.l + w * 0.24 - sway * u * 0.3;
      const y = b - h * 0.18;
      const r = Math.max(u * 2.7, w * 0.12);
      const ring = (from: number, to: number): void => {
        ctx.strokeStyle = sk.near; ctx.lineWidth = r * 0.17; ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * 0.46, -0.3, from, to); ctx.stroke();
        ctx.strokeStyle = sk.drift; ctx.globalAlpha = 0.35; ctx.lineWidth = r * 0.05; ctx.beginPath(); ctx.ellipse(x, y, r * 1.52, r * 0.38, -0.3, from, to); ctx.stroke(); ctx.globalAlpha = 1;
      };
      ctx.lineCap = 'butt';
      ring(Math.PI, TAU);
      ctx.fillStyle = sk.far; disc(ctx, x, y, r);
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
      ctx.translate(x, y); ctx.rotate(-0.3);
      ctx.fillStyle = sk.glow; ctx.globalAlpha = 0.4;
      ctx.fillRect(-r, -r * 0.62, r * 2, r * 0.18); ctx.fillRect(-r, -r * 0.12, r * 2, r * 0.26); ctx.fillRect(-r, r * 0.46, r * 2, r * 0.14);
      ctx.fillStyle = sk.top; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, TAU); ctx.arc(-r * 0.3, -r * 0.24, r * 1.05, 0, TAU, true); ctx.fill();
      ctx.restore(); ctx.globalAlpha = 1;
      ring(0, Math.PI);
      break;
    }
    case 4: {
      // a thin moon, high up
      const x = box.l + w * 0.8 - sway * u * 0.1;
      const y = box.t + h * 0.16;
      ctx.fillStyle = sk.glow; ctx.globalAlpha = 0.1; disc(ctx, x, y, u * 1.7); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(x, y, u * 0.95, -0.9, Math.PI * 0.95); ctx.quadraticCurveTo(x + u * 0.5, y + u * 0.36, x + Math.cos(-0.9) * u * 0.95, y + Math.sin(-0.9) * u * 0.95); ctx.fill();
      break;
    }
    case 0: case 1: case 2: case 6: {
      // by day, a pale sun high at one side
      const x = box.l + w * 0.84 - sway * u * 0.1;
      const y = box.t + h * 0.13;
      ctx.fillStyle = pal.beam.sun.light;
      // (by night the moon in its place: quieter, so what flies over it stays clear)
      const k = pal.dark ? 0.4 : 0.75;
      ctx.globalAlpha = 0.24 * k; disc(ctx, x, y, u * 1.7); ctx.globalAlpha = 0.4 * k; disc(ctx, x, y, u * 1.25); ctx.globalAlpha = k; disc(ctx, x, y, u * 0.85);
      ctx.globalAlpha = 1;
      break;
    }
    default:
  }
}

/** A round tree of three puffs on its trunk, a lighter side to the sun. */
function tree(ctx: Ctx, x: number, y: number, r: number, leaf: string, trunk: string, light: string): void {
  ctx.fillStyle = trunk; ctx.fillRect(x - r * 0.12, y - r * 0.8, r * 0.24, r * 0.8);
  ctx.fillStyle = leaf; ctx.beginPath();
  for (const [dx, dy, q] of [[-0.45, -0.95, 0.5], [0.45, -0.95, 0.5], [0, -1.4, 0.62]] as const) { ctx.moveTo(x + dx * r + q * r, y + dy * r); ctx.arc(x + dx * r, y + dy * r, q * r, 0, TAU); }
  ctx.fill();
  ctx.fillStyle = light; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.ellipse(x - r * 0.16, y - r * 1.62, r * 0.3, r * 0.18, -0.4, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}
/** A pine of three steps. */
function pine(ctx: Ctx, x: number, y: number, h: number): void { for (let i = 0; i < 3; i++) peak(ctx, x, y - h * i * 0.26, h * (0.3 - i * 0.07), h * 0.46); }
/** A little house with a lit window. */
function house(ctx: Ctx, x: number, y: number, s: number, wall: string, roof: string, lamp: string): void {
  ctx.fillStyle = wall; ctx.fillRect(x - s * 0.5, y - s * 0.62, s, s * 0.62);
  ctx.fillStyle = roof; peak(ctx, x, y - s * 0.58, s * 0.72, s * 0.5);
  ctx.fillStyle = lamp; ctx.fillRect(x - s * 0.12, y - s * 0.42, s * 0.24, s * 0.24);
}

/** What stands at the horizon, and who looks up from it. */
function horizon(ctx: Ctx, sc: Scene): void {
  ground(ctx, sc);
  crowd(ctx, sc);
}
function ground(ctx: Ctx, sc: Scene): void {
  const { sky, pal, sk, box, u, sway, time, w, far, near, b } = sc;
  switch (sky) {
    case 0: {
      // the meadow's mill, its sails turning slowly, and two trees
      const x = near - Math.min(w * 0.3, u * 4.2);
      const y = b - u * 1;
      ctx.fillStyle = sk.drift; ctx.beginPath(); ctx.moveTo(x - u * 0.42, y); ctx.lineTo(x - u * 0.26, y - u * 1.3); ctx.lineTo(x + u * 0.26, y - u * 1.3); ctx.lineTo(x + u * 0.42, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.warn; peak(ctx, x, y - u * 1.26, u * 0.4, u * 0.42);
      ctx.fillStyle = pal.hazard.pebble.edge; ctx.fillRect(x - u * 0.11, y - u * 0.4, u * 0.22, u * 0.4);
      for (let i = 0; i < 4; i++) { const a = time * 0.5 + (i * Math.PI) / 2; line(ctx, pal.hazard.pebble.edge, u * 0.05, x, y - u * 1.3, x + Math.cos(a) * u * 0.95, y - u * 1.3 + Math.sin(a) * u * 0.95); line(ctx, pal.white, u * 0.17, x + Math.cos(a + 0.12) * u * 0.38, y - u * 1.3 + Math.sin(a + 0.12) * u * 0.38, x + Math.cos(a + 0.05) * u * 0.88, y - u * 1.3 + Math.sin(a + 0.05) * u * 0.88); }
      tree(ctx, near + Math.min(w * 0.3, u * 4), b - u * 0.95, u * 0.7, sk.near, pal.hazard.pebble.edge, sk.drift); tree(ctx, near + Math.min(w * 0.4, u * 5.2), b - u * 0.7, u * 0.9, sk.near, pal.hazard.pebble.edge, sk.drift);
      break;
    }
    case 2: case 5:
      hills(ctx, sc);
      if (sky === 2) for (let i = 0; i < 7; i++) {
        // the orchard's round trees, with their apples
        const x = near + (i - 3) * Math.max(u * 2.3, w / 8);
        const y = b - u * (1.1 + 0.4 * noise(i + 40));
        tree(ctx, x, y + u * 0.7, u * 0.86, sk.near, pal.hazard.pebble.edge, sk.drift);
        ctx.fillStyle = sk.glow; disc(ctx, x - u * 0.3, y - u * 0.1, u * 0.12); disc(ctx, x + u * 0.24, y + u * 0.22, u * 0.12); disc(ctx, x + u * 0.1, y - u * 0.36, u * 0.12);
      }
      break;
    case 1:
      ctx.fillStyle = sk.far; hill(ctx, far - w * 0.2, b - u * 1.3, w * 0.4, u * 1.1); hill(ctx, far + w * 0.34, b - u * 1.3, w * 0.34, u * 0.8);
      ctx.fillStyle = sk.near; ctx.fillRect(box.l, b - u * 1.4, w, u * 1.4);
      ctx.fillStyle = sk.drift; ctx.globalAlpha = 0.4;
      for (let i = 0; i < 8; i++) ctx.fillRect(box.l + noise(i + 60) * w + sway * u * 0.4, b - u * (0.2 + noise(i + 70) * 1), u * (0.8 + noise(i + 80)), u * 0.07);
      ctx.globalAlpha = 1;
      // two sails out on the water
      for (const [k, s] of [[-0.24, 0.8], [0.3, 0.55]] as const) {
        const x = far + k * w + Math.sin(time * 0.1 + k * 9) * u * 0.8;
        const y = b - u * 1.05;
        ctx.fillStyle = pal.white; ctx.beginPath(); ctx.moveTo(x - u * 0.06, y - u * 0.16 * s); ctx.lineTo(x - u * 0.06, y - u * 1.4 * s); ctx.lineTo(x - u * 0.66 * s, y - u * 0.16 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.moveTo(x + u * 0.04, y - u * 0.16 * s); ctx.lineTo(x + u * 0.04, y - u * 1.1 * s); ctx.lineTo(x + u * 0.5 * s, y - u * 0.16 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pal.hazard.pebble.edge; ctx.beginPath(); ctx.moveTo(x - u * 0.7 * s, y - u * 0.1 * s); ctx.lineTo(x + u * 0.66 * s, y - u * 0.1 * s); ctx.lineTo(x + u * 0.42 * s, y + u * 0.18 * s); ctx.lineTo(x - u * 0.46 * s, y + u * 0.18 * s); ctx.closePath(); ctx.fill();
      }
      break;
    case 3:
      // birds going home in a row
      ctx.strokeStyle = sk.near; ctx.lineWidth = u * 0.07; ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const x = box.l + ((((time * 0.25 + i * 0.75) * u) % (w + u * 4)) - u * 2); const y = b - u * (3.6 + Math.abs(i - 2) * 0.3); const f = 0.12 + 0.08 * Math.sin(time * 5 + i); ctx.beginPath(); ctx.moveTo(x - u * 0.24, y - u * f); ctx.quadraticCurveTo(x - u * 0.1, y - u * f, x, y); ctx.quadraticCurveTo(x + u * 0.1, y - u * f, x + u * 0.24, y - u * f); ctx.stroke(); }
      ctx.fillStyle = sk.far; hill(ctx, far - w * 0.26, b, w * 0.42, u * 2.5); hill(ctx, far + w * 0.3, b, w * 0.5, u * 2);
      ctx.fillStyle = sk.near; hill(ctx, near - w * 0.1, b, w * 0.5, u * 1.3); hill(ctx, near + w * 0.44, b, w * 0.4, u * 1.05);
      break;
    case 4: case 7:
      ctx.fillStyle = sk.near; hill(ctx, near - w * 0.24, b, w * 0.5, u * 1.7); hill(ctx, near + w * 0.34, b, w * 0.46, u * 1.3);
      // pines on the ridge
      for (let i = 0; i < 11; i++) pine(ctx, near + ((i + noise(i + 30)) / 11 - 0.5) * w, b - u * (0.5 + 0.5 * noise(i + 31)), u * (1.4 + 0.8 * noise(i + 32)));
      if (sky === 4) { house(ctx, near + w * 0.1, b - u * 0.5, u * 0.9, sk.far, sk.top, sk.glow); house(ctx, near - w * 0.28, b - u * 0.3, u * 0.75, sk.far, sk.top, sk.glow); }
      break;
    case 6:
      ctx.fillStyle = sk.far;
      for (let i = 0; i < 5; i++) peak(ctx, far + (i - 2) * Math.max(u * 3.4, w / 5), b, Math.max(u * 2.6, w / 6.5), u * (3.4 + 1.6 * noise(i + 50)));
      ctx.fillStyle = sk.drift;
      for (let i = 0; i < 5; i++) { const hh = u * (3.4 + 1.6 * noise(i + 50)); const x = far + (i - 2) * Math.max(u * 3.4, w / 5); const q = Math.max(u * 2.6, w / 6.5); ctx.beginPath(); ctx.moveTo(x, b - hh); ctx.lineTo(x + q * 0.34, b - hh * 0.66); ctx.lineTo(x + q * 0.16, b - hh * 0.73); ctx.lineTo(x + q * 0.02, b - hh * 0.6); ctx.lineTo(x - q * 0.14, b - hh * 0.73); ctx.lineTo(x - q * 0.34, b - hh * 0.66); ctx.closePath(); ctx.fill(); }
      // (their side away from the sun)
      ctx.fillStyle = sk.near; ctx.globalAlpha = 0.24;
      for (let i = 0; i < 5; i++) { const hh = u * (3.4 + 1.6 * noise(i + 50)); const x = far + (i - 2) * Math.max(u * 3.4, w / 5); const q = Math.max(u * 2.6, w / 6.5); ctx.beginPath(); ctx.moveTo(x, b - hh); ctx.lineTo(x - q, b); ctx.lineTo(x - q * 0.1, b); ctx.closePath(); ctx.fill(); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = sk.near;
      for (let i = 0; i < 4; i++) peak(ctx, near + (i - 1.5) * Math.max(u * 4.2, w / 4), b, Math.max(u * 3, w / 5.4), u * (1.6 + noise(i + 55)));
      break;
    case 8:
      // the moon's own ground, with its craters
      ctx.fillStyle = sk.far; hill(ctx, far, b + u * 0.4, Math.max(w * 0.7, u * 8), u * 2.6);
      ctx.fillStyle = sk.near;
      for (let i = 0; i < 6; i++) {
        const x = far + ((i + 0.3 + noise(i + 90) * 0.4) / 6 - 0.5) * Math.max(w * 0.86, u * 9);
        const y = b - u * (0.35 + (i % 2) * 0.75 + noise(i + 91) * 0.2);
        const q = u * (0.34 + noise(i + 92) * 0.4);
        ctx.fillStyle = sk.near; ctx.beginPath(); ctx.ellipse(x, y, q, q * 0.36, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = sk.drift; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.ellipse(x, y + q * 0.08, q, q * 0.36, 0, 0.2, Math.PI - 0.2); ctx.ellipse(x, y - q * 0.04, q, q * 0.36, 0, Math.PI - 0.2, 0.2, true); ctx.fill(); ctx.globalAlpha = 1;
      }
      // a little flag somebody left
      line(ctx, sk.drift, u * 0.06, far - w * 0.12, b - u * 2.5, far - w * 0.12, b - u * 3.4);
      ctx.fillStyle = pal.warn; ctx.beginPath(); ctx.moveTo(far - w * 0.12, b - u * 3.4); ctx.lineTo(far - w * 0.12 + u * 0.6, b - u * 3.2); ctx.lineTo(far - w * 0.12, b - u * 3); ctx.closePath(); ctx.fill();
      break;
    case 11:
      // the palace: towers with pointed roofs
      for (let i = 0; i < 5; i++) {
        const x = near + (i - 2) * u * 1.7;
        const hh = u * (i === 2 ? 3.6 : i % 2 ? 2.6 : 1.9);
        ctx.fillStyle = sk.far; ctx.fillRect(x - u * 0.5, b - hh, u, hh);
        ctx.fillStyle = sk.near; peak(ctx, x, b - hh, u * 0.66, u * 1.1);
        ctx.fillStyle = sk.drift; disc(ctx, x, b - hh * 0.62, u * 0.17);
        line(ctx, sk.near, u * 0.05, x, b - hh - u, x, b - hh - u * 1.6);
        ctx.fillStyle = pal.warn; const wave = Math.sin(time * 2 + i) * u * 0.05; ctx.beginPath(); ctx.moveTo(x, b - hh - u * 1.6); ctx.lineTo(x + u * 0.42, b - hh - u * 1.45 + wave); ctx.lineTo(x, b - hh - u * 1.3); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = sk.near; ctx.beginPath(); ctx.arc(near, b - u * 0.5, u * 0.32, Math.PI, 0); ctx.lineTo(near + u * 0.32, b); ctx.lineTo(near - u * 0.32, b); ctx.closePath(); ctx.fill();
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
        // flying goggles: up on its brow, and down over its eyes as it is about to swoop
        const down = mood === 2;
        const y = down ? -0.02 : -0.46;
        line(ctx, pal.hazard.pebble.edge, r * 0.13, -r * (down ? 0.78 : 0.6), y * r, r * (down ? 0.78 : 0.62), y * r);
        for (const d of [-1, 1]) { dot(ctx, d * r * 0.27, y * r, r * 0.27, pal.gold.edge); dot(ctx, d * r * 0.27, (y - 0.03) * r, r * 0.25, pal.gold.face); dot(ctx, d * r * 0.27, (y - 0.03) * r, r * 0.18, pal.glass); if (down) { dot(ctx, d * r * 0.27, r * 0.02, r * 0.09, pal.eye); } line(ctx, pal.white, r * 0.05, d * r * 0.27 - r * 0.08, (y - 0.06) * r, d * r * 0.27 - r * 0.01, (y - 0.12) * r); }
      }
      break;
    case 'umbrella':
      if (back) {
        // an umbrella held under it, open downwards: beams from straight below stop here
        // (five ribs, the cloth hanging in scallops between them, and the spike at its middle)
        const y = r * 0.78;
        line(ctx, pal.hazard.pebble.edge, r * 0.1, 0, y + r * 0.3, 0, y + r * 0.86);
        ctx.fillStyle = pal.hazard.meteor.edge; ctx.beginPath(); ctx.ellipse(0, y + lip, r * 0.98, r * 0.68, 0, 0, Math.PI); ctx.ellipse(0, y, r * 0.98, r * 0.16, 0, 0, TAU); ctx.fill();
        for (let i = 0; i < 5; i++) {
          const a = r * (-0.98 + i * 0.392);
          const c = a + r * 0.392;
          ctx.fillStyle = i % 2 ? pal.white : pal.warn;
          ctx.beginPath(); ctx.moveTo(a, y); ctx.quadraticCurveTo((a + c) / 2, y + r * 0.24, c, y); ctx.quadraticCurveTo(c * 0.94, y + r * 0.5, 0, y + r * 0.7); ctx.quadraticCurveTo(a * 0.94, y + r * 0.5, a, y); ctx.fill();
        }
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
