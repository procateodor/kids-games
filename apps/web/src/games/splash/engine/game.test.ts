import { describe, expect, it } from 'vitest';
import { makeBot } from './bot';
import { configForEndless, configFromLevel } from './config';
import { BOSSES, KINDS, KIND_IDS, SKILL_IDS, SKILLS } from './data';
import { FADE_STEPS, choose, createGame, dealOffer, equip, recalc, steer, targetOf, tick, walkTo, xpShare } from './game';
import { LEVELS, levelById } from './levels';
import { currentMove, spawnMud, splat } from './mud';
import { buildRoom, endlessPlan, turnRoom } from './rooms';
import { BASE_LOADOUT } from './save';
import { adventureStars, endlessStars, goalProgress, outcomeOf, xpFor } from './scoring';
import { BUSH, FLOOR, POND, WALL, type GameEvent, type GameState, type KindId } from './types';
import { aheadOf, blocked, entryOf, gateOf, inGate, sight, walkable } from './world';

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
    expect(s.rooms).toBe(6);
    expect(goalProgress(s)).toEqual({ value: 0, max: 6 });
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

  it('tells once that the gate is shut when the hero is pushed into it, and again only after it has been away', () => {
    for (const wide of [false, true]) {
      const s = bare();
      if (wide) s.room = turnRoom(s.room);
      put(s, 'pic', 1, 5, 9999);
      s.muds[0]!.state = 'rest'; s.muds[0]!.t = 9999;
      const gate = gateOf(s.room);
      const [ax, ay] = wide ? [1, 0] : [0, -1];
      const told = (n: number, k: number) => run(s, n, (g) => { steer(g, ax * k, ay * k); }).filter((e) => e.type === 'shut').length;
      s.hero.x = s.hero.px = gate.x - ax * 1.6; s.hero.y = s.hero.py = gate.y - ay * 1.6;
      expect([told(6, 1), told(120, 1)], String(wide)).toEqual([0, 1]);
      // (let go for a moment, or pushed along the fence: the same touch still)
      expect([told(10, 0), told(20, 1)]).toEqual([0, 0]);
      expect([told(60, -1), told(90, 1)]).toEqual([0, 1]);
    }
  });

  it('says nothing at an open gate', () => {
    const s = bare();
    s.clear = true;
    const gate = gateOf(s.room);
    s.hero.x = s.hero.px = gate.x; s.hero.y = s.hero.py = gate.y + 1;
    expect(run(s, 40, (g) => { steer(g, 0, -1); }).some((e) => e.type === 'shut')).toBe(false);
  });

  it('walks round the corner of a block its middle is clear of, and stops at one it walks into', () => {
    const past = (beside: number, dx: number, dy: number, held = false): { far: number; off: number; moving: boolean } => {
      const s = bare();
      put(s, 'pic', 1, 1, 9999);
      s.muds[0]!.state = 'rest'; s.muds[0]!.t = 9999;
      s.room.cells[5 * s.room.w + 5] = WALL;
      const h = s.hero;
      // (the block is from 5 to 6 both ways: `beside` is how far past its edge the hero's middle is)
      h.x = h.px = dy ? 6 + beside : dx > 0 ? 3.5 : 7.5;
      h.y = h.py = dy ? (dy > 0 ? 3.5 : 7.5) : 6 + beside;
      const x0 = h.x; const y0 = h.y;
      run(s, 60, (g) => { if (held) walkTo(g, x0 + dx * 4, y0 + dy * 4); else steer(g, dx, dy); expect(blocked(g.room, h.x, h.y, 0.33, true)).toBe(false); });
      return { far: dy ? Math.abs(h.y - y0) : Math.abs(h.x - x0), off: dy ? h.x - x0 : h.y - y0, moving: h.moving };
    };
    for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0], [0.2, -1]] as const) {
      const round = past(0.03, dx, dy);
      expect(round.far, `${dx} ${dy}`).toBeGreaterThan(2.5);
      expect(past(-0.06, dx, dy).far, `${dx} ${dy}`).toBeLessThan(dx && dy ? 4 : 1.7);
    }
    expect(past(0.03, 0, -1).off).toBeCloseTo(0.31, 1);
    // a held pointer may rest against a block: the hero stands there and sprays
    expect(past(0.03, 0, -1, true).moving).toBe(false);
  });

  it('in a washed room, a push at the gate goes round what stands in between; with Mudlings about a block is a block (D-233)', () => {
    /** Straight below the gate, behind a wall three wide: how the hero gets on with the stick held up. */
    const go = (clear: boolean, dx = 0, dy = -1, held = false): { up: number; safe: boolean } => {
      const s = bare();
      if (!clear) { put(s, 'pic', 1, 1, 9999); s.muds[0]!.state = 'rest'; s.muds[0]!.t = 9999; }
      s.clear = clear;
      const mid = Math.floor(s.room.w / 2);
      for (const c of [mid - 1, mid, mid + 1]) s.room.cells[6 * s.room.w + c] = WALL;
      const h = s.hero;
      h.x = h.px = mid + 0.4; h.y = h.py = 8;
      let safe = true;
      for (let i = 0; i < 150; i++) { if (held) walkTo(s, s.room.w / 2, 0.5); else steer(s, dx, dy); tick(s); safe &&= !blocked(s.room, h.x, h.y, 0.33, true); }
      return { up: 8 - h.y, safe };
    };
    expect(go(true)).toMatchObject({ safe: true });
    expect(go(true).up).toBeGreaterThan(4);
    expect(go(true, 0, -1, true).up).toBeGreaterThan(4);
    expect(go(false).up).toBeLessThan(1);
    // not the gate's way: the wall stands
    expect(go(true, 0, 1).up).toBeLessThan(0);
  });

  // (a push is looked at again every quarter of a second, as a hand does; keys know eight ways, and a stick is never quite true)
  it.each([['straight at it', 0, 1, false], ['with the arrow keys', 0, 15, true], ['20 degrees to one side', Math.PI / 9, 15, false], ['20 degrees to the other', -Math.PI / 9, 15, false]] as const)('in a washed room a push towards the open gate gets there from every spot, behind a corner or a pond too: %s (D-243)', (_name, aside, every, keys) => {
    const cfg = configFromLevel(LEVELS[0]!);
    const stood: string[] = [];
    for (let i = 0; i < 3; i++) {
      const { room } = buildRoom(cfg, i);
      const gate = gateOf(room);
      for (let r = 0; r < room.h; r++) for (let c = 0; c < room.w; c++) {
        if (!walkable(room, c + 0.5, r + 0.5)) continue;
        const s = createGame(cfg);
        Object.assign(s, { room, clear: true });
        s.muds.length = 0;
        const h = s.hero;
        Object.assign(h, { x: c + 0.5, y: r + 0.5 });
        let way = 0;
        for (let k = 0; k < 700 && !inGate(room, h.x, h.y); k++) {
          if (k % every === 0) {
            way = Math.atan2(gate.y - h.y, gate.x - h.x) + aside;
            if (keys) way = Math.round(way / (Math.PI / 4)) * (Math.PI / 4);
          }
          steer(s, Math.cos(way), Math.sin(way));
          tick(s);
        }
        if (!inGate(room, h.x, h.y)) stood.push(`room ${i} ${c},${r}`);
      }
    }
    expect(stood).toEqual([]);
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

  it('a second chance taken from a ball in a shower of them goes on', () => {
    const s = bare();
    put(s, 'pic', 1, 1);
    s.secondLeft = true;
    s.hero.shine = 1;
    for (let i = 0; i < 6; i++) s.shots.push({ x: s.hero.x + (i > 2 ? 0 : 3), y: s.hero.y, px: 0, py: 0, vx: 0, vy: 0, r: 0.2, life: 200, bounce: 0 });
    const all = run(s, 5);
    expect(all.filter((e) => e.type === 'second')).toHaveLength(1);
    expect(s.status).toBe('playing');
    expect(s.hero.shine).toBe(2);
    expect(s.shots).toHaveLength(0);
  });

  it('nobody is held fast by what stands beside it: a wide one gets round, and one that came down on an edge gets off it', () => {
    const s = bare();
    s.room.cells[5 * s.room.w + 4] = WALL;
    put(s, 'biggie', 5.5, 5.5);
    put(s, 'leapy', 3.7, 5.5);
    const [big, leapy] = s.muds as [GameState['muds'][0], GameState['muds'][0]];
    // (both already touch the wall between them)
    expect(blocked(s.room, big.x, big.y, big.r, true) && blocked(s.room, leapy.x, leapy.y, leapy.r, true)).toBe(true);
    for (const m of [big, leapy]) { m.state = 'idle'; m.t = 9999; }
    s.hero.safe = 9999;
    let far = 0;
    run(s, 240, (g) => { g.stats.wash = 0; far = Math.max(far, Math.hypot(leapy.x - 3.7, leapy.y - 5.5)); });
    expect(Math.hypot(big.x - 5.5, big.y - 5.5)).toBeGreaterThan(1);
    expect(far).toBeGreaterThan(0.5);
  });

  it('one that jumps comes down where its ring is, never in what stands behind it', () => {
    const s = bare();
    put(s, 'leapy', 5, 9);
    s.hero.x = 5;
    s.hero.y = 0.5;
    s.hero.safe = 9999;
    let ring = { x: 0, y: 0 };
    run(s, 400, (g) => {
      g.stats.wash = 0;
      const k = g.marks.find((o) => o.kind === 'jump');
      if (k) ring = { x: k.x, y: k.y };
      const m = g.muds[0]!;
      if (m.state === 'idle' && !ring.y) m.t = 1;
      if (m.state === 'rest') { expect(m.x).toBeCloseTo(ring.x); expect(m.y).toBeCloseTo(ring.y); }
    });
    expect(ring.y).toBeGreaterThan(0);
  });

  it('one that calls little ones is out of breath in the end, so no room goes on for ever', () => {
    const s = bare();
    s.hero.safe = 1e9;
    put(s, 'hen', 5, 3, 1e6);
    let called = 0;
    const seen = new Set<number>();
    run(s, 60 * 240, (g) => {
      g.stats.wash = 0;
      for (const m of g.muds) if (m.kind === 'mini' && !seen.has(m.id)) { seen.add(m.id); called++; }
      for (let i = g.muds.length - 1; i >= 0; i--) if (g.muds[i]!.kind === 'mini') g.muds.splice(i, 1);
    });
    expect(called).toBe(14);
  });

  it('a room gives its choice of a skill once, even when little ones are left after its bar came full', () => {
    const s = start('u2-5');
    s.muds.length = 0;
    s.room.cells.fill(FLOOR);
    s.xpNeed = 4;
    put(s, 'twosie', 5, 5, 0.5);
    const all = run(s, 1500, (g) => { g.hero.safe = 99; if (g.choice) choose(g, 0); });
    expect(s.clear).toBe(true);
    expect(all.filter((e) => e.type === 'wash')).toHaveLength(3);
    expect(all.filter((e) => e.type === 'offer')).toHaveLength(1);
  });

  it('in the long trail the quick learner has a choice sooner', () => {
    const at = (xpK: number): number => {
      const s = createGame(configForEndless('classic', 5, { ...BASE_LOADOUT, xpK }));
      run(s, 1);
      s.muds.length = 0;
      run(s, 1);
      return s.xp;
    };
    expect(at(1)).toBe(1);
    expect(at(1.12)).toBeCloseTo(1.12);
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

  it('a washed Mudling leaves its drops where it stood, and one that has none leaves nothing', () => {
    for (const worth of [KINDS.clump.coins, 0]) {
      const s = bare();
      s.hero.shine = s.hero.maxShine;
      s.hero.safe = 1e9;
      const m = spawnMud(s, 'clump', -1, s.hero.x + 1.5, s.hero.y, 1, 1);
      m.hp = 0.01;
      m.coins = worth;
      // (another one far away: the room is not clean yet, so nothing is drawn to the hero)
      put(s, 'pic', s.hero.x > 5 ? 1 : 9, 1.5, 1e6);
      while (s.washed === 0 && s.step < 600) tick(s);
      expect(s.washed).toBe(1);
      expect(s.picks.map((k) => [k.kind, k.value])).toEqual(worth ? [['coin', worth]] : []);
    }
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
    const both = createGame(configFromLevel(levelById('u1-4')!, { ...BASE_LOADOUT, card4: 6 }));
    expect([0, 1, 2, 3, 4, 5].map((n) => { both.offers = n; return dealOffer(both).length; })).toEqual([3, 4, 4, 4, 3, 4]);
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

  it('one rests as long as its move says: less at a quicker pace, longer for a struggling hero, and a big one less the less mud it has left', () => {
    /** The mean pause between two moves, as a share of what the move itself says, and the mean wind-up. */
    const measure = (o: { pace?: number; ease?: number; boss?: number; phase?: number }): { pause: number; wind: number } => {
      const s = bare();
      s.cfg = { ...s.cfg, paceK: o.pace ?? 1 };
      s.ease = o.ease ?? 0;
      s.hero.safe = 1e9;
      const m = spawnMud(s, 'clump', o.boss ?? -1, 5, 3, 1, 1);
      if (o.boss !== undefined) { m.phase = o.phase ?? 0; s.bossId = m.id; }
      let pause = 0; let wind = 0; let n = 0; let w = 0;
      let was = m.state;
      for (let i = 0; i < 9000; i++) {
        // (it is let be: no water, and its mud never lands)
        m.hp = m.maxHp * (1 - (o.phase ?? 0) / 3) - 0.01; s.hero.cool = 1e9; s.shots.length = 0;
        const mv = currentMove(m)!;
        tick(s);
        if (was === 'rest' && m.state === 'idle') { const k = KINDS[m.kind].moves; const ended = o.boss === undefined ? k[0]! : mv; pause += m.t / (ended.cool ?? 100); n++; }
        if (was === 'idle' && m.state === 'wind') { wind += m.total / currentMove(m)!.wind; w++; }
        was = m.state;
      }
      expect(n).toBeGreaterThan(12);
      return { pause: pause / n, wind: wind / w };
    };
    const plain = measure({});
    expect(plain.pause).toBeGreaterThan(0.9); expect(plain.pause).toBeLessThan(1.1);
    expect(measure({ pace: 1.25 }).pause).toBeLessThan(0.9);
    const eased = measure({ ease: 2 });
    expect(eased.pause).toBeGreaterThan(1.35);
    expect(eased.wind).toBeGreaterThan(plain.wind * 1.4);
    expect(measure({ boss: 0, phase: 2 }).pause).toBeLessThan(measure({ boss: 0 }).pause * 0.75);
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

describe('splash engine: rooms on their side, for a wide screen', () => {
  const wide = (id: string, seed?: number): GameState => createGame(configFromLevel(levelById(id)!, BASE_LOADOUT, seed, true));

  it('holds the same room turned a quarter: the way in on the left, the gate on the right, everyone in the same place', () => {
    // every trail's every room, from the one table
    for (const def of LEVELS) {
      const up = configFromLevel(def);
      const side = configFromLevel(def, BASE_LOADOUT, undefined, true);
      expect(side.wide).toBe(true);
      for (let i = 0; i < up.rooms!.length; i++) {
        const a = buildRoom(up, i);
        const b = buildRoom(side, i);
        expect([b.room.w, b.room.h, b.room.wide, b.room.final]).toEqual([a.room.h, a.room.w, true, a.room.final]);
        // a tile at column c, row r of the upright room is at column h - 1 - r, row c of the turned one
        for (let r = 0; r < a.room.h; r++) for (let c = 0; c < a.room.w; c++) expect(b.room.cells[c * b.room.w + (a.room.h - 1 - r)]).toBe(a.room.cells[r * a.room.w + c]);
        expect(b.spawns.map((sp) => [sp.kind, sp.boss, sp.x, sp.y])).toEqual(a.spawns.map((sp) => [sp.kind, sp.boss, a.room.h - sp.y, sp.x]));
        expect(b.pick && [b.pick.kind, b.pick.x, b.pick.y]).toEqual(a.pick && [a.pick.kind, a.room.h - a.pick.y, a.pick.x]);
        expect(b.hpK).toBe(a.hpK);
        // the gate and the way in are where the top's and the bottom's middles went, on open ground
        const g = gateOf(b.room);
        const e = entryOf(b.room);
        expect(g.x).toBeCloseTo(a.room.h - gateOf(a.room).y);
        expect(g.y).toBeCloseTo(gateOf(a.room).x);
        expect(e.x).toBeCloseTo(a.room.h - entryOf(a.room).y);
        expect(e.y).toBeCloseTo(entryOf(a.room).x);
        expect(walkable(b.room, g.x, g.y) && walkable(b.room, e.x, e.y)).toBe(true);
        for (const sp of b.spawns) expect(blocked(b.room, sp.x, sp.y, 0.2, true)).toBe(false);
      }
    }
    // (turning twice the other way is not needed: a room is always made upright and turned once)
    const once = turnRoom(buildRoom(configFromLevel(levelById('u4-3')!), 1).room);
    expect(once.cells.length).toBe(once.w * once.h);
  });

  it('starts at the left looking right; the Mudlings rise looking back at the way in', () => {
    const s = wide('u1-2');
    expect(s.room.wide).toBe(true);
    expect([s.room.w, s.room.h]).toEqual([12, 10]);
    expect(s.hero.x).toBeCloseTo(0.8);
    expect(s.hero.y).toBeCloseTo(5);
    expect(s.hero.face).toBe(aheadOf(s.room));
    expect(aheadOf(s.room)).toBe(0);
    for (const m of s.muds) expect(m.face).toBeCloseTo(Math.PI);
    // upright, the same Mudlings look down
    for (const m of start('u1-2').muds) expect(m.face).toBeCloseTo(Math.PI / 2);
  });

  it('the gate is in the right side: walking right through it, once it is open, leads to the next room', () => {
    const s = wide('u1-2');
    const g = gateOf(s.room);
    expect(inGate(s.room, g.x, g.y)).toBe(true);
    expect(inGate(s.room, s.room.w / 2, 0.4)).toBe(false);
    for (const m of s.muds) { m.state = 'rest'; m.t = 99999; m.x = 1; m.y = 1; m.hp = m.maxHp = 9999; }
    s.hero.x = g.x; s.hero.y = g.y; s.hero.safe = 9999;
    run(s, 30);
    expect(s.fade).toBe(0);
    s.muds.length = 0;
    // from the middle of the room, to the right
    s.hero.x = 6; s.hero.y = 5;
    for (let i = 0; i < 400 && s.room.index === 0; i++) { steer(s, 1, 0); tick(s); }
    expect(s.room.index).toBe(1);
    expect(s.room.wide).toBe(true);
    // (it comes in at the next room's left)
    expect(s.hero.x).toBeLessThan(2);
    // at the top's middle, where an upright room has its gate, there is none
    const t = wide('u1-2');
    t.muds.length = 0;
    t.hero.x = 6; t.hero.y = 5;
    run(t, 400, (st) => steer(st, 0, -1));
    expect(t.room.index).toBe(0);
    expect(t.hero.y).toBeLessThan(0.5);
  });

  it('the same seed and shape replay the same; the simulated player finishes trails of every kind in it', () => {
    for (const id of ['u1-1', 'u1-8', 'u2-4', 'u3-8']) {
      const a = wide(id);
      const b = wide(id);
      const botA = makeBot();
      const botB = makeBot();
      for (let i = 0; i < 60 * 400 && a.status === 'playing'; i++) { botA(a); tick(a); botB(b); tick(b); }
      expect(a.status, id).toBe('won');
      expect([b.status, b.score, b.step, b.washed, b.coins, b.hero.x, b.hero.y]).toEqual([a.status, a.score, a.step, a.washed, a.coins, a.hero.x, a.hero.y]);
      expect(a.shots.length + a.marks.length + a.drops.length).toBe(0);
    }
  }, 120_000);

  it('the shape is taken as the trail is made, may still change behind the start panel, and never after its first step', () => {
    const s = start('u2-3');
    const before = s.muds.map((m) => [m.kind, m.x, m.y]);
    equip(s, BASE_LOADOUT, true);
    expect(s.cfg.wide).toBe(true);
    expect([s.room.w, s.room.h, s.room.wide]).toEqual([12, 10, true]);
    expect(s.hero.x).toBeCloseTo(entryOf(s.room).x);
    // the same Mudlings, each where the turned room has its place
    expect(s.muds.map((m) => [m.kind, m.x, m.y])).toEqual(before.map(([k, x, y]) => [k, 12 - (y as number), x]));
    expect(s.muds.map((m) => m.id)).toEqual(wide('u2-3').muds.map((m) => m.id));
    // and back, as a phone turned twice
    equip(s, BASE_LOADOUT, false);
    expect(s.muds.map((m) => [m.kind, m.x, m.y])).toEqual(before);
    // with no shape named it keeps the one it has
    equip(s, { ...BASE_LOADOUT, shine: 6 });
    expect([s.cfg.wide, s.hero.shine]).toEqual([false, 6]);
    tick(s);
    equip(s, BASE_LOADOUT, true);
    expect(s.cfg.wide).toBe(false);
    expect(s.room.wide).toBe(false);
  });

  it('the long trail goes on in it, a big one every tenth', () => {
    const s = createGame(configForEndless('classic', 7, BASE_LOADOUT, true));
    expect(s.room.wide).toBe(true);
    const bot = makeBot();
    for (let i = 0; i < 60 * 240 && s.status === 'playing' && s.roomsDone < 10; i++) { bot(s); tick(s); }
    expect(s.roomsDone).toBe(10);
    expect(s.room.wide).toBe(true);
  }, 120_000);
});

describe('splash engine: long, low rooms, for a phone held sideways', () => {
  it('every one is 16 by 8 (18 by 8 at the end), the same from the middle line up and down, with a way to the gate and to everyone', () => {
    for (const def of LEVELS) {
      const cfg = configFromLevel(def, BASE_LOADOUT, undefined, 'low');
      expect([cfg.wide, cfg.low]).toEqual([true, true]);
      for (let i = 0; i < cfg.rooms!.length; i++) {
        const { room, spawns, pick, hpK } = buildRoom(cfg, i);
        const last = i === cfg.rooms!.length - 1 && (cfg.rooms![i]!.boss >= 0 || cfg.rooms!.length > 3);
        expect([room.w, room.h, room.wide], `${def.id} ${i}`).toEqual([last ? 18 : 16, 8, true]);
        for (let r = 0; r < 4; r++) for (let c = 0; c < room.w; c++) expect(room.cells[r * room.w + c]).toBe(room.cells[(7 - r) * room.w + c]);
        const g = gateOf(room);
        const e = entryOf(room);
        // the tiles feet reach from the way in
        const seen = new Set<number>();
        const queue = [[Math.floor(e.x), Math.floor(e.y)]];
        while (queue.length) {
          const [c, r] = queue.pop() as [number, number];
          if (c < 0 || r < 0 || c >= room.w || r >= room.h || seen.has(r * room.w + c) || !walkable(room, c + 0.5, r + 0.5)) continue;
          seen.add(r * room.w + c);
          queue.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
        }
        const there = (x: number, y: number) => seen.has(Math.floor(y) * room.w + Math.floor(x));
        expect(there(g.x, g.y)).toBe(true);
        // as many as wait in the upright room, none of them near the way in
        const up = buildRoom(configFromLevel(def), i);
        expect(spawns.map((sp) => sp.kind).sort()).toEqual(up.spawns.map((sp) => sp.kind).sort());
        for (const sp of spawns) { expect(there(sp.x, sp.y), `${def.id} ${i} ${sp.kind}`).toBe(true); expect(Math.hypot(sp.x - e.x, sp.y - e.y)).toBeGreaterThan(3); }
        if (pick) expect(there(pick.x, pick.y)).toBe(true);
        expect(hpK).toBe(up.hpK);
      }
    }
  });

  it('may be taken or left behind the start panel, never after the first step', () => {
    const s = start('u2-3');
    equip(s, BASE_LOADOUT, 'low');
    expect([s.room.w, s.room.h, s.cfg.low]).toEqual([16, 8, true]);
    equip(s, { ...BASE_LOADOUT, shine: 6 });
    expect([s.room.w, s.hero.shine]).toEqual([16, 6]);
    equip(s, BASE_LOADOUT, true);
    expect([s.room.w, s.room.h, s.cfg.low]).toEqual([12, 10, false]);
    equip(s, BASE_LOADOUT, 'low');
    tick(s);
    equip(s, BASE_LOADOUT, true);
    expect(s.room.w).toBe(16);
  });
});

describe('splash engine: a trail lost begins gentler the next time', () => {
  it('a bubble, more shine, more water and slower Mudlings, two steps at most; nothing of it at the first try', () => {
    const def = levelById('u2-4')!;
    const at = (help: number) => createGame(configFromLevel(def, BASE_LOADOUT, undefined, false, help));
    const [a, b, c, d] = [at(0), at(1), at(2), at(9)];
    expect([a.ease, a.hero.bubble, a.hero.shine]).toEqual([0, 0, BASE_LOADOUT.shine]);
    expect([b.ease, b.hero.bubble, b.hero.shine, b.hero.maxShine]).toEqual([1, 1, BASE_LOADOUT.shine + 1, BASE_LOADOUT.shine + 1]);
    expect([c.ease, c.hero.bubble, c.hero.shine]).toEqual([2, 1, BASE_LOADOUT.shine + 2]);
    expect(b.stats.wash).toBeGreaterThan(a.stats.wash);
    expect(c.stats.wash).toBeGreaterThan(b.stats.wash);
    expect([d.ease, d.hero.shine]).toEqual([c.ease, c.hero.shine]);
    // it stays through the start panel's changes
    equip(b, { ...BASE_LOADOUT, shine: 5 });
    expect([b.hero.shine, b.hero.bubble, b.ease]).toEqual([6, 1, 1]);
  });

  it('the touch is as wide as the hero looks: a ball that crosses the body splats, one a little past it does not', () => {
    const pass = (off: number): number => {
      const s = start('u1-1');
      s.muds[0]!.state = 'rest'; s.muds[0]!.t = 99999; s.muds[0]!.x = 1; s.muds[0]!.y = 1; s.muds[0]!.hp = 9999;
      s.shots.push({ x: s.hero.x - 3, y: s.hero.y + off, px: 0, py: 0, vx: 4, vy: 0, r: 0.2, life: 200, bounce: 0 });
      run(s, 100);
      return s.splats;
    };
    expect(pass(0)).toBe(1);
    expect(pass(-0.5)).toBe(1);
    expect(pass(-0.6)).toBe(0);
  });
});

describe('splash engine: what makes a practice trail its own', () => {
  it('of two gifts one is taken and the other goes; a magnet draws neither', () => {
    const s = start('u2-7');
    const two = buildRoom(s.cfg, 2).gifts;
    expect(two.map((g) => g.kind)).toEqual(['tank', 'bubble']);
    s.muds.length = 0;
    put(s, 'pic', 5, 1, 9999);
    s.muds[0]!.state = 'rest'; s.muds[0]!.t = 9999;
    for (const g of two) s.picks.push({ id: s.nextId++, ...g, px: g.x, py: g.y, value: 1, age: 0, pair: true });
    s.stats.pickup = 9;
    run(s, 60);
    expect(s.picks.map((p) => [p.x, p.y])).toEqual(two.map((g) => [g.x, g.y]));
    s.hero.x = two[1]!.x;
    s.hero.y = two[1]!.y;
    const got = run(s, 1);
    expect(got.filter((e) => e.type === 'pick').map((e) => e.type === 'pick' && e.kind)).toEqual(['bubble']);
    expect(s.picks).toEqual([]);
    expect([s.hero.bubble, s.hero.tank]).toEqual([1, 0]);
  });

  it('the quiet room of a trail has them, and the one left does not follow into the next', () => {
    const s = start('u2-7');
    /** Everyone goes home and the hero stands in the gate until the next room begins. */
    const on = () => { const at = s.room.index; s.muds.length = 0; for (let i = 0; s.room.index === at && i < 400; i++) { if (s.choice) choose(s, 0); const g = gateOf(s.room); if (s.clear) { s.hero.x = g.x; s.hero.y = g.y; } tick(s); } };
    on();
    expect(s.picks.some((p) => p.pair)).toBe(false);
    on();
    expect(s.room.index).toBe(2);
    expect(s.picks.filter((p) => p.pair).map((p) => p.kind)).toEqual(['tank', 'bubble']);
    on();
    expect(s.room.index).toBe(3);
    expect(s.picks).toEqual([]);
  });

  it('clean puddles stay as long as the room and slow a Mudling, not the hero; mud slows the hero and goes when the room is clean', () => {
    const lake = start('u4-3');
    expect(lake.puddles.length).toBeGreaterThan(2);
    expect(lake.puddles.every((p) => p.water)).toBe(true);
    const n = lake.puddles.length;
    run(lake, 400);
    expect(lake.puddles.length).toBe(n);
    // the same walk of a Mudling and of the hero, over dry ground, clean water and mud
    const far = (water: boolean | null, hero: boolean): number => {
      const s = bare();
      if (!hero) { put(s, 'pic', 5, 2); s.muds[0]!.state = 'idle'; } else { put(s, 'pic', 1, 1, 9999); s.muds[0]!.state = 'rest'; s.muds[0]!.t = 9999; }
      if (water !== null) for (let y = 0; y < 12; y++) s.puddles.push({ x: 5, y, r: 0.85, t: Infinity, water });
      const y0 = hero ? s.hero.y : 2;
      run(s, 40, hero ? (g) => steer(g, 0, -1) : undefined);
      return Math.abs((hero ? s.hero.y : s.muds[0]!.y) - y0);
    };
    expect(far(true, false)).toBeLessThan(far(null, false) * 0.7);
    expect(far(true, true)).toBeCloseTo(far(null, true));
    expect(far(false, true)).toBeLessThan(far(null, true) * 0.7);
    const mire = start('u10-3');
    expect(mire.puddles.length).toBeGreaterThan(2);
    expect(mire.puddles.every((p) => !p.water)).toBe(true);
    mire.muds.length = 0;
    run(mire, 2);
    expect(mire.puddles).toEqual([]);
  });

  it('a trail of rows sets its Mudlings in line', () => {
    for (const shape of [false, true, 'low'] as const) {
      const last = buildRoom(configFromLevel(levelById('u2-3')!, BASE_LOADOUT, undefined, shape), 4);
      expect(last.spawns.length).toBeGreaterThanOrEqual(4);
      expect(new Set(last.spawns.slice(0, 4).map((sp) => (shape ? sp.x : sp.y))).size, String(shape)).toBe(1);
    }
  });
});
