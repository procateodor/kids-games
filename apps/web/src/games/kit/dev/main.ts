/**
 * The collectibles' preview (D-179), development only (`/src/games/kit/dev/index.html` on the dev server; not part of
 * any build, as snake/dev is not). Three modes:
 * - the sheet (default; `?theme=night` for the night theme): every kind and variant, the old drawing next to the kit's,
 *   at a phone, a tablet and a large size, each on its game's own ground;
 * - `?mode=motion`: the kit's idle motion and the pop when an item is gathered, looping;
 * - `?mode=bench`: 200 (and 1000) items a frame drawn the old way and from the kit's sprites, timed.
 */
import '@/design/fonts.css';
import '@/design/theme-fonts.css';
import '@/design/ui.css';
import { headingFont, readThemePalette } from '../palette';
import {
  CollectEffects, CollectibleSprites, bob, collectiblePalette, drawGlints, drawRays, drawRingHalf, flap, sway,
  type CollectibleKind, type CollectiblePalette, type CollectibleVariant,
} from '../collectibles';
import { drawPowerToken, type TokenSign } from '../token';
import * as old from './old';
import { readPalette as snakePalette } from '../../snake/render/palette';
import { readPalette as highwayPalette } from '../../highway/render/palette';
import { readPalette as jetPalette } from '../../jet/render/palette';
import { readPalette as runnerPalette } from '../../runner/render/palette';
import { readPalette as hillsPalette } from '../../hills/render/palette';
import { readPalette as rocketPalette } from '../../rocket/render/palette';
import { readPalette as cloudPalette } from '../../cloud/render/palette';
import { rgb } from '../palette';

const params = new URLSearchParams(location.search);
const night = params.get('theme') === 'night';
const mode = params.get('mode') ?? 'sheet';
const html = document.documentElement;
html.dataset.brand = params.get('brand') ?? 'poiana';
html.classList.toggle('dark', night);
html.dataset.theme = night ? 'dark' : 'light';

const root = document.getElementById('root')!;
root.setAttribute('data-ui', '');
const dpr = window.devicePixelRatio || 1;
const el = document.body;
const font = headingFont(el);
const theme = readThemePalette(el);
const cpal: CollectiblePalette = collectiblePalette(theme, font);
const sprites = new CollectibleSprites(cpal, dpr);
const P = {
  snake: snakePalette(el), highway: highwayPalette(el), jet: jetPalette(el), runner: runnerPalette(el),
  hills: hillsPalette(el), rocket: rocketPalette(el), cloud: cloudPalette(el),
};

/** The kit's item at rest (golden: still rays and both glints), centred at the origin. */
function kitItem(ctx: CanvasRenderingContext2D, kind: CollectibleKind, variant: CollectibleVariant, r: number, seq = 0, now = 0, id = 0, still = true) {
  if (variant === 'golden') drawRays(ctx, 0, 0, r, now, still, cpal.golden.face);
  if (kind === 'firefly') sprites.drawFirefly(ctx, variant, 0, 0, r, flap(now, id, still), 0.5);
  else sprites.draw(ctx, kind, variant, 0, 0, r, seq);
  if (variant === 'golden') drawGlints(ctx, 0, 0, r, now, id, still, cpal.glint);
}

/* ---------------- the sheet ---------------- */

interface Row {
  label: string;
  games: string;
  ground: string;
  old: (ctx: CanvasRenderingContext2D, r: number) => void;
  kit: (ctx: CanvasRenderingContext2D, r: number) => void;
}

const SIZES = [{ r: 8, name: 'phone' }, { r: 14, name: 'tablet' }, { r: 22, name: 'large' }] as const;
const BOX = 84;

const s = P.snake; const h = P.highway; const j = P.jet; const ru = P.runner; const hi = P.hills; const ro = P.rocket; const cl = P.cloud;
const ROWS: Row[] = [
  { label: 'Apple', games: 'Snake', ground: s.lawnAlt, old: (c, r) => old.snakeApple(c, r / 0.34, s.apple, s.appleDark, s.leaf, s.stem), kit: (c, r) => kitItem(c, 'apple', 'plain', r) },
  { label: 'Golden apple', games: 'Snake', ground: s.lawnAlt, old: (c, r) => old.snakeGolden(c, r / 0.34, s.gold, s.goldDark, s.leaf, s.stem, 300), kit: (c, r) => kitItem(c, 'apple', 'golden', r) },
  { label: 'Poison apple', games: 'Snake', ground: s.lawnAlt, old: (c, r) => old.snakePoison(c, r / 0.34, s.poison, s.poisonDark, s.stem), kit: (c, r) => kitItem(c, 'apple', 'poison', r) },
  { label: 'Gem (in order: 3)', games: 'Snake', ground: s.lawnAlt, old: (c, r) => old.snakeGem(c, r / 0.34, s, 3, font, 0), kit: (c, r) => kitItem(c, 'gem', 'plain', r, 3) },
  { label: 'Gem', games: 'Snake', ground: s.lawnAlt, old: (c, r) => old.snakeGem(c, r / 0.34, s, 0, font, 0), kit: (c, r) => kitItem(c, 'gem', 'plain', r) },
  { label: 'Carrot', games: 'Highway, Runner', ground: h.road, old: (c, r) => old.carrot(c, r, h.carrot, h.carrotShade, h.leaf), kit: (c, r) => kitItem(c, 'carrot', 'plain', r) },
  { label: 'Golden carrot', games: 'Highway, Runner', ground: h.road, old: (c, r) => { old.carrot(c, r * 1.16, h.gold, h.goldShade, h.leaf); old.turningGlint(c, r * 0.97, -r * 0.32, r * 0.29, h.mark, 0); }, kit: (c, r) => kitItem(c, 'carrot', 'golden', r * 1.16) },
  { label: 'Strawberry', games: 'Jet, Runner', ground: j.road, old: (c, r) => old.berry(c, r, j.berry, j.berryShade, j.leaf), kit: (c, r) => kitItem(c, 'berry', 'plain', r) },
  { label: 'Golden strawberry', games: 'Jet, Runner', ground: j.road, old: (c, r) => { old.berry(c, r * 1.13, j.gold, j.goldShade, j.leaf); old.turningGlint(c, r, -r * 0.33, r * 0.3, j.mark, 0); }, kit: (c, r) => kitItem(c, 'berry', 'golden', r * 1.13) },
  { label: 'Acorn', games: 'Hills', ground: hi.sky, old: (c, r) => old.hillsAcorn(c, r, hi.acorn, hi.acornCap), kit: (c, r) => kitItem(c, 'acorn', 'plain', r) },
  { label: 'Acorn', games: 'Runner', ground: ru.path, old: (c, r) => old.runnerAcorn(c, r, ru.acorn, ru.acornShade, ru.acornCap), kit: (c, r) => kitItem(c, 'acorn', 'plain', r) },
  { label: 'Golden acorn', games: 'Runner', ground: ru.path, old: (c, r) => { old.runnerAcorn(c, r * 1.19, ru.gold, ru.goldShade, ru.goldShade); old.turningGlint(c, r * 1.37, -r * 0.5, r * 0.5, ru.mark, 0); }, kit: (c, r) => kitItem(c, 'acorn', 'golden', r * 1.19) },
  { label: 'Raindrop', games: 'Cloud', ground: cl.sky, old: (c, r) => old.drop(c, r, cl.drop, cl.dropLight), kit: (c, r) => kitItem(c, 'drop', 'plain', r) },
  { label: 'Golden raindrop', games: 'Cloud', ground: cl.sky, old: (c, r) => old.drop(c, r * 1.21, cl.gold, cl.mark), kit: (c, r) => kitItem(c, 'drop', 'golden', r * 1.21) },
  { label: 'Firefly', games: 'Rocket', ground: ro.sky, old: (c, r) => old.firefly(c, r / 0.3, rgb(ro.glow, 0.27), ro.wing, ro.firefly), kit: (c, r) => kitItem(c, 'firefly', 'plain', r * 0.85) },
  {
    label: 'Ring (to fly through)', games: 'Rocket', ground: ro.sky,
    old: (c, r) => { const cell = r * 1.7; old.ringHalf(c, 0, 0, cell * 0.34, cell * 1.05, false, ro.ring, Math.max(3, cell * 0.17)); old.ringHalf(c, 0, 0, cell * 0.34, cell * 1.05, true, ro.ring, Math.max(3, cell * 0.17)); },
    kit: (c, r) => { const cell = r * 1.7; const t = { face: ro.ring, edge: rgb(theme.hue.orange[700]), light: cpal.carrot.light }; drawRingHalf(c, 0, 0, cell * 0.34, cell * 1.05, false, t, Math.max(3, cell * 0.17)); drawRingHalf(c, 0, 0, cell * 0.34, cell * 1.05, true, t, Math.max(3, cell * 0.17)); },
  },
];

const TOKENS: { sign: TokenSign; color: string; snake?: old.SnakePower }[] = [
  { sign: 'shield', color: h.power.shield, snake: 'shield' },
  { sign: 'magnet', color: h.power.magnet, snake: 'magnet' },
  { sign: 'slow', color: h.power.slow, snake: 'slow' },
  { sign: 'double', color: h.power.double, snake: 'double' },
  { sign: 'ghost', color: s.power.ghost, snake: 'ghost' },
  { sign: 'shrink', color: s.power.shrink, snake: 'shrink' },
];

function cellCanvas(ground: string, draw: (ctx: CanvasRenderingContext2D) => void, w = BOX, hgt = BOX) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * dpr); cv.height = Math.round(hgt * dpr);
  cv.style.cssText = `width:${w}px;height:${hgt}px;display:block;border-radius:12px;background:${ground}`;
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, (w / 2) * dpr, (hgt / 2) * dpr);
  draw(ctx);
  return cv;
}

function text(tag: string, content: string, css: string) {
  const e = document.createElement(tag);
  e.textContent = content;
  e.style.cssText = css;
  return e;
}

function sheet() {
  document.title = `Collectibles: old and new (${night ? 'night' : 'day'})`;
  const fg = rgb(theme.ink);
  const muted = `color-mix(in srgb, ${fg} 60%, transparent)`;
  root.style.cssText = `background:var(--background, ${theme.board});color:${fg};font-family:${font};padding:28px 32px;width:max-content`;
  root.append(text('h1', `Collectibles in the app's sticker style · ${night ? 'night' : 'day'} theme`, 'margin:0 0 4px;font-size:26px;font-weight:800'));
  root.append(text('p', 'Old drawing (left three) next to the shared kit (right three), at the item sizes on a phone, a tablet and a large screen (radius 8, 14 and 22 px; golden items 13–21 % larger, as in the games). Each square is its game\'s own ground. Golden items are shown at rest: under motion the rays turn and the two glints twinkle in turn.', `margin:0 0 18px;max-width:980px;font-size:15px;line-height:1.4;color:${muted};font-family:system-ui, sans-serif`));

  const grid = document.createElement('div');
  grid.style.cssText = `display:grid;grid-template-columns:200px repeat(3, ${BOX}px) 24px repeat(3, ${BOX}px);gap:10px 10px;align-items:center`;
  const head = (t: string, css = '') => grid.append(text('div', t, `font-size:13px;font-weight:800;text-align:center;font-family:system-ui, sans-serif;${css}`));
  head('', ''); for (const z of SIZES) head(`Old · ${z.name}`, `color:${muted}`); head(''); for (const z of SIZES) head(`New · ${z.name}`);
  for (const row of ROWS) {
    const lab = document.createElement('div');
    lab.append(text('div', row.label, 'font-size:16px;font-weight:800'), text('div', row.games, `font-size:12px;color:${muted};font-family:system-ui, sans-serif`));
    grid.append(lab);
    for (const z of SIZES) grid.append(cellCanvas(row.ground, (c) => row.old(c, z.r)));
    grid.append(text('div', '→', `text-align:center;color:${muted}`));
    for (const z of SIZES) grid.append(cellCanvas(row.ground, (c) => row.kit(c, z.r)));
  }
  root.append(grid);

  // the power tokens: the shared token (Highway, Jet, Runner, Rocket, Hills, Cloud) and Snake's own squares
  root.append(text('h2', 'Power tokens', 'margin:30px 0 4px;font-size:20px;font-weight:800'));
  root.append(text('p', 'Top: the shared token before and after (radius 14 and 22 px, on the Highway\'s road). Bottom: Snake\'s own square tokens, and its two signs (ghost, scissors) now in the shared token, should Snake take it up in phase 2.', `margin:0 0 12px;max-width:980px;font-size:14px;color:${muted};font-family:system-ui, sans-serif`));
  const tg = document.createElement('div');
  tg.style.cssText = `display:grid;grid-template-columns:200px repeat(${TOKENS.length}, ${BOX}px);gap:10px;align-items:center`;
  const tl = (a: string, b: string) => { const d = document.createElement('div'); d.append(text('div', a, 'font-size:15px;font-weight:800'), text('div', b, `font-size:12px;color:${muted};font-family:system-ui, sans-serif`)); tg.append(d); };
  tl('', ''); for (const t of TOKENS) tg.append(text('div', String(t.sign), 'font-size:13px;font-weight:800;text-align:center;font-family:system-ui, sans-serif'));
  for (const r of [14, 22]) {
    tl(`Old · r ${r}`, 'shared token');
    for (const t of TOKENS) tg.append(t.sign === 'ghost' || t.sign === 'shrink' ? text('div', '', '') : cellCanvas(h.road, (c) => old.powerToken(c, r, t.sign as 'shield', t.color, h.mark, font)));
    tl(`New · r ${r}`, 'shared token');
    for (const t of TOKENS) tg.append(cellCanvas(h.road, (c) => drawPowerToken(c, r, t.sign, t.color, h.mark, font)));
  }
  tl('Old · Snake', 'its square tokens, r 14');
  for (const t of TOKENS) tg.append(cellCanvas(s.lawnAlt, (c) => old.snakePower(c, 14 / 0.42, t.snake!, s.power[t.snake!], font)));
  tl('New · Snake', 'the shared token, r 14');
  for (const t of TOKENS) tg.append(cellCanvas(s.lawnAlt, (c) => drawPowerToken(c, 14, t.sign, s.power[t.snake!], '#ffffff', font)));
  root.append(tg);

  // a crowd: how they read together on their grounds
  root.append(text('h2', 'Side by side', 'margin:30px 0 10px;font-size:20px;font-weight:800'));
  const kinds: [CollectibleKind, string][] = [['apple', s.lawnAlt], ['carrot', h.road], ['berry', j.road], ['acorn', hi.sky], ['drop', cl.sky], ['firefly', ro.sky], ['gem', s.lawn]];
  for (const variantRow of [false, true]) {
    const line = document.createElement('div');
    line.style.cssText = 'display:flex;gap:12px;margin-bottom:12px';
    for (const [k, g] of kinds) {
      line.append(cellCanvas(g, (c) => {
        const v: CollectibleVariant = variantRow ? 'golden' : 'plain';
        if (variantRow && k === 'firefly') { old.firefly(c, 16 / 0.3, rgb(ro.glow, 0.27), ro.wing, ro.firefly); return; }
        kitItem(c, k, v, 16, k === 'gem' && variantRow ? 2 : 0);
      }, 120, 96));
    }
    root.append(line);
  }
  root.append(text('p', 'Second row: the golden variants (and the gem with its number). The firefly has no golden variant in any game; the old one is shown there for scale.', `margin:0;font-size:13px;color:${muted};font-family:system-ui, sans-serif`));
  html.dataset.ready = '1';
}

/* ---------------- the motion loop ---------------- */

function motion() {
  const W = 960; const H = 360;
  root.style.cssText = `background:${theme.board};padding:0;width:${W}px`;
  const cv = document.createElement('canvas');
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.cssText = `width:${W}px;height:${H}px;display:block`;
  root.append(cv);
  const ctx = cv.getContext('2d')!;
  const fx = new CollectEffects(sprites, 16);
  const still = params.get('still') === '1';
  const items: { kind: CollectibleKind; variant: CollectibleVariant; ground: string; seq: number }[] = [
    { kind: 'apple', variant: 'plain', ground: s.lawnAlt, seq: 0 }, { kind: 'apple', variant: 'golden', ground: s.lawnAlt, seq: 0 },
    { kind: 'apple', variant: 'poison', ground: s.lawnAlt, seq: 0 }, { kind: 'gem', variant: 'plain', ground: s.lawnAlt, seq: 2 },
    { kind: 'carrot', variant: 'plain', ground: h.road, seq: 0 }, { kind: 'carrot', variant: 'golden', ground: h.road, seq: 0 },
    { kind: 'berry', variant: 'plain', ground: j.road, seq: 0 }, { kind: 'berry', variant: 'golden', ground: j.road, seq: 0 },
    { kind: 'acorn', variant: 'plain', ground: hi.sky, seq: 0 }, { kind: 'drop', variant: 'plain', ground: cl.sky, seq: 0 },
    { kind: 'drop', variant: 'golden', ground: cl.sky, seq: 0 }, { kind: 'firefly', variant: 'plain', ground: ro.sky, seq: 0 },
  ];
  const cols = 6; const cw = W / cols; const ch = H / 2; const r = 24;
  const gone = new Array(items.length).fill(-1e9);
  const turn = new Array(items.length).fill(0);
  const t0 = performance.now();
  const frame = (t: number) => {
    const now = t - t0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    items.forEach((it, i) => {
      const x = (i % cols) * cw; const y = Math.floor(i / cols) * ch;
      ctx.fillStyle = it.ground; ctx.fillRect(x, y, cw, ch);
      const cx = x + cw / 2; const cy = y + ch / 2;
      // each item is gathered in turn, once every few seconds, and comes back
      const round = Math.floor((now + 2400 - i * 250) / 3600);
      if (round > turn[i]) { turn[i] = round; gone[i] = now; fx.spawn(cx, cy, r, it.kind, it.variant, now, still, it.seq); }
      if (now - gone[i] < 900) return;
      ctx.save();
      ctx.translate(cx, cy + bob(now, i, still) * r * 0.12);
      ctx.rotate(sway(now, i, still));
      kitItem(ctx, it.kind, it.variant, r, it.seq, now, i, still);
      ctx.restore();
    });
    fx.draw(ctx, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  html.dataset.ready = '1';
}

/* ---------------- the bench ---------------- */

type Drawer = (ctx: CanvasRenderingContext2D, i: number, now: number) => void;

async function bench() {
  const W = 1280; const H = 800;
  // the board's canvas (accelerated: the time is the main thread's, issuing the draws) and one kept in software memory
  // (`willReadFrequently`), where reading a pixel back waits for the whole picture: the cost on a device with no GPU canvas
  const make = (soft: boolean) => {
    const cv = document.createElement('canvas');
    cv.width = W * dpr; cv.height = H * dpr;
    cv.style.cssText = `width:${W / 2}px;height:${H / 2}px;display:inline-block`;
    root.append(cv);
    return cv.getContext('2d', soft ? { willReadFrequently: true } : undefined)!;
  };
  const gpu = make(false);
  const cpu = make(true);
  const R = 12;
  const KINDS: CollectibleKind[] = ['carrot', 'berry', 'apple', 'drop', 'acorn'];
  // the old way: each item's paths, every frame
  const oldOne: Drawer = (c, i, now) => {
    switch (i % 5) {
      case 0: old.carrot(c, R, h.carrot, h.carrotShade, h.leaf); break;
      case 1: old.berry(c, R, j.berry, j.berryShade, j.leaf); break;
      case 2: old.snakeApple(c, R / 0.34, s.apple, s.appleDark, s.leaf, s.stem); break;
      case 3: old.drop(c, R, cl.drop, cl.dropLight); break;
      default: old.hillsAcorn(c, R, hi.acorn, hi.acornCap);
    }
    if (i % 10 === 9) old.turningGlint(c, R * 0.9, -R * 0.3, R * 0.3, h.mark, now);
  };
  // the kit: one sprite each, golden ones with their live glints
  const newOne: Drawer = (c, i, now) => {
    const golden = i % 10 === 9;
    sprites.draw(c, KINDS[i % 5]!, golden ? 'golden' : 'plain', 0, 0, R);
    if (golden) drawGlints(c, 0, 0, R, now, i, false, cpal.glint);
  };
  const run = (ctx: CanvasRenderingContext2D, draw: Drawer, n: number, frames: number, flush: boolean) => {
    const times: number[] = [];
    for (let f = 0; f < frames; f++) {
      const now = f * 16.7;
      const t = performance.now();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = h.road; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.translate(((i * 97) % (W - 40)) + 20, ((i * 61) % (H - 40)) + 20 + bob(now, i, false) * R * 0.12);
        ctx.rotate(sway(now, i, false));
        draw(ctx, i, now);
        ctx.restore();
      }
      if (flush) ctx.getImageData(0, 0, 1, 1);
      times.push(performance.now() - t);
    }
    times.sort((a, b) => a - b);
    const q = (p: number) => times[Math.min(times.length - 1, Math.floor(times.length * p))]!;
    return { median: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3) };
  };
  const pause = () => new Promise((done) => setTimeout(done, 30));
  // warm up both (and fill the sprite cache), then alternate so neither gets a cold or a hot turn; keep the better of two
  run(gpu, oldOne, 200, 20, false); run(gpu, newOne, 200, 20, false);
  const results: Record<string, unknown> = { dpr, spritesDrawn: sprites.drawn };
  for (const n of [200, 1000]) {
    for (const soft of [false, true]) {
      const ctx = soft ? cpu : gpu;
      const frames = soft ? 60 : 150;
      const o = run(ctx, oldOne, n, frames, soft); await pause();
      const k = run(ctx, newOne, n, frames, soft); await pause();
      const o2 = run(ctx, oldOne, n, frames, soft); await pause();
      const k2 = run(ctx, newOne, n, frames, soft); await pause();
      const label = `${n} items, ${soft ? 'software canvas, drawn to the last pixel' : 'GPU canvas, main thread'}`;
      results[label] = {
        old: { median: Math.min(o.median, o2.median), p95: Math.min(o.p95, o2.p95) },
        kit: { median: Math.min(k.median, k2.median), p95: Math.min(k.p95, k2.p95) },
      };
      console.log(label, JSON.stringify(results[label]));
    }
  }
  results.spritesAfter = sprites.size;
  const pre = text('pre', JSON.stringify(results, null, 2), 'font:14px ui-monospace, monospace;padding:16px');
  root.prepend(pre);
  (window as unknown as { benchResults: unknown }).benchResults = results;
  html.dataset.ready = '1';
}

if (mode === 'motion') motion();
// (after the page has loaded, so the bench's long synchronous run does not hold the load up)
else if (mode === 'bench') addEventListener('load', () => setTimeout(() => void bench(), 200));
else void document.fonts.ready.then(sheet);
