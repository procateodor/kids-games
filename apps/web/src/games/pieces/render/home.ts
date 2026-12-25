import { paintGarland, type RoomSpec } from '../../kit/rooms';
import { paintScenery, type Prop, type SceneSpec, type SceneryPalette } from '../../kit/scenery';

/**
 * Where a finished picture lives (original): once its last piece is in, the white card becomes a place. A boat has a
 * lake under it, a fish swims in the deep, a snowman stands in the snow, a rocket flies among the stars. The place is
 * painted once, on a canvas of its own under the pieces (`paintHome`); what is alive in it (petals, flakes, bubbles,
 * the water in front of a hull) is a few small shapes on another one over them (`drawLife`), for the few seconds until
 * the result. While the puzzle is played nothing of this is on the screen, and nothing in it says what a picture will be.
 */

/** What moves in the place. */
export type Life = 'petals' | 'leaves' | 'snow' | 'rain' | 'bubbles' | 'stars' | 'birds';

export interface Home {
  /** `stand`: its foot on the ground; `swim`: in the water up to `dip`; `fly`: free, in the air, the deep or among the stars. */
  how: 'stand' | 'swim' | 'fly';
  life: Life;
  /** The land it is on; or none: under the water, or out among the stars. */
  scene: SceneSpec;
  without?: 'deep' | 'space';
  /** How much of the picture's foot is under the water, in its own units. */
  dip?: number;
  /** What runs under its wheels, or the sand it stands on. */
  way?: 'road' | 'rails' | 'sand';
}

/** Where things are in the place, in its own pixels: the picture's box. */
export interface View { x: number; y: number; w: number; h: number; /** Pixels to one unit of the picture. */ k: number }

const p = (what: Prop['what'], side: -1 | 1, at: number, tall: number, more: Partial<Prop> = {}): Prop => ({ what, side, at, tall, back: true, ...more });
type More = Partial<Omit<Home, 'scene'>> & Partial<Pick<SceneSpec, 'night' | 'mountains' | 'lake'>>;
const home = (life: Life, season: SceneSpec['season'], hour: SceneSpec['hour'], props: Prop[], { night, mountains, lake, ...more }: More = {}): Home =>
  ({ how: 'stand', life, scene: { seed: 11 + props.length + props[0]!.tall * 10, season, hour, night, mountains, lake, props }, ...more });

const WOODS = [p('pine', -1, 0.5, 1.35), p('pine', 1, 0.55, 1.2), p('tree', 1, 1.4, 1), p('pine', -1, 1.25, 1)];
const COTTAGE = [p('house', 1, 0.65, 1.05), p('birch', -1, 0.5, 1.2), p('fence', -1, 1.4, 0.42)];
const FLOWERS = [p('sunflowers', -1, 0.6, 1), p('hive', 1, 0.6, 0.85), p('bush', 1, 1.5, 0.5)];
const FARM = [p('barn', -1, 0.75, 1.05), p('hay', 1, 0.6, 0.75), p('windmill', 1, 1.4, 1.2)];
const SHORE = [p('house', -1, 0.6, 0.8), p('pine', 1, 0.5, 1), p('pine', 1, 1.1, 0.8)];
const DEEP = home('bubbles', 'summer', 'day', [p('bush', 1, 1, 1)], { how: 'fly', without: 'deep' });
const LAKE: More = { how: 'swim', lake: true, dip: 0.8 };
const SNOW = [p('house', -1, 0.65, 1), p('pine', 1, 0.5, 1.35), p('pine', 1, 1.2, 1)];

/** Each picture's own place, by its key (engine/pictures.ts). */
export const HOMES: Readonly<Record<string, Home>> = {
  house: home('birds', 'spring', 'day', [p('birch', -1, 0.5, 1.25), p('tree', 1, 0.6, 1.1), p('fence', 1, 1.6, 0.42)]),
  tree: home('birds', 'summer', 'day', [p('hive', 1, 0.6, 0.9), p('house', -1, 0.65, 0.9)]),
  icecream: home('birds', 'summer', 'warm', [p('stall', 1, 0.7, 1), p('boat', -1, 0.8, 0.6)], { lake: true, way: 'sand' }),
  fish: DEEP,
  caterpillar: home('petals', 'spring', 'day', FLOWERS),
  cart: home('birds', 'summer', 'warm', FARM, { way: 'road' }),
  cat: home('petals', 'spring', 'warm', COTTAGE),
  meadow: home('petals', 'spring', 'day', [p('windmill', 1, 0.6, 1.1), p('birch', -1, 0.5, 1.1), p('hive', -1, 1.2, 0.7)]),

  train: home('birds', 'summer', 'day', [p('pine', -1, 0.5, 1.1), p('house', 1, 0.7, 0.9)], { way: 'rails', mountains: true }),
  butterfly: home('petals', 'summer', 'day', [p('sunflowers', -1, 0.6, 1.2), p('sunflowers', 1, 0.6, 1), p('hive', 1, 1.5, 0.7)], { how: 'fly' }),
  mushroom: home('leaves', 'autumn', 'warm', WOODS),
  firstar: home('snow', 'winter', 'dusk', SNOW, { night: true }),
  flower: home('petals', 'spring', 'day', [p('hive', -1, 0.6, 0.9), p('fence', 1, 0.8, 0.45), p('birch', 1, 1.6, 1)]),
  snail: home('rain', 'spring', 'day', [p('mushroom', -1, 0.5, 0.9), p('mushroom', 1, 0.6, 1.1), p('bush', 1, 1.5, 0.5)]),
  boat: home('birds', 'summer', 'day', SHORE, LAKE),
  garden: home('petals', 'spring', 'warm', [p('apple', -1, 0.6, 1.15), p('fence', 1, 0.8, 0.45), p('hive', 1, 1.6, 0.8)]),

  bird: home('birds', 'spring', 'day', [p('treehouse', -1, 0.7, 1.25), p('birch', 1, 0.5, 1.1)]),
  frog: home('rain', 'summer', 'day', [p('tree', -1, 0.6, 1), p('bush', 1, 0.8, 0.6)], { ...LAKE, dip: 0.5 }),
  home: home('birds', 'summer', 'warm', [p('well', -1, 0.6, 0.95), p('tree', 1, 0.6, 1.15)]),
  scarecrow: home('leaves', 'autumn', 'warm', FARM),
  bee: home('petals', 'summer', 'day', [p('hive', -1, 0.6, 1.1), p('sunflowers', 1, 0.65, 1.1)], { how: 'fly' }),
  tulip: home('petals', 'spring', 'day', [p('windmill', 1, 0.65, 1.3), p('windmill', -1, 0.55, 0.9)]),
  sandcastle: home('birds', 'summer', 'day', [p('boat', 1, 0.9, 0.7), p('house', -1, 0.6, 0.8)], { lake: true, way: 'sand' }),
  yard: home('petals', 'spring', 'day', [p('fence', -1, 0.8, 0.45), p('birch', 1, 0.5, 1.1)]),

  snowman: home('snow', 'winter', 'day', SNOW),
  tower: home('birds', 'summer', 'dusk', [p('pine', -1, 0.5, 1.2), p('house', 1, 0.65, 0.9)], { mountains: true }),
  fir: home('snow', 'winter', 'day', WOODS, { mountains: true }),
  bear: home('leaves', 'autumn', 'day', [p('hive', 1, 0.6, 1), p('tree', -1, 0.6, 1.2)]),
  mushrooms: home('leaves', 'autumn', 'warm', [p('tree', -1, 0.6, 1.2), p('pine', 1, 0.5, 1.3)]),
  nightsky: home('stars', 'summer', 'dusk', WOODS, { how: 'fly', night: true, without: 'space' }),
  fox: home('leaves', 'autumn', 'dusk', WOODS),
  winter: home('snow', 'winter', 'dusk', [p('house', -1, 0.65, 1), p('lantern', 1, 0.5, 1)], { night: true }),

  umbrella: home('rain', 'spring', 'day', COTTAGE),
  goldfish: DEEP,
  sun: home('birds', 'summer', 'day', FARM, { how: 'fly' }),
  moth: home('stars', 'summer', 'dusk', [p('lantern', -1, 0.5, 1.1), p('tent', 1, 0.7, 0.8)], { how: 'fly', night: true }),
  clover: home('petals', 'spring', 'day', [p('birch', -1, 0.5, 1.1), p('bush', 1, 0.7, 0.6), p('birch', 1, 1.5, 0.9)]),
  pinwheel: home('birds', 'spring', 'day', [p('kite', -1, 0.7, 1.35), p('windmill', 1, 0.6, 1)]),
  rocket: home('stars', 'summer', 'dusk', WOODS, { how: 'fly', night: true, without: 'space' }),
  lake: home('birds', 'summer', 'day', SHORE, { ...LAKE, dip: 3 }),

  longtrain: home('leaves', 'autumn', 'day', [p('pine', 1, 0.5, 1.2), p('house', -1, 0.65, 0.9)], { way: 'rails', mountains: true }),
  nest: home('petals', 'spring', 'warm', [p('treehouse', 1, 0.7, 1.3), p('birch', -1, 0.5, 1.2)]),
  truck: home('birds', 'summer', 'day', [p('tower', -1, 0.5, 1.2), p('house', 1, 0.7, 1)], { way: 'road' }),
  ladybird: home('petals', 'summer', 'day', FLOWERS),
  bighouse: home('birds', 'summer', 'warm', [p('well', 1, 0.5, 0.9), p('birch', -1, 0.45, 1.2)]),
  tup: home('petals', 'spring', 'day', [p('mushroom', -1, 0.5, 0.9), p('tree', 1, 0.6, 1.15)]),
  basket: home('petals', 'summer', 'warm', [p('apple', -1, 0.6, 1.2), p('apple', 1, 0.6, 1.05)]),
  town: home('birds', 'summer', 'warm', [p('tower', 1, 0.45, 1.2), p('balloon', -1, 0.6, 1, { up: 0.6 })]),

  duck: home('petals', 'spring', 'day', SHORE, { ...LAKE, dip: 1.1 }),
  whale: home('birds', 'summer', 'day', [p('boat', 1, 0.8, 0.7), p('pine', -1, 0.5, 0.8)], { ...LAKE, dip: 1.5 }),
  ship: home('birds', 'summer', 'warm', SHORE, LAKE),
  lighthouse: home('stars', 'summer', 'dusk', [p('pine', -1, 0.5, 0.8), p('house', 1, 0.6, 0.7)], { ...LAKE, night: true }),
  puppy: home('petals', 'summer', 'day', COTTAGE),
  robot: home('stars', 'summer', 'dusk', WOODS, { night: true, without: 'space' }),
  crown: home('petals', 'summer', 'warm', [p('tower', -1, 0.5, 1.3), p('bigtop', 1, 0.75, 1.1)]),
  castle: home('birds', 'summer', 'day', [p('pine', -1, 0.45, 1.1), p('pine', 1, 0.45, 1.2)], { mountains: true }),

  thouse: home('birds', 'spring', 'day', [p('well', -1, 0.6, 0.95), p('birch', 1, 0.5, 1.2)]),
  tboat: home('birds', 'summer', 'warm', SHORE, { ...LAKE, dip: 0.6 }),
  tfish: DEEP,
  tcat: home('leaves', 'autumn', 'day', COTTAGE),
  tpeaks: home('birds', 'autumn', 'day', [p('pine', -1, 0.5, 1), p('tent', 1, 0.7, 0.8)], { mountains: true }),
  tbutterfly: home('petals', 'summer', 'warm', [p('sunflowers', 1, 0.6, 1.1), p('hive', -1, 0.6, 0.9)], { how: 'fly' }),
  tfir: home('snow', 'winter', 'dusk', SNOW, { night: true }),
  tmeadow: home('petals', 'spring', 'day', [p('kite', 1, 0.7, 1.3), p('birch', -1, 0.5, 1.1)]),
};

const TAU = Math.PI * 2;
/** A whole number scrambled into [0, 1): what lies at a place comes from the place itself. */
function noise(n: number): number {
  let h = Math.imul(n | 0, 0x9e3779b1);
  h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
/** Where a thing that goes round and round is, in [0, 1): it began at a place of its own. */
const round = (i: number, t: number, every: number): number => (noise(i * 7 + 1) + t / every) % 1;

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
}

/** Where the water's face is over a picture that swims, in the place's pixels. */
export const waterline = (h: Home, v: View): number => v.y + v.h - (h.dip ?? 0) * v.k;

/** Under the water: lighter at the top, with slanting light, weeds, stones and shells on the sand. */
function paintDeep(ctx: CanvasRenderingContext2D, W: number, H: number, pal: SceneryPalette): void {
  const inks = pal.inks.summer;
  const far = pal.inks.winter;
  ctx.fillStyle = inks.waterLight; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = inks.water;
  for (let i = 0; i < 3; i++) {
    const y = H * (0.2 + i * 0.24);
    ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, y + Math.sin(x / (38 + i * 9) + i * 2) * 5);
    ctx.lineTo(W + 12, H); ctx.fill();
  }
  // the light that comes down in slanting bands
  ctx.globalAlpha = 0.16; ctx.fillStyle = inks.white;
  for (let i = 0; i < 4; i++) { const x = W * (0.08 + i * 0.27); const w = W * (0.05 + noise(i + 3) * 0.06); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w * 2.4 - H * 0.16, H); ctx.lineTo(x - H * 0.16, H); ctx.fill(); }
  ctx.globalAlpha = 1;
  const u = Math.max(64, Math.min(W * 0.2, H * 0.17, 190));
  const sand = (color: string, y: number, high: number, wave: number, phase: number) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, y - Math.sin(x / wave + phase) * high);
    ctx.lineTo(W + 12, H); ctx.fill();
  };
  // weeds in twos and threes at the two sides, a few low ones between
  const weed = (x: number, foot: number, tall: number, ink: string) => {
    ctx.strokeStyle = ink; ctx.lineWidth = u * 0.13; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x, foot);
    for (let s = 1; s <= 4; s++) ctx.quadraticCurveTo(x + (s % 2 ? 1 : -1) * u * 0.18, foot - tall * (s - 0.5) / 4, x, foot - (tall * s) / 4);
    ctx.stroke();
  };
  sand(inks.strawDeep, H - u * 0.72, u * 0.1, W / 4, 0.6);
  for (const [x, tall, ink] of [[0.05, 1.9, far.leafDeep], [0.13, 1.35, inks.leaf], [0.2, 0.8, far.leaf], [0.84, 0.95, inks.leaf], [0.92, 1.7, far.leafDeep], [0.98, 1.2, inks.leafLight]] as const) weed(W * x, H - u * 0.5, u * tall, ink);
  sand(inks.straw, H - u * 0.42, u * 0.08, W / 5, 2.4);
  // a coral, stones and two shells
  ctx.strokeStyle = inks.pink; ctx.lineWidth = u * 0.11;
  const cx = W * 0.74; const cy = H - u * 0.4;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - u * 0.62); ctx.moveTo(cx, cy - u * 0.2); ctx.quadraticCurveTo(cx - u * 0.26, cy - u * 0.24, cx - u * 0.24, cy - u * 0.52);
  ctx.moveTo(cx, cy - u * 0.3); ctx.quadraticCurveTo(cx + u * 0.24, cy - u * 0.32, cx + u * 0.24, cy - u * 0.58); ctx.stroke();
  ctx.fillStyle = inks.stone;
  ctx.beginPath();
  for (const [x, y, r] of [[0.3, 0.3, 0.17], [0.38, 0.22, 0.11], [0.6, 0.2, 0.13]] as const) { ctx.moveTo(W * x + u * r * 1.3, H - u * y); ctx.ellipse(W * x, H - u * y, u * r * 1.3, u * r, 0, 0, TAU); }
  ctx.fill();
  for (const [x, ink] of [[0.48, inks.orange], [0.88, inks.white]] as const) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(W * x, H - u * 0.16, u * 0.13, Math.PI, 0); ctx.closePath(); ctx.fill(); }
}

/** Among the stars: a ringed planet and, for whoever stands, the pale ground of a moon with its craters. */
function paintSpace(ctx: CanvasRenderingContext2D, W: number, H: number, day: SceneryPalette, h: Home, v: View): void {
  const pal = day.night ?? day;
  const inks = pal.inks.summer;
  ctx.fillStyle = pal.sky.dusk; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = pal.glow.dusk;
  ctx.beginPath();
  for (let i = 0; i < (W * H) / 5200; i++) { const x = noise(i * 3 + 1) * W; const y = noise(i * 3 + 2) * H; const r = 0.8 + noise(i * 3 + 3) * 1.3; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
  ctx.fill();
  const u = Math.min(W * 0.11, H * 0.1, 80);
  const px = W - u * 1.7; const py = Math.min(H * 0.86, v.y + v.h + u * 1.3);
  const at = h.how === 'stand' ? ([u * 1.7, u * 1.6] as const) : ([px, py] as const);
  ctx.save(); ctx.translate(at[0], at[1]); ctx.rotate(-0.35);
  ctx.fillStyle = inks.orange; ctx.beginPath(); ctx.arc(0, 0, u, 0, TAU); ctx.fill();
  ctx.fillStyle = inks.gold; ctx.beginPath(); ctx.ellipse(0, -u * 0.36, u * 0.92, u * 0.13, 0, 0, TAU); ctx.ellipse(0, u * 0.26, u * 0.96, u * 0.11, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = inks.pink; ctx.lineWidth = u * 0.17; ctx.beginPath(); ctx.ellipse(0, 0, u * 1.6, u * 0.36, 0, -0.35, Math.PI + 0.35); ctx.stroke();
  ctx.restore();
  if (h.how === 'stand') {
    const y = v.y + v.h - H * 0.08;
    ctx.fillStyle = inks.stone; ctx.beginPath(); ctx.ellipse(W / 2, y + W * 1.6, W * 1.7, W * 1.6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = inks.stoneDeep; ctx.beginPath();
    for (const [x, d, r] of [[0.12, 0.1, 0.05], [0.9, 0.12, 0.06], [0.3, 0.17, 0.035], [0.72, 0.19, 0.045]] as const) { ctx.moveTo(W * (x + r), y + H * d); ctx.ellipse(W * x, y + H * d, W * r, W * r * 0.36, 0, 0, TAU); }
    ctx.fill();
  } else {
    // a small moon the other way
    ctx.fillStyle = inks.white; ctx.beginPath(); ctx.arc(u * 1.3, u * 1.4, u * 0.62, 0, TAU); ctx.fill();
    ctx.fillStyle = inks.stone; ctx.beginPath(); ctx.arc(u * 1.12, u * 1.2, u * 0.14, 0, TAU); ctx.arc(u * 1.5, u * 1.55, u * 0.1, 0, TAU); ctx.fill();
  }
}

/** The way under the wheels: a road, or rails on their sleepers; or a beach's sand with a few shells. */
function paintWay(ctx: CanvasRenderingContext2D, W: number, H: number, pal: SceneryPalette, h: Home, foot: number): void {
  const inks = pal.inks.summer;
  if (h.way === 'sand') {
    ctx.fillStyle = inks.straw; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, foot - H * 0.055 - Math.sin(x / (W / 4) + 1) * H * 0.012);
    ctx.lineTo(W + 12, H); ctx.fill();
    ctx.fillStyle = inks.strawDeep; ctx.beginPath();
    for (let i = 0; i < W / 26; i++) { const x = noise(i * 5 + 2) * W; const y = foot + noise(i * 5 + 3) * (H - foot); ctx.moveTo(x + 2, y); ctx.arc(x, y, 2, 0, TAU); }
    ctx.fill();
    for (const [x, d, ink] of [[0.14, 0.45, inks.pink], [0.86, 0.35, inks.white], [0.7, 0.75, inks.orange]] as const) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(W * x, foot + (H - foot) * d, Math.max(6, W * 0.02), Math.PI, 0); ctx.closePath(); ctx.fill(); }
    return;
  }
  const r = Math.max(5, Math.min(W, H) * 0.016);
  if (h.way === 'road') {
    ctx.fillStyle = inks.stone; ctx.fillRect(0, foot - r * 1.6, W, r * 5.4);
    ctx.fillStyle = inks.white; for (let x = -r; x < W; x += r * 8) ctx.fillRect(x, foot + r * 0.7, r * 4.4, r * 0.7);
    return;
  }
  ctx.fillStyle = inks.woodDeep; for (let x = r; x < W; x += r * 4.4) { ctx.beginPath(); ctx.roundRect(x, foot - r * 0.5, r * 1.9, r * 2.6, r * 0.4); ctx.fill(); }
  ctx.fillStyle = inks.stoneDeep; ctx.fillRect(0, foot - r * 0.4, W, r * 0.75); ctx.fillRect(0, foot + r * 1.1, W, r * 0.75);
}

/**
 * Paints a picture's place over `W` × `H` CSS pixels. `v` is where the picture stands in it: nothing of the place is
 * put behind it, and its ground lies under its foot. `feast` (a chapter's last picture): paper flags across the sky.
 */
export function paintHome(ctx: CanvasRenderingContext2D, W: number, H: number, h: Home, pal: SceneryPalette, v: View, feast?: RoomSpec): void {
  if (h.without === 'deep') paintDeep(ctx, W, H, pal);
  else if (h.without === 'space') paintSpace(ctx, W, H, pal, h, v);
  else {
    const foot = v.y + v.h;
    const taken = (left: number, top: number, right: number, bottom: number): boolean => right > v.x - 4 && left < v.x + v.w + 4 && bottom > v.y && top < foot;
    paintScenery(ctx, W, H, h.scene, pal, { horizon: h.how === 'swim' ? waterline(h, v) - H * 0.09 : h.how === 'fly' ? H * 0.8 : foot - H * (h.way === 'sand' ? 0.2 : 0.12), taken });
    if (h.way) paintWay(ctx, W, H, pal, h, foot);
  }
  if (feast) paintGarland(ctx, feast, (h.scene.night && pal.night) || pal, 0, W, Math.max(20, H * 0.045), Math.max(8, Math.min(16, W * 0.026)));
}

/** One frame of what lives in the place, `t` seconds after it opened. */
export function drawLife(ctx: CanvasRenderingContext2D, W: number, H: number, h: Home, day: SceneryPalette, v: View, t: number, feast = false): void {
  const pal = (h.scene.night && day.night) || day;
  const inks = pal.inks[h.scene.season];
  const s = Math.max(0.8, Math.min(1.6, Math.min(W, H) / 380));
  ctx.lineCap = 'round';
  if (h.how === 'swim') {
    // the water in front of the hull: clear enough to see what is under it, with a crest that runs along
    const y = waterline(h, v);
    for (const [dy, speed, alpha, ink] of [[0, 20, 0.5, inks.water], [H * 0.035, -28, 0.4, inks.waterLight]] as const) {
      ctx.fillStyle = ink; ctx.globalAlpha = alpha;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W + 10; x += 10) ctx.lineTo(x, y + dy + Math.sin((x + t * speed) / (15 * s)) * 3 * s);
      ctx.lineTo(W + 10, H); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (h.life === 'snow') {
    ctx.fillStyle = inks.white; ctx.beginPath();
    for (let i = 0; i < 30; i++) { const k = round(i, t, 5 + noise(i) * 4); const x = noise(i * 5 + 2) * W + Math.sin(t * 1.3 + i) * 10 * s; const y = k * (H + 20) - 10; const r = (1.8 + noise(i * 5 + 4) * 2.6) * s; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    ctx.fill();
  } else if (h.life === 'rain') {
    ctx.strokeStyle = inks.blue; ctx.lineWidth = 2.4 * s; ctx.globalAlpha = 0.6; ctx.beginPath();
    for (let i = 0; i < 24; i++) { const k = round(i, t, 0.8 + noise(i) * 0.5); const x = noise(i * 5 + 2) * (W + 40) - k * 24 * s; const y = k * (H + 30) - 20; ctx.moveTo(x, y); ctx.lineTo(x - 3 * s, y + 13 * s); }
    ctx.stroke(); ctx.globalAlpha = 1;
  } else if (h.life === 'bubbles') {
    ctx.strokeStyle = inks.white; ctx.lineWidth = 1.8 * s;
    for (let i = 0; i < 16; i++) {
      const k = round(i, t, 3.4 + noise(i) * 3); const x = (i % 3 ? noise(i * 5 + 2) * W : v.x + v.w * 0.08 + noise(i) * 14) + Math.sin(t * 2 + i) * 5 * s; const y = H * 0.94 - k * H; const r = (2.6 + noise(i * 5 + 4) * 5.5) * s;
      ctx.globalAlpha = 0.85 * Math.min(1, (1 - k) * 4);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, r * 0.55, 3.6, 4.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (h.life === 'stars') {
    ctx.fillStyle = pal.glow.dusk; ctx.beginPath();
    for (let i = 0; i < 20; i++) { const x = noise(i * 5 + 2) * W; const y = noise(i * 5 + 3) * H * (h.how === 'swim' ? 0.4 : 0.9); star(ctx, x, y, (3 + noise(i) * 5) * s * (0.55 + 0.45 * Math.sin(t * 3 + i * 1.7))); }
    ctx.fill();
    // one that falls, now and then
    const k = (t % 2.6) / 0.7;
    if (k < 1) { const x = W * (0.1 + k * 0.7); const y = H * (0.06 + k * 0.2); ctx.strokeStyle = pal.glow.dusk; ctx.lineWidth = 3 * s; ctx.globalAlpha = Math.sin(k * Math.PI); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 44 * s, y - 15 * s); ctx.stroke(); ctx.globalAlpha = 1; }
  } else if (h.life === 'birds') {
    ctx.strokeStyle = inks.dark; ctx.lineWidth = 2.6 * s; ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const x = ((0.05 + i * 0.09 + t * 0.13) % 1.15) * W; const y = Math.min(v.y * 0.6, H * 0.2) + ((i % 2) * 16 + i * 5 + Math.sin(t * 1.4 + i) * 5) * s;
      const w = (8 + (i % 2) * 2) * s; const up = Math.sin(t * 9 + i * 2) * 5 * s;
      ctx.moveTo(x - w, y - up); ctx.quadraticCurveTo(x - w * 0.4, y - 4 * s, x, y); ctx.quadraticCurveTo(x + w * 0.4, y - 4 * s, x + w, y - up);
    }
    ctx.stroke();
  } else {
    // petals or leaves on the wind, and by day two or three butterflies
    const leaves = h.life === 'leaves';
    const tones = leaves ? [inks.leaf, inks.leafDeep, inks.leafLight] : [inks.pink, inks.white, inks.pink];
    for (let i = 0; i < 12; i++) {
      const k = round(i, t, 4.5 + noise(i) * 3);
      const x = ((noise(i * 5 + 2) + k * 0.4) % 1.1) * W; const y = k * (H + 24) - 12; const r = (leaves ? 6.5 : 4.4) * s;
      ctx.fillStyle = tones[i % 3]!;
      ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 2.2 + i) * 12 * s, y, r, r * 0.5 * (0.45 + 0.55 * Math.abs(Math.cos(t * 2.6 + i))), Math.sin(t * 1.8 + i) * 1.1, 0, TAU); ctx.fill();
    }
    if (!leaves) for (let i = 0; i < 3; i++) {
      const a = t * (0.7 + i * 0.13) + i * 2.3;
      const x = v.x + v.w / 2 + Math.cos(a) * (v.w * 0.52 + 16 * s); const y = v.y + v.h * (0.3 + i * 0.16) + Math.sin(a * 2) * 26 * s;
      const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 9 + i)); const r = 7.5 * s;
      ctx.fillStyle = [inks.orange, inks.purple, inks.blue][i]!;
      ctx.beginPath();
      for (const side of [-1, 1]) { ctx.moveTo(x, y); ctx.ellipse(x + side * r * 0.72 * flap, y - r * 0.32, r * 0.8 * flap, r * 0.72, 0, 0, TAU); ctx.moveTo(x, y); ctx.ellipse(x + side * r * 0.55 * flap, y + r * 0.62, r * 0.56 * flap, r * 0.48, 0, 0, TAU); }
      ctx.fill();
      ctx.fillStyle = inks.dark; ctx.beginPath(); ctx.ellipse(x, y, r * 0.17, r * 0.8, 0, 0, TAU); ctx.fill();
    }
  }
  if (feast) {
    // a chapter's last picture: bits of coloured paper come down over everyone
    const tones = [inks.red, inks.gold, inks.blue, inks.green, inks.purple];
    for (let i = 0; i < 34; i++) {
      const late = noise(i * 3 + 9) * 0.9; const k = (t - late) / (2.2 + noise(i * 3 + 8) * 1.4);
      if (k <= 0 || k >= 1) continue;
      const x = noise(i * 3 + 7) * W + Math.sin(t * 3 + i) * 14 * s; const y = -10 + k * (H + 20); const r = 4.6 * s; const a = t * (3 + noise(i) * 4) + i;
      ctx.fillStyle = tones[i % 5]!; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillRect(-r, -r * 0.6 * Math.abs(Math.cos(a * 1.3)), r * 2, r * 1.2 * Math.abs(Math.cos(a * 1.3)) + 0.6); ctx.restore();
    }
  }
}
