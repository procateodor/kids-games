import { describe, expect, it } from 'vitest';
import { makeBot } from './bot';
import { configForEndless, configFromLevel } from './config';
import { BOSSES, KIND_IDS, SKILL_IDS, SKILLS } from './data';
import { FADE_STEPS, choose, createGame, dealOffer, recalc, steer, targetOf, tick, walkTo, xpShare } from './game';
import { levelById } from './levels';
import { spawnMud, splat } from './mud';
import { buildRoom, endlessPlan } from './rooms';
import { BASE_LOADOUT } from './save';
import { adventureStars, endlessStars, goalProgress, outcomeOf, xpFor } from './scoring';
import { BUSH, FLOOR, POND, WALL, type GameEvent, type GameState, type KindId } from './types';
import { blocked, entryOf, gateOf, sight } from './world';

const start = (id = 'u1-1', loadout = BASE_LOADOUT): GameState => createGame(configFromLevel(levelById(id)!, loadout));
/** Runs `n` steps and gathers what happened. */
function run(s: GameState, n: number, each?: (s: GameState) => void): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < n && s.status === 'playing'; i++) { each?.(s); all.push(...tick(s)); }
  return all;
}
/** An empty room with only the hero in it. */
function bare(id = 'u1-4'): GameState {
  const s = start(id);
  s.muds.length = 0;
  s.room.cells.fill(FLOOR);
  return s;
}
const put = (s: GameState, kind: KindId, x: number, y: number, hp = 50): void => { const m = spawnMud(s, kind, -1, x, y, 1, 1); m.hp = m.maxHp = hp; };

describe('splash engine: walking and spraying', () => {
  it('starts at the way in, with the first room built and the hero whole', () => {
    const s = start();
    expect(s.status).toBe('playing');
    expect(s.hero.x).toBeCloseTo(entryOf(s.room).x);
    expect(s.hero.shine).toBe(BASE_LOADOUT.shine);
    expect(s.muds.length).toBe(1);
    expect(s.rooms).toBe(2);
    expect(goalProgress(s)).toEqual({ value: 0, max: 2 });
  });

  it('sprays by itself while it stands, and not while it walks', () => {
    const s = bare();
    put(s, 'pic', 5, 5);
    s.muds[0]!.state = 'rest';
    s.muds[0]!.t = 9999;
    const standing = run(s, 60);
    expect(standing.some((e) => e.type === 'spray')).toBe(true);
    expect(standing.some((e) => e.type === 'hit' && !e.blocked)).toBe(true);
    s.drops.length = 0;
    s.hero.cool = 0;
    let dir = 1;
    const walking = run(s, 90, (g) => { if (g.hero.x > 8) dir = -1; if (g.hero.x < 2) dir = 1; steer(g, dir, 0); });
    expect(walking.some((e) => e.type === 'spray')).toBe(false);
    expect(s.hero.moving).toBe(true);
  });

  it('walks towards a held pointer and stands when it gets there', () => {
    const s = bare();
    put(s, 'pic', 8, 1, 9999);
    s.muds[0]!.state = 'rest'; s.muds[0]!.t = 9999;
    walkTo(s, 2.5, 9.5);
    run(s, 120);
    expect(Math.hypot(s.hero.x - 2.5, s.hero.y - 9.5)).toBeLessThan(0.3);
    expect(s.hero.moving).toBe(false);
  });

  it('a pond stops feet but not water, a wall stops both, and a bush hides', () => {
    const s = bare();
    s.room.cells[8 * s.room.w + 5] = POND;
    expect(blocked(s.room, 5.5, 8.5, 0.3, true)).toBe(true);
    expect(sight(s.room, 5.5, 10.5, 5.5, 5.5)).toBe(true);
    s.room.cells[8 * s.room.w + 5] = WALL;
    expect(sight(s.room, 5.5, 10.5, 5.5, 5.5)).toBe(false);
    s.room.cells[8 * s.room.w + 5] = FLOOR;
    s.room.cells[3 * s.room.w + 5] = BUSH;
    put(s, 'pic', 5.5, 3.5);
    s.muds[0]!.state = 'rest';
    s.muds[0]!.t = 9999;
    s.hero.x = 5.5; s.hero.y = 9.5;
    expect(targetOf(s)).toBeNull();
    s.hero.y = 5.5;
    expect(targetOf(s)).not.toBeNull();
  });

  it('is the same run for the same seed', () => {
    const play = (): string => {
      const s = start('u2-3');
      const bot = makeBot();
      for (let i = 0; i < 1500 && s.status === 'playing'; i++) { bot(s); tick(s); }
      return JSON.stringify([s.hero.x, s.hero.y, s.score, s.washed, s.room.index, s.rng]);
    };
    expect(play()).toBe(play());
  });
});

describe('splash engine: rooms, gates and the trail', () => {
  it('opens the gate when the room is clean, and the next room is beyond it', () => {
    const s = start('u1-2');
    const ev = run(s, 3000, makeBot());
    expect(ev.some((e) => e.type === 'clear' && e.room === 0 && !e.last)).toBe(true);
    expect(ev.some((e) => e.type === 'room' && e.room === 1)).toBe(true);
    expect(ev.at(-1)?.type).toBe('won');
    expect(s.status).toBe('won');
    expect(s.shots.length + s.marks.length + s.drops.length).toBe(0);
    expect(adventureStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(25);
    expect(outcomeOf(s).won).toBe(true);
  });

  it('walks through only an open gate', () => {
    const s = start('u1-2');
    const g = gateOf(s.room);
    s.muds[0]!.state = 'rest'; s.muds[0]!.t = 99999;
    s.muds[1]!.state = 'rest'; s.muds[1]!.t = 99999;
    for (const m of s.muds) { m.x = 1; m.y = 10; m.hp = m.maxHp = 9999; }
    s.hero.x = g.x; s.hero.y = g.y; s.hero.safe = 9999;
    run(s, 30);
    expect(s.room.index).toBe(0);
    expect(s.fade).toBe(0);
    s.muds.length = 0;
    run(s, 4);
    expect(s.fade).toBeGreaterThan(0);
    run(s, FADE_STEPS);
    expect(s.room.index).toBe(1);
  });

  it('clears what was flying when the room is clean', () => {
    const s = bare();
    put(s, 'pic', 5, 4, 1);
    s.muds[0]!.state = 'idle';
    s.shots.push({ x: 2, y: 2, px: 2, py: 2, vx: 0, vy: 0, r: 0.2, life: 999, bounce: 0 });
    s.marks.push({ x: 8, y: 8, r: 1, t: 500, total: 500, kind: 'ball', fx: 8, fy: 8, owner: 0 });
    const ev = run(s, 120);
    expect(ev.some((e) => e.type === 'clear')).toBe(true);
    expect(s.shots.length).toBe(0);
    expect(s.marks.length).toBe(0);
  });

  it('every room of every trail has a way from the way in to the gate and to everyone in it', () => {
    for (const id of ['u1-1', 'u3-5', 'u6-8', 'u10-8']) {
      const cfg = configFromLevel(levelById(id)!);
      for (let i = 0; i < cfg.rooms!.length; i++) {
        const b = buildRoom(cfg, i);
        expect(b.room.final).toBe(i === cfg.rooms!.length - 1);
        for (const sp of b.spawns) expect(blocked(b.room, sp.x, sp.y, 0.2, true)).toBe(false);
      }
    }
  });
});

describe('splash engine: shine', () => {
  it('a splat of mud takes one shine, then the hero is safe for a while', () => {
    const s = bare();
    const ev: GameEvent[] = [];
    splat(s, ev);
    expect(s.hero.shine).toBe(BASE_LOADOUT.shine - 1);
    splat(s, ev);
    expect(s.hero.shine).toBe(BASE_LOADOUT.shine - 1);
    expect(ev.filter((e) => e.type === 'splat').length).toBe(1);
  });

  it('with no shine left the run ends kindly, and a second chance holds it once', () => {
    const s = bare();
    s.hero.shine = 1;
    const ev: GameEvent[] = [];
    splat(s, ev);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('shine');
    expect(adventureStars(s)).toBe(0);
    const t = bare('u1-4');
    t.secondLeft = true;
    t.hero.shine = 1;
    splat(t, ev);
    expect(t.status).toBe('playing');
    expect(t.hero.shine).toBe(2);
    expect(t.secondLeft).toBe(false);
  });

  it('a soap bubble takes a splat, and a struggling hero is eased and sent a bubble', () => {
    const s = bare();
    s.hero.bubble = 1;
    const ev: GameEvent[] = [];
    splat(s, ev);
    expect(s.hero.shine).toBe(BASE_LOADOUT.shine);
    expect(s.hero.bubble).toBe(0);
    s.hero.safe = 0; splat(s, ev);
    s.hero.safe = 0; splat(s, ev);
    expect(s.ease).toBe(1);
    put(s, 'pic', 5, 2, 999);
    s.hero.shine = 1;
    s.hero.safe = 9999;
    const more = run(s, 3);
    expect(more.some((e) => e.type === 'courier')).toBe(true);
    expect(s.picks.some((p) => p.kind === 'bubble')).toBe(true);
  });

  it('a heart on the ground gives a shine back, a drop is a coin', () => {
    const s = bare();
    s.hero.shine = 2;
    s.picks.push({ id: 99, kind: 'heart', x: s.hero.x, y: s.hero.y, px: 0, py: 0, value: 1, age: 20 });
    s.picks.push({ id: 98, kind: 'coin', x: s.hero.x, y: s.hero.y, px: 0, py: 0, value: 3, age: 20 });
    put(s, 'pic', 1, 1, 999);
    run(s, 2);
    expect(s.hero.shine).toBe(3);
    expect(s.coins).toBeCloseTo(3 * s.stats.coinK);
  });
});

describe('splash engine: skills', () => {
  it('the bar fills as the room is washed and three cards come up; time stands still until one is taken', () => {
    const s = start('u1-4');
    const bot = makeBot();
    let offer: GameEvent | undefined;
    for (let i = 0; i < 4000 && !offer; i++) { bot(s); offer = tick(s).find((e) => e.type === 'offer'); }
    expect(offer && offer.type === 'offer' && offer.skills.length).toBe(3);
    expect(new Set(s.choice).size).toBe(3);
    expect(xpShare(s)).toBe(1);
    const step = s.step;
    run(s, 30);
    expect(s.step).toBe(step);
    const want = s.choice![1]!;
    choose(s, 1);
    const ev = [...tick(s)];
    expect(ev).toEqual([{ type: 'skill', skill: want, level: 1 }]);
    expect(s.choice).toBeNull();
    expect(s.skills[want]).toBe(1);
  });

  it('deals the same cards for the same run, never one that is full, a heart only to a hero that lost shine', () => {
    const s = bare();
    expect(dealOffer(s)).toEqual(dealOffer(s));
    for (const id of SKILL_IDS) s.skills[id] = SKILLS[id].max;
    expect(dealOffer(s)).toEqual([]);
    for (const id of SKILL_IDS) s.skills[id] = 0;
    for (let n = 0; n < 40; n++) { s.offers = n; expect(dealOffer(s)).not.toContain('heart'); }
    const four = createGame(configFromLevel(levelById('u1-4')!, { ...BASE_LOADOUT, card4: 2 }));
    four.offers = 1;
    expect(dealOffer(four).length).toBe(4);
  });

  it('each stream skill adds its streams', () => {
    const count = (set: (s: GameState) => void): number => {
      const s = bare();
      put(s, 'pic', 5, 5, 9999);
      s.muds[0]!.state = 'rest'; s.muds[0]!.t = 9999;
      set(s);
      recalc(s);
      let drops = 0;
      for (let i = 0; i < 40 && !drops; i++) { tick(s); drops = s.drops.length; }
      return drops;
    };
    expect(count(() => undefined)).toBe(1);
    expect(count((s) => { s.skills.twin = 1; })).toBe(2);
    expect(count((s) => { s.skills.side = 1; })).toBe(3);
    expect(count((s) => { s.skills.back = 1; })).toBe(2);
    expect(count((s) => { s.skills.diag = 1; s.skills.twin = 2; })).toBe(5);
    expect(count((s) => { s.cfg = { ...s.cfg, loadout: { ...s.cfg.loadout, sprayer: 'fan' } }; })).toBe(3);
  });

  it('the numbers a card promises are the numbers the hero gets', () => {
    const s = bare();
    const base = { ...s.stats };
    s.skills.big = 1; s.skills.pump = 1; s.skills.reach = 1; s.skills.step = 1; s.skills.lucky = 1; s.skills.calm = 1; s.skills.magnet = 1;
    recalc(s);
    expect(s.stats.wash).toBeCloseTo(base.wash * 1.25);
    expect(s.stats.rate).toBeCloseTo(base.rate * 0.85);
    expect(s.stats.range).toBeCloseTo(base.range * 1.25);
    expect(s.stats.speed).toBeCloseTo(base.speed * 1.1);
    expect(s.stats.coinK).toBeCloseTo(base.coinK * 1.3);
    expect(s.stats.windK).toBeCloseTo(base.windK * 1.2);
    expect(s.stats.pickup).toBeCloseTo(base.pickup * 3);
  });

  it('a leaf held in front stops water until its holder lowers it', () => {
    const s = bare();
    put(s, 'shieldy', 5, 6, 50);
    const m = s.muds[0]!;
    m.state = 'idle'; m.t = 99999; m.face = Math.PI / 2;
    s.hero.safe = 99999;
    const front = run(s, 50);
    expect(front.some((e) => e.type === 'hit' && e.blocked)).toBe(true);
    expect(m.hp).toBe(50);
    m.state = 'rest'; m.t = 99999;
    run(s, 50);
    expect(m.hp).toBeLessThan(50);
  });
});

describe('splash engine: the Mudlings and the big ones', () => {
  it('every Mudling does its move in the open without harm to the run, and can be washed', () => {
    for (const kind of KIND_IDS) {
      const s = bare();
      put(s, kind, 5, 4, 6);
      s.hero.y = 9;
      s.hero.safe = 1e9;
      const ev = run(s, 1500);
      expect(ev.some((e) => e.type === 'wash'), kind).toBe(true);
      expect(s.status === 'playing' || s.status === 'won', kind).toBe(true);
    }
  });

  it('every big one tells each move before it comes and gives way in three parts', () => {
    for (let b = 0; b < BOSSES.length; b++) {
      const s = bare('u1-8');
      const m = spawnMud(s, 'pic', b, 5, 3.5, 1, 1);
      s.bossId = m.id;
      s.hero.safe = 1e9;
      const ev = run(s, 12_000, (g) => { if (g.choice) choose(g, 0); });
      const tells = ev.filter((e) => e.type === 'tell').length;
      const throws = ev.filter((e) => e.type === 'throw').length;
      expect(tells, `boss ${b}`).toBeGreaterThan(0);
      expect(tells).toBeGreaterThanOrEqual(throws);
      expect(ev.filter((e) => e.type === 'phase').length, `boss ${b}`).toBe(2);
      expect(ev.some((e) => e.type === 'wash' && e.boss === b), `boss ${b}`).toBe(true);
    }
  });
});

describe('splash engine: the long trail', () => {
  it('goes on room after room with a big one every tenth, and scores rooms and washes', () => {
    const cfg = configForEndless('classic', 7);
    expect(cfg.rooms).toBeNull();
    expect(endlessPlan(cfg, 9).boss).toBe(0);
    expect(endlessPlan(cfg, 19).boss).toBe(1);
    expect(endlessPlan(cfg, 4).boss).toBe(-1);
    const s = createGame(cfg);
    expect(goalProgress(s)).toBeNull();
    const bot = makeBot();
    let offers = 0;
    for (let i = 0; i < 12_000 && s.status === 'playing' && s.roomsDone < 4; i++) { bot(s); for (const e of tick(s)) if (e.type === 'offer') offers++; }
    expect(s.roomsDone).toBe(4);
    for (let i = 0; i < 40; i++) for (const e of tick(s)) if (e.type === 'offer') offers++;
    expect(offers).toBe(2);
    expect(s.score).toBeGreaterThan(400);
    expect(endlessStars(s)).toBe(0);
    s.score = 4200;
    expect(endlessStars(s)).toBe(2);
    expect(outcomeOf(s, 5000).won).toBe(false);
    expect(xpFor(s, 2)).toBe(50);
  });

  it('is a different trail for a different seed', () => {
    const a = createGame(configForEndless('calm', 1));
    const b = createGame(configForEndless('calm', 2));
    expect(JSON.stringify(a.muds.map((m) => [m.kind, m.x, m.y]))).not.toBe(JSON.stringify(b.muds.map((m) => [m.kind, m.x, m.y])));
  });
});
