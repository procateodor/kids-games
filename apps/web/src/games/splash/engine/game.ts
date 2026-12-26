import { rand } from '../../kit/rng';
import { SKILLS, SKILL_IDS, TIER_WEIGHT } from './data';
import { HERO_R, SHIELD_ARC, defOf, shielded, spawnMud, stepHazards, stepMuds, targetable, open, stepOf } from './mud';
import type { Shape } from './config';
import { buildRoom, roomDice } from './rooms';
import { aheadOf, blocked, cellAt, entryOf, inBush, gateOf, inGate, moveBody, roundCorner, roundToGate, sight, turn } from './world';
import { WALL, type GameConfig, type GameEvent, type GameState, type KindDef, type Mud, type SkillId, type Stats } from './types';

export { HERO_R } from './mud';

/** The simulation's fixed step: 60 a second. */
export const STEP_MS = 1000 / 60;
const DT = 1 / 60;

/** Steps of the walk between two rooms, of the wait before a choice of skills shows, and of a won trail's last look. */
export const FADE_STEPS = 36;
const DUE_STEPS = 26;
const END_STEPS = 80;
export const TANK_STEPS = 600;
export const MAX_SHINE = 9;
const MAX_DROPS = 160;
export const POINTS = { room: 50, endlessRoom: 100, coin: 5, shine: 50, boss: 500 } as const;
/** How far the rainbow's rings turn from the hero. */
export const ORBIT = 1.35;

const zeroSkills = (): Record<SkillId, number> => Object.fromEntries(SKILL_IDS.map((id) => [id, 0])) as Record<SkillId, number>;

/** What the hero's gear, talents and skills come to. Called whenever a skill is gained. */
export function recalc(s: GameState): void {
  const L = s.cfg.loadout;
  const k = s.skills;
  const bubbler = L.sprayer === 'bubbler';
  const st: Stats = {
    wash: L.wash * (1 + 0.25 * k.big) * (1 + 0.2 * s.cfg.help),
    rate: L.rate * Math.pow(0.85, k.pump),
    speed: L.speed * (1 + 0.1 * k.step),
    range: L.range * (1 + 0.25 * k.reach),
    dropSpeed: 10 * (1 + 0.15 * k.reach) * (bubbler ? 0.6 : 1),
    dropR: 0.13 * (1 + 0.12 * k.big) * (bubbler ? 1.8 : 1),
    settle: L.settle,
    pickup: L.pickup * (k.magnet ? 3 : 1),
    coinK: L.coinK * (1 + 0.3 * k.lucky),
    safe: Math.round(L.safe * (k.towel ? 1.6 : 1)),
    windK: L.windK * Math.pow(1.2, k.calm),
  };
  s.stats = st;
}

/** Puts room `index` in place: its ground, its Mudlings rising from the mud, the hero at the way in. */
function enterRoom(s: GameState, index: number, ev: GameEvent[]): void {
  const built = buildRoom(s.cfg, index);
  s.room = built.room;
  const h = s.hero;
  const at = entryOf(s.room);
  h.x = h.px = at.x;
  h.y = h.py = at.y;
  h.face = aheadOf(s.room);
  h.still = 0;
  h.moving = false;
  s.input.tx = null;
  // what still lay on the ground comes along
  for (const p of s.picks) if (p.kind === 'coin') s.coins += p.value * s.stats.coinK;
  s.picks.length = 0;
  s.drops.length = 0;
  s.shots.length = 0;
  s.marks.length = 0;
  s.puddles.length = 0;
  s.muds.length = 0;
  s.clear = false;
  s.courier = false;
  s.bossId = 0;
  let xp = 0;
  for (const sp of built.spawns) {
    const m = spawnMud(s, sp.kind, sp.boss, sp.x, sp.y, built.hpK);
    m.coins *= s.cfg.coinK;
    xp += m.xp;
    if (m.boss >= 0) s.bossId = m.id;
  }
  if (built.pick) s.picks.push({ id: s.nextId++, kind: built.pick.kind, x: built.pick.x, y: built.pick.y, px: built.pick.x, py: built.pick.y, value: 1, age: 0 });
  for (const g of built.gifts) s.picks.push({ id: s.nextId++, ...g, px: g.x, py: g.y, value: 1, age: 0, pair: true });
  // (they lie there as long as the room lasts; mud goes when it is clean, as all mud does)
  for (const p of built.patches) s.puddles.push({ ...p, r: 0.85, t: Infinity, water: s.cfg.rooms?.[index]?.own === 'water' });
  // the bar fills as the room is washed: full at its last Mudling, so the choice of a skill comes with the open gate;
  // in a trail's last room it fills sooner (there is no gate after it), and a big one fills it as it loses its mud
  if (s.cfg.mode === 'endless') s.xpNeed = 2;
  else if (!s.cfg.skills) s.xpNeed = Infinity;
  else s.xpNeed = Math.max(1, s.bossId ? xp * 0.3 : s.room.final ? xp * 0.5 : xp);
  if (s.skills.bubble && h.bubble < 1) h.bubble = 1;
  if (s.cfg.loadout.mender && s.room.final && index > 0 && h.shine < h.maxShine) { h.shine++; ev.push({ type: 'heal', left: h.shine }); }
  ev.push({ type: 'room', room: index, boss: s.bossId ? s.muds.find((m) => m.id === s.bossId)!.boss : -1 });
}

export function createGame(cfg: GameConfig): GameState {
  const L = cfg.loadout;
  const s: GameState = {
    cfg, rng: cfg.seed | 0, status: 'playing', step: 0, timeMs: 0,
    room: { w: 10, h: 12, cells: [], index: 0, final: false, wide: cfg.wide }, rooms: cfg.rooms?.length ?? 0, clear: false, fade: 0, ending: 0,
    hero: { x: 5, y: 11, px: 5, py: 11, face: -Math.PI / 2, moving: false, still: 0, round: false, shut: 0, cool: 0, volleys: 0, echo: 0, shine: L.shine, maxShine: L.shine, safe: 0, bubble: L.bubble ? 1 : 0, bubbleIn: 0, tank: L.tank, walked: 0 },
    stats: { wash: 1, rate: 22, speed: 3.7, range: 6.5, dropSpeed: 10, dropR: 0.13, settle: 8, pickup: 1.2, coinK: 1, safe: 100, windK: 1 },
    skills: zeroSkills(), muds: [], drops: [], shots: [], marks: [], puddles: [], picks: [], nextId: 1,
    input: { dx: 0, dy: 0, tx: null, ty: 0, pick: -1 },
    xp: 0, xpNeed: 1, level: 0, chose: -1, choice: null, due: 0, offers: 0, ease: 0, courier: false, secondLeft: L.second,
    score: 0, washed: 0, splats: 0, coins: 0, roomsDone: 0, bossId: 0,
  };
  dress(s);
  enterRoom(s, 0, []);
  return s;
}

/**
 * The hero as its gear and talents have it at the trail's start. A trail that has just been lost begins gentler: the
 * Mudlings already take their time, a soap bubble is held, and each time it was lost gives one shine more and a fifth
 * more water.
 */
function dress(s: GameState): void {
  const L = s.cfg.loadout;
  const h = s.hero;
  const help = s.cfg.help;
  h.maxShine = h.shine = Math.min(MAX_SHINE, L.shine + help);
  h.bubble = (L.bubble ? 1 : 0) + (help ? 1 : 0);
  h.tank = L.tank;
  s.ease = help;
  s.secondLeft = L.second;
  recalc(s);
}

/**
 * The gear and talents changed while the run waits behind the start panel: it takes them as they are now. So with the
 * rooms' shape (`shape`, for a screen that was turned meanwhile): the first room is laid again. Once the trail has
 * begun, nothing changes.
 */
export function equip(s: GameState, loadout: GameConfig['loadout'], shape: Shape = s.cfg.low ? 'low' : s.cfg.wide): void {
  if (s.step > 0) return;
  const wide = !!shape;
  const low = shape === 'low';
  const turned = wide !== s.cfg.wide || low !== s.cfg.low;
  s.cfg = { ...s.cfg, loadout, wide, low };
  if (turned) { s.rng = s.cfg.seed | 0; s.nextId = 1; enterRoom(s, 0, []); }
  dress(s);
}

/* ---------------- input: plain values the screen writes before a step ---------------- */

/** Keys, a stick, the floating stick under a thumb: a way to walk, each part -1 to 1 (0, 0 stands still). */
export function steer(s: GameState, dx: number, dy: number): void {
  const d = Math.hypot(dx, dy);
  const k = d > 1 ? 1 / d : 1;
  s.input.dx = dx * k;
  s.input.dy = dy * k;
  if (d > 0) s.input.tx = null;
}
/** A held pointer: the hero walks to (x, y) and stands there. Null lets go: it stands where it is. */
export function walkTo(s: GameState, x: number | null, y = 0): void {
  s.input.tx = x;
  s.input.ty = y;
}
/** Takes card `i` of the skills on offer. */
export function choose(s: GameState, i: number): void { if (s.choice && i >= 0 && i < s.choice.length) s.input.pick = i; }

/* ---------------- skills ---------------- */

/** The cards of the next choice: three skills that can still grow, dealt by the run's seed and the choice's number. */
export function dealOffer(s: GameState): SkillId[] {
  const dice = roomDice(s.cfg.seed, s.offers, 7);
  const L = s.cfg.loadout;
  const nth = s.offers + 1;
  const n = 3 + (L.card4 > 0 && [2, 3].some((k) => L.card4 % k === 0 && nth % k === 0) ? 1 : 0);
  const pool = SKILL_IDS.filter((id) => s.skills[id] < SKILLS[id].max && (id !== 'heart' || s.hero.shine < s.hero.maxShine) && (id !== 'shine' || s.hero.maxShine < MAX_SHINE));
  const out: SkillId[] = [];
  while (out.length < n && pool.length) {
    let total = 0;
    for (const id of pool) total += TIER_WEIGHT[SKILLS[id].tier];
    let roll = rand(dice) * total;
    let at = 0;
    for (; at < pool.length - 1; at++) { roll -= TIER_WEIGHT[SKILLS[pool[at]!].tier]; if (roll < 0) break; }
    out.push(pool.splice(at, 1)[0]!);
  }
  return out;
}

function gain(s: GameState, id: SkillId, ev: GameEvent[]): void {
  const h = s.hero;
  s.skills[id]++;
  if (id === 'heart') { h.shine = Math.min(h.maxShine, h.shine + 1); }
  else if (id === 'shine') { h.maxShine = Math.min(MAX_SHINE, h.maxShine + 1); h.shine = Math.min(h.maxShine, h.shine + 1); }
  else if (id === 'bubble') h.bubble = Math.min(2, h.bubble + 1);
  recalc(s);
  ev.push({ type: 'skill', skill: id, level: s.skills[id] });
}

/* ---------------- the stream ---------------- */

/** The Mudling the hero sprays: the nearest it can see within reach, else the nearest within reach at all. */
export function targetOf(s: GameState): Mud | null {
  const h = s.hero;
  let seen: Mud | null = null;
  let best = Infinity;
  let any: Mud | null = null;
  let anyBest = Infinity;
  const reach = s.stats.range * 1.05;
  for (const m of s.muds) {
    if (!targetable(m)) continue;
    const d = Math.hypot(m.x - h.x, m.y - h.y) - m.r;
    if (d > reach) continue;
    // a Mudling in a bush is seen only from close by
    if (inBush(s.room, m.x, m.y) && d > 2.6) continue;
    if (d < anyBest) { anyBest = d; any = m; }
    if (d < best && sight(s.room, h.x, h.y, m.x, m.y)) { best = d; seen = m; }
  }
  return seen ?? any;
}

function drop(s: GameState, angle: number, side: number, wash: number, r: number): void {
  if (s.drops.length >= MAX_DROPS) return;
  const h = s.hero;
  const st = s.stats;
  const k = s.skills;
  const c = Math.cos(angle);
  const sn = Math.sin(angle);
  const x = h.x + c * 0.3 - sn * side;
  const y = h.y + sn * 0.3 + c * side;
  s.drops.push({
    x, y, px: x, py: y, vx: c * st.dropSpeed, vy: sn * st.dropSpeed, r, wash, life: Math.ceil((st.range / st.dropSpeed) * 60),
    pierce: k.pierce + (s.cfg.loadout.sprayer === 'long' ? 1 : 0), bounce: k.bounce, chain: k.chain, last: 0, cold: k.cold > 0,
  });
}

/** One spray: the streams the skills and the sprayer give, towards `angle`. `share`: how much of a full spray it is. */
function volley(s: GameState, angle: number, share: number, ev: GameEvent[]): void {
  const h = s.hero;
  const k = s.skills;
  h.volleys++;
  let wash = s.stats.wash * share;
  let r = s.stats.dropR;
  if (h.tank > 0) { wash *= 2; r *= 1.35; }
  if (k.tank && h.volleys % (6 - k.tank) === 0) { wash *= 3; r *= 1.6; }
  if (k.focus && h.still > 60) wash *= 1 + 0.25 * k.focus;
  const fan = s.cfg.loadout.sprayer === 'fan';
  const lanes = 1 + k.twin;
  for (const lean of fan ? [-0.24, 0, 0.24] : [0]) {
    for (let i = 0; i < lanes; i++) drop(s, angle + lean, (i - (lanes - 1) / 2) * 0.3, fan ? wash * 0.5 : wash, r);
  }
  if (k.diag) { drop(s, angle - 0.5, 0, wash, r); drop(s, angle + 0.5, 0, wash, r); }
  if (k.side) { drop(s, angle - Math.PI / 2, 0, wash, r); drop(s, angle + Math.PI / 2, 0, wash, r); }
  if (k.back) drop(s, angle + Math.PI, 0, wash, r);
  ev.push({ type: 'spray', x: h.x, y: h.y });
}

/** A Mudling is clean: it hops away as a puddle sprite and leaves its drops. */
function washed(s: GameState, m: Mud, ev: GameEvent[]): void {
  const i = s.muds.indexOf(m);
  if (i < 0) return;
  s.muds.splice(i, 1);
  s.washed++;
  const points = m.boss >= 0 ? POINTS.boss : Math.max(5, m.xp * 10);
  s.score += points;
  s.xp += (m.boss >= 0 ? m.xp / 3 : m.xp) * (s.cfg.mode === 'endless' ? 0 : s.cfg.loadout.xpK);
  ev.push({ type: 'wash', x: m.x, y: m.y, r: m.r, kind: m.kind, boss: m.boss, points });
  if (m.coins > 0) s.picks.push({ id: s.nextId++, kind: 'coin', x: m.x, y: m.y, px: m.x, py: m.y, value: m.coins, age: 0 });
  // now and then a washed Mudling leaves a heart for a hero that has lost some shine
  if (m.boss < 0 && s.hero.shine < s.hero.maxShine && rand(s) < 0.05 + 0.04 * s.ease) s.picks.push({ id: s.nextId++, kind: 'heart', x: m.x + 0.3, y: m.y, px: m.x, py: m.y, value: 1, age: 0 });
  const split = m.boss < 0 ? (defOf(m) as KindDef).split ?? 0 : 0;
  for (let n = 0; n < split; n++) {
    const a = spawnMud(s, 'mini', -1, m.x + (n ? 0.3 : -0.3), m.y, s.cfg.hpK, 24);
    a.xp = 0;
    if (blocked(s.room, a.x, a.y, a.r, true)) { a.x = a.px = m.x; }
  }
  if (m.boss >= 0) {
    // the little ones a big one called go home with it
    for (let j = s.muds.length - 1; j >= 0; j--) {
      const o = s.muds[j]!;
      if (o.kind !== 'mini') continue;
      s.muds.splice(j, 1);
      ev.push({ type: 'wash', x: o.x, y: o.y, r: o.r, kind: o.kind, boss: -1, points: 0 });
    }
  }
  if (s.skills.foam) {
    const reach = 1.0 + 0.4 * s.skills.foam;
    ev.push({ type: 'land', x: m.x, y: m.y, r: reach, water: true });
    for (let j = s.muds.length - 1; j >= 0; j--) {
      const o = s.muds[j];
      if (o && targetable(o) && Math.hypot(o.x - m.x, o.y - m.y) < reach + o.r) soak(s, o, s.stats.wash * 1.5, ev, false);
    }
  }
}

/** Water on a Mudling: `amount` of its mud goes. */
function soak(s: GameState, m: Mud, amount: number, ev: GameEvent[], foam = true): void {
  m.hp -= amount * (m.boss >= 0 ? s.cfg.loadout.bossK : 1);
  m.hitAt = s.step;
  if (m.boss >= 0) {
    const phase = m.hp <= m.maxHp / 3 ? 2 : m.hp <= (m.maxHp * 2) / 3 ? 1 : 0;
    if (phase > m.phase && m.hp > 0) {
      m.phase = phase;
      s.xp += (m.xp / 3) * (s.cfg.mode === 'endless' ? 0 : s.cfg.loadout.xpK);
      ev.push({ type: 'phase', boss: m.boss, phase });
    }
  }
  if (m.hp <= 0) {
    if (foam) washed(s, m, ev);
    else {
      // (washed by another's foam: no foam of its own, so one splash never runs round the whole room)
      const had = s.skills.foam;
      s.skills.foam = 0;
      washed(s, m, ev);
      s.skills.foam = had;
    }
  }
}

function stepDrops(s: GameState, ev: GameEvent[]): void {
  const bubbler = s.cfg.loadout.sprayer === 'bubbler';
  for (let i = s.drops.length - 1; i >= 0; i--) {
    const d = s.drops[i]!;
    d.px = d.x;
    d.py = d.y;
    d.x += d.vx * DT;
    d.y += d.vy * DT;
    if (--d.life <= 0) { s.drops.splice(i, 1); continue; }
    if (cellAt(s.room, d.x, d.y) === WALL) {
      if (d.bounce > 0) {
        d.bounce--;
        if (cellAt(s.room, d.px, d.y) !== WALL) d.vy = -d.vy; else if (cellAt(s.room, d.x, d.py) !== WALL) d.vx = -d.vx; else { d.vx = -d.vx; d.vy = -d.vy; }
        d.x = d.px;
        d.y = d.py;
        d.last = 0;
        d.life = Math.max(d.life, 24);
      } else { ev.push({ type: 'hit', x: d.px, y: d.py, blocked: true }); s.drops.splice(i, 1); continue; }
    }
    for (let j = 0; j < s.muds.length; j++) {
      const m = s.muds[j]!;
      if (m.id === d.last || !targetable(m) || Math.hypot(m.x - d.x, m.y - d.y) > m.r + d.r) continue;
      // a leaf held in front: water from the front splashes off it
      if (shielded(m) && Math.abs(turn(Math.atan2(-d.vy, -d.vx), m.face)) < SHIELD_ARC) {
        ev.push({ type: 'hit', x: d.x, y: d.y, blocked: true });
        s.drops.splice(i, 1);
        break;
      }
      ev.push({ type: 'hit', x: d.x, y: d.y, blocked: false });
      if (d.cold) m.slow = 90;
      const wash = d.wash;
      const mx = m.x;
      const my = m.y;
      soak(s, m, wash, ev);
      if (bubbler) for (let n = s.muds.length - 1; n >= 0; n--) { const o = s.muds[n]; if (o && o !== m && targetable(o) && Math.hypot(o.x - mx, o.y - my) < 0.95 + o.r) soak(s, o, wash * 0.5, ev); }
      d.last = m.id;
      if (d.chain > 0) {
        // the drop hops on to the nearest other Mudling
        let next: Mud | null = null;
        let best = 3.6;
        for (const o of s.muds) { const far = Math.hypot(o.x - mx, o.y - my); if (o.id !== m.id && targetable(o) && far < best) { best = far; next = o; } }
        if (next) {
          const v = Math.hypot(d.vx, d.vy);
          d.chain--;
          d.x = mx; d.y = my;
          d.vx = ((next.x - mx) / best) * v; d.vy = ((next.y - my) / best) * v;
          d.life = Math.max(d.life, 26);
          break;
        }
      }
      if (d.pierce > 0) { d.pierce--; break; }
      s.drops.splice(i, 1);
      break;
    }
  }
}

/* ---------------- a step ---------------- */

const events: GameEvent[] = [];

/** How long after a push the hero may be let go, or slide aside, and still be at the same shut gate. */
const SHUT_STEPS = 40;

function stepHero(s: GameState, ev: GameEvent[]): void {
  const h = s.hero;
  const st = s.stats;
  const inp = s.input;
  h.px = h.x;
  h.py = h.y;
  if (h.safe > 0) h.safe--;
  if (h.tank > 0) h.tank--;
  let dx = inp.dx;
  let dy = inp.dy;
  if (inp.tx !== null) {
    const tx = inp.tx - h.x;
    const ty = inp.ty - h.y;
    const far = Math.hypot(tx, ty);
    if (far > 0.18) { dx = tx / far; dy = ty / far; } else { dx = dy = 0; }
  }
  const push = Math.hypot(dx, dy);
  // on the way round to the open gate: a tile at a time, for as long as the hero is pushed that way and does not see it straight
  // ahead (not while a gift or a heart lies in the room: the push may be for that)
  const gate = gateOf(s.room);
  const [gx, gy] = [gate.x - h.x, gate.y - h.y];
  const wish = s.clear && !s.ending && !s.picks.some((p) => p.kind !== 'coin') && (inp.tx === null ? dx * gx + dy * gy > 0.7 * push * Math.hypot(gx, gy) : Math.hypot(inp.tx - gate.x, inp.ty - gate.y) < 1.5);
  if (h.round && (!wish || open(s.room, h.x, h.y, gate.x, gate.y, HERO_R))) h.round = false;
  if (h.round) {
    const to = stepOf(s.room, h, gate);
    const d = Math.hypot(to.x - h.x, to.y - h.y) || 1;
    dx = ((to.x - h.x) / d) * push;
    dy = ((to.y - h.y) / d) * push;
  }
  if (push > 0.2) {
    let v = st.speed * DT * Math.min(1, push < 0.6 ? 0.6 : push) / push;
    if (!s.cfg.loadout.mudproof) for (const p of s.puddles) if (!p.water && Math.hypot(p.x - h.x, p.y - h.y) < p.r + 0.1) { v *= 0.6; break; }
    const x0 = h.x;
    const y0 = h.y;
    const hit = moveBody(s.room, h, dx * v, dy * v, HERO_R, true);
    // (keys and a stick: a held pointer leans towards its place by itself, and must be able to rest against a block)
    if (hit && Math.hypot(h.x - x0, h.y - y0) < push * v * 0.5) {
      const toGate = s.clear && !s.ending && (inp.tx === null || Math.hypot(inp.tx - gate.x, inp.ty - gate.y) < 1.5);
      // (a hero that sees the gate is only pushed a little aside: it slips along the corner below)
      if (wish && !open(s.room, h.x, h.y, gate.x, gate.y, HERO_R)) h.round = true;
      else if (!(toGate && roundToGate(s.room, h, dx * v, dy * v, HERO_R)) && inp.tx === null) roundCorner(s.room, h, dx * v, dy * v, HERO_R);
    }
    const went = Math.hypot(h.x - x0, h.y - y0);
    h.moving = went > 0.004;
    if (h.moving) {
      h.still = 0;
      h.face = Math.atan2(dy, dx);
      h.walked += went;
      if (s.skills.puddle && h.walked > 0.7 && s.puddles.length < 48) { h.walked = 0; s.puddles.push({ x: h.x, y: h.y, r: 0.5 + 0.15 * s.skills.puddle, t: 240, water: true }); }
    }
  } else h.moving = false;
  if (!h.moving) h.still++;
  // the shut gate, pushed into, says it was felt
  if (h.shut > 0) h.shut--;
  if (!s.clear && push > 0.2 && inGate(s.room, h.x, h.y) && (s.room.wide ? dx : -dy) > 0.6 * push) {
    if (!h.shut) ev.push({ type: 'shut' });
    h.shut = SHUT_STEPS;
  }

  // the sprayer works by itself while the hero stands (with the sprinkler, more weakly, as it walks too)
  if (h.cool > 0) h.cool--;
  if (h.echo > 0 && --h.echo === 0) { const t = targetOf(s); if (t) volley(s, Math.atan2(t.y - h.y, t.x - h.x), 1, ev); }
  const standing = !h.moving && h.still >= st.settle;
  if (h.cool <= 0 && (standing || s.skills.sprinkler)) {
    const t = targetOf(s);
    if (t) {
      const a = Math.atan2(t.y - h.y, t.x - h.x);
      if (standing) h.face = a;
      volley(s, a, standing ? 1 : 0.5, ev);
      h.cool = Math.max(4, Math.round(st.rate * (standing ? 1 : 1.5)));
      if (s.skills.burst && standing) h.echo = 6;
    }
  }
}

function stepPicks(s: GameState, ev: GameEvent[]): void {
  const h = s.hero;
  for (let i = s.picks.length - 1; i >= 0; i--) {
    const p = s.picks[i]!;
    p.px = p.x;
    p.py = p.y;
    p.age++;
    const dx = h.x - p.x;
    const dy = h.y - p.y;
    const d = Math.hypot(dx, dy) || 0.001;
    // drops come to the hero from close by, and from anywhere once the room is clean
    if (p.age > 16 && !p.pair && (d < s.stats.pickup || (s.clear && p.kind === 'coin'))) { const v = Math.min(d, 11 * DT); p.x += (dx / d) * v; p.y += (dy / d) * v; }
    if (d > (p.pair ? 0.75 : 0.5)) continue;
    s.picks.splice(i, 1);
    // one of two gifts: the other goes, with a little splash
    const other = p.pair ? s.picks.findIndex((o) => o.pair) : -1;
    if (other >= 0) {
      const o = s.picks.splice(other, 1)[0]!;
      ev.push({ type: 'land', x: o.x, y: o.y, r: 0.6, water: true });
      if (other < i) i--;
    }
    let value = p.value;
    if (p.kind === 'coin') { value = p.value * s.stats.coinK; s.coins += value; s.score += POINTS.coin; }
    else if (p.kind === 'heart') { if (h.shine < h.maxShine) h.shine++; else s.score += 20; }
    else if (p.kind === 'tank') h.tank = TANK_STEPS;
    else h.bubble = Math.min(2, h.bubble + 1);
    ev.push({ type: 'pick', kind: p.kind, value, x: h.x, y: h.y });
  }
}

/** What the skills do by themselves: the rainbow's rings, the geyser, the little cloud, a bubble that grows back. */
function stepSkills(s: GameState, ev: GameEvent[]): void {
  const k = s.skills;
  const h = s.hero;
  if (k.rainbow) {
    for (let n = 0; n < k.rainbow; n++) {
      const a = s.step * 0.07 + (n / k.rainbow) * Math.PI * 2;
      const ox = h.x + Math.cos(a) * ORBIT;
      const oy = h.y + Math.sin(a) * ORBIT;
      for (let j = s.muds.length - 1; j >= 0; j--) {
        const m = s.muds[j];
        if (!m || !targetable(m) || s.step - m.orbAt < 24 || Math.hypot(m.x - ox, m.y - oy) > m.r + 0.26) continue;
        m.orbAt = s.step;
        ev.push({ type: 'hit', x: ox, y: oy, blocked: false });
        soak(s, m, s.stats.wash * 0.7, ev);
      }
      // a ring also bursts a ball of mud it meets
      for (let j = s.shots.length - 1; j >= 0; j--) {
        const b = s.shots[j]!;
        if (Math.hypot(b.x - ox, b.y - oy) < b.r + 0.24) { s.shots.splice(j, 1); ev.push({ type: 'hit', x: ox, y: oy, blocked: true }); }
      }
    }
  }
  if (k.geyser && s.step % (420 - 120 * k.geyser) === 0) {
    const t = targetOf(s);
    if (t) s.marks.push({ x: t.x, y: t.y, r: 1, t: 34, total: 34, kind: 'geyser', fx: t.x, fy: t.y, owner: 0 });
  }
  if (k.cloud && s.step % (130 - 40 * k.cloud) === 0) {
    let n = 0;
    for (const m of s.muds) if (targetable(m)) n++;
    if (n) {
      let at = Math.floor(rand(s) * n);
      for (const m of s.muds) {
        if (!targetable(m) || at-- > 0) continue;
        ev.push({ type: 'land', x: m.x, y: m.y, r: 0.45, water: true });
        soak(s, m, s.stats.wash * 1.3, ev);
        break;
      }
    }
  }
  if (k.bubble >= 2 && h.bubble < 1 && ++h.bubbleIn >= 900) { h.bubble = 1; h.bubbleIn = 0; }
}

/** One step of 1/60 s. Returns what happened (the same array each time: read it before the next step). */
export function tick(s: GameState): readonly GameEvent[] {
  events.length = 0;
  if (s.status !== 'playing') return events;
  const h = s.hero;

  // the cards are up: time stands still until one is taken
  if (s.choice) {
    const pick = s.input.pick;
    if (pick >= 0 && pick < s.choice.length) {
      gain(s, s.choice[pick]!, events);
      s.choice = null;
      h.safe = Math.max(h.safe, 50);
      h.px = h.x; h.py = h.y;
    }
    s.input.pick = -1;
    return events;
  }
  s.input.pick = -1;

  // the walk to the next room: nothing else moves
  if (s.fade > 0) {
    if (--s.fade === FADE_STEPS / 2) enterRoom(s, s.room.index + 1, events);
    return events;
  }

  s.step++;
  s.timeMs += STEP_MS;

  // a won trail's last look: the drops fly in, then it is over
  if (s.ending > 0) {
    stepHero(s, events);
    stepDrops(s, events);
    stepPicks(s, events);
    if (--s.ending === 0) {
      for (const p of s.picks) if (p.kind === 'coin') s.coins += p.value * s.stats.coinK;
      s.picks.length = 0;
      s.drops.length = 0;
      const bonus = h.shine * POINTS.shine + Math.max(0, Math.round(s.cfg.par - s.timeMs / 1000)) * 2;
      s.score += bonus;
      s.status = 'won';
      events.push({ type: 'won', bonus });
    }
    return events;
  }

  stepHero(s, events);
  stepDrops(s, events);
  stepMuds(s, events);
  if (s.status === 'playing') stepHazards(s, events, (m, amount) => soak(s, m, amount, events));
  if (s.status !== 'playing') return events;
  stepPicks(s, events);
  stepSkills(s, events);

  // a struggling hero on its last shine: a clean puddle sprite brings a soap bubble, once a room
  if (s.ease > 0 && h.shine === 1 && h.bubble === 0 && !s.courier && !s.clear) {
    s.courier = true;
    const cx = h.x + (s.room.w / 2 - h.x) * 0.3;
    const cy = h.y + (s.room.h / 2 - h.y) * 0.3;
    const ok = !blocked(s.room, cx, cy, 0.3, true);
    s.picks.push({ id: s.nextId++, kind: 'bubble', x: ok ? cx : h.x, y: ok ? cy : h.y, px: h.x, py: h.y, value: 1, age: 0 });
    events.push({ type: 'courier', x: cx, y: cy });
  }

  // the room is clean: what was flying is gone, the gate opens
  if (!s.clear && s.muds.length === 0) {
    s.clear = true;
    s.shots.length = 0;
    for (let i = s.marks.length - 1; i >= 0; i--) if (s.marks[i]!.kind !== 'geyser') s.marks.splice(i, 1);
    for (let i = s.puddles.length - 1; i >= 0; i--) if (!s.puddles[i]!.water) s.puddles.splice(i, 1);
    s.roomsDone++;
    const last = s.cfg.rooms !== null && s.room.index >= s.cfg.rooms.length - 1;
    s.score += s.cfg.mode === 'endless' ? POINTS.endlessRoom : POINTS.room;
    events.push({ type: 'clear', room: s.room.index, last });
    if (last) s.ending = END_STEPS;
    else if (s.cfg.mode === 'endless') s.xp += (s.bossId ? 2 : 1) * s.cfg.loadout.xpK;
    else if (s.cfg.skills && s.chose !== s.room.index) s.xp = Math.max(s.xp, s.xpNeed);
    if (s.bossId && s.cfg.loadout.mender && h.shine < h.maxShine) { h.shine++; events.push({ type: 'heal', left: h.shine }); }
  }

  // the bar is full: a moment later the cards come up
  if (s.due > 0) {
    if (--s.due === 0) {
      const cards = dealOffer(s);
      s.offers++;
      if (cards.length) { s.choice = cards; events.push({ type: 'offer', skills: cards }); }
    }
  } else if (s.xp >= s.xpNeed && !s.ending) {
    s.xp -= s.xpNeed;
    s.level++;
    s.chose = s.room.index;
    s.due = DUE_STEPS;
  }

  // through the open gate
  if (s.clear && !s.ending && !s.due && !s.choice && s.xp < s.xpNeed) {
    if (inGate(s.room, h.x, h.y)) s.fade = FADE_STEPS;
  }
  return events;
}

/** The share of the experience bar that is full. */
export const xpShare = (s: GameState): number => (s.due > 0 || s.choice ? 1 : Math.max(0, Math.min(1, s.xp / s.xpNeed)));
/** The big one in the room, if one is. */
export const bossOf = (s: GameState): Mud | null => (s.bossId ? s.muds.find((m) => m.id === s.bossId) ?? null : null);
