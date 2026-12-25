import { describe, expect, it } from 'vitest';
import { CARE_LEVEL_COUNT } from '../count';
import { botMove } from './bot';
import { configFromLevel, parScore, perfectScore } from './config';
import { MAX_SPOTS, createGame, feed, hintTool, lowest, needOf, pickTool, pointAt, press, spotOpen, tick, toolFits, trayTools } from './game';
import { LEVELS, UNITS, levelById, planSpots } from './levels';
import { adventureStars, outcomeOf } from './scoring';
import { CAST, type FriendPlan, type GameConfig, type GameState, type LevelDef } from './types';

/** The bot at the tub, for at most ten minutes. */
function play(cfg: GameConfig, maxMs = 600_000): GameState {
  const s = createGame(cfg);
  while (s.status === 'playing' && s.timeMs < maxMs) { botMove(s); tick(s); }
  return s;
}

/**
 * A three-year-old's hands, for the tests: slow, never quite on the spot, rubbing wide of it, taking a wrong tool now
 * and then and pressing it on the friend (until the tray's hint pulses), and now and then giving a treat nobody asked
 * for. It ignores the bubbles. It plays through the same functions a finger writes.
 */
function smallHands(seed: number): (s: GameState) => void {
  let r = seed >>> 0;
  const rnd = () => { r = (r + 0x6d2b79f5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const PACE = 0.03;
  let wait = 0;
  let muddled = false;
  let target = -1;
  let ox = 0;
  let oy = 0;
  let since = 0;
  return (s) => {
    if (s.status !== 'playing') return;
    if (wait > 0) { wait--; return; }
    const fr = s.friend;
    if (s.phase === 'feed') {
      press(s, false);
      if (s.quiet < 50) return;
      const right = fr.choices.indexOf(fr.wants[fr.fed]!);
      feed(s, rnd() < 0.3 ? Math.floor(rnd() * fr.choices.length) : right);
      wait = 45;
      return;
    }
    if (s.phase !== 'wash') { press(s, false); target = -1; return; }
    if (!toolFits(s)) {
      // a new tool is needed: sometimes the wrong one is taken and tried on the friend, until the tray shows which
      press(s, false);
      target = -1;
      const tray = trayTools(s);
      const hint = hintTool(s);
      if (hint) { pickTool(s, hint); muddled = false; wait = 25; return; }
      if (!muddled) {
        muddled = true;
        if (tray.length > 1 && rnd() < 0.35) pickTool(s, tray[Math.floor(rnd() * tray.length)]!);
        else pickTool(s, lowest(s) ?? s.tool);
        wait = 25;
        return;
      }
      const open = fr.spots.filter((sp) => spotOpen(s, sp));
      const sp = open[Math.floor(rnd() * open.length)];
      if (sp) { pointAt(s, sp.x + (rnd() - 0.5) * 0.2, sp.y + (rnd() - 0.5) * 0.2); press(s, true); }
      wait = 50;
      return;
    }
    muddled = false;
    const now = fr.spots[target];
    if (!now || !spotOpen(s, now) || needOf(now) !== s.tool) {
      // any spot the tool fits, not the nearest; aimed at none too well
      const fits = fr.spots.map((sp, i) => (spotOpen(s, sp) && needOf(sp) === s.tool ? i : -1)).filter((i) => i >= 0);
      target = fits[Math.floor(rnd() * fits.length)]!;
      const sp = fr.spots[target]!;
      ox = (rnd() - 0.5) * 2 * sp.r;
      oy = (rnd() - 0.5) * 2 * sp.r;
      since = 0;
      wait = 12;
      return;
    }
    // towards it, the finger down all the way (so it drags over whatever lies between), then a wide, wobbly rub
    since++;
    if (since % 90 === 0) { ox = (rnd() - 0.5) * 2 * now.r; oy = (rnd() - 0.5) * 2 * now.r; }
    const tx = now.x + ox + Math.sin(since / 9) * 0.3;
    const ty = now.y + oy + Math.cos(since / 13) * 0.2;
    const dx = tx - s.input.x;
    const dy = ty - s.input.y;
    const d = Math.hypot(dx, dy);
    pointAt(s, d <= PACE ? tx : s.input.x + (dx / d) * PACE, d <= PACE ? ty : s.input.y + (dy / d) * PACE);
    // the finger lifts now and then, and comes down again wherever it is
    press(s, since % 70 > 6);
  };
}

/** What a child notices in a bath, numbers left out. */
function ideasOf(l: LevelDef): string[] {
  const of = (f: FriendPlan): string[] => [
    ...(['leaves', 'hidden', 'tough', 'party', 'again', 'under', 'hop', 'giant', 'early', 'crumbs'] as const).filter((k) => f[k]),
    ...(f.dirt ? [f.dirt] : []), ...(f.fluff ? [f.fluff] : []), ...(f.at ? [f.at === 'right' ? 'left' : f.at] : []),
    ...(f.started ? ['started'] : []), ...(f.foods ? [`foods ${f.foods.length}`] : f.wants ? [`wants ${f.wants} of ${f.choices ?? 1}`] : []),
    ...(f.r && f.r < 0.2 && !f.party ? ['small'] : []),
  ];
  return [
    ...new Set(l.friends.flatMap(of)), `tray ${l.tray}`, `tools ${configFromLevel(l).tools.join(' ')}`, `friends ${l.friends.length > 4 ? 'all' : Math.min(3, l.friends.length)}`,
    ...(l.bubbles ? [`bubbles ${l.bubbles}`] : []), ...(l.first ? [`first ${l.first}`] : []), ...(l.last !== undefined ? [`last ${l.last}`] : []),
  ];
}

describe('the path', () => {
  it('has the number of baths the landing page counts', () => {
    expect(LEVELS).toHaveLength(CARE_LEVEL_COUNT);
    expect(CARE_LEVEL_COUNT).toBe(64);
  });

  it('is eight units of eight, the last of each its boss', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(own.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(own.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((i) => `u${u.unit}-${i}`));
      expect(own.filter((l) => l.boss).map((l) => l.index)).toEqual([8]);
      expect(u.title.ro.length).toBeGreaterThan(0);
      expect(u.title.en.length).toBeGreaterThan(0);
      expect(u.about.ro.length).toBeGreaterThan(0);
      expect(u.about.en.length).toBeGreaterThan(0);
    }
    expect(new Set(UNITS.map((u) => u.title.ro)).size).toBe(8);
  });

  it('has unique ids, found by id, with a title in both languages, no two alike in a unit', () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    expect(levelById('nope')).toBeUndefined();
    for (const l of LEVELS) {
      expect(levelById(l.id)).toBe(l);
      expect(l.title.ro.length).toBeGreaterThan(0);
      expect(l.title.en.length).toBeGreaterThan(0);
      if (l.tip) { expect(l.tip.ro.length).toBeGreaterThan(0); expect(l.tip.en.length).toBeGreaterThan(0); }
    }
    for (const u of UNITS) {
      const own = LEVELS.filter((l) => l.unit === u.unit);
      expect(new Set(own.map((l) => l.title.ro)).size).toBe(8);
      expect(new Set(own.map((l) => l.title.en)).size).toBe(8);
    }
  });

  it('asks only for what the game can lay: friends with something on them, spots that fit, a treat that is on the tray', () => {
    for (const l of LEVELS) {
      expect(l.friends.length).toBeGreaterThan(0);
      expect(l.friends.length).toBeLessThanOrEqual(5);
      expect(l.hintSec).toBeGreaterThan(0);
      for (const f of l.friends) {
        const all = f.mud + (f.hidden ?? 0) + (f.leaves ?? 0);
        expect(all).toBeGreaterThan(0);
        expect(all).toBeLessThanOrEqual(MAX_SPOTS);
        expect(f.tough ?? 0).toBeLessThanOrEqual(f.mud);
        expect(f.wants ?? 0).toBeLessThanOrEqual(2);
        if (f.wants) expect(f.choices ?? 1).toBeGreaterThanOrEqual(f.wants);
        if (f.r) expect(f.r).toBeGreaterThanOrEqual(0.17);
      }
      const cfg = configFromLevel(l);
      expect(cfg.mode).toBe('adventure');
      expect(cfg.levelId).toBe(l.id);
      expect(cfg.par.score).toBe(parScore(l.friends, cfg.first, cfg.last));
      expect(cfg.par.score).toBeLessThan(perfectScore(l.friends, cfg.first, cfg.last));
      expect(cfg.sunSec > 0).toBe(!!l.sun);
      expect(cfg.goal).toBe(l.friends.length > 1 ? 'friends' : 'spots');
    }
  });

  it('teaches one thing at a time: the first baths show a single tool, then the tray fills', () => {
    const tools = (id: string) => configFromLevel(levelById(id)!).tools;
    expect(tools('u1-1')).toEqual(['sponge']);
    expect(tools('u1-2')).toEqual(['shower']);
    expect(tools('u1-3')).toEqual(['sponge', 'shower']);
    expect(tools('u1-4')).toEqual(['towel']);
    expect(tools('u1-5')).toEqual(['sponge', 'shower', 'towel']);
    expect(levelById('u1-5')!.tray).toBe('next');
    expect(levelById('u1-1')!.friends[0]!.who).toBe('tup');
    // unit 1: nothing to choose wrongly but a treat, and that only from its seventh bath
    for (const l of LEVELS.filter((x) => x.unit === 1)) {
      expect(l.tray).not.toBe('all');
      expect(l.tip).toBeDefined();
      expect(l.sun).toBeUndefined();
      expect(l.bubbles).toBeUndefined();
      expect(l.friends).toHaveLength(1);
      expect(l.friends[0]!.choices ?? 1).toBe(l.index < 7 ? 1 : 2);
    }
    // from unit 2 on every tool is on the tray; the brush comes in its second bath
    for (const l of LEVELS.filter((x) => x.unit >= 2)) expect(l.tray).toBe('all');
    expect(tools('u2-2')).toEqual(['brush']);
    // the sun, the bubbles, dried mud, two treats, hidden spots and the party each have the bath that shows them first
    const first = (has: (l: LevelDef) => boolean) => LEVELS.find(has)!.id;
    expect(first((l) => !!l.sun)).toBe('u3-1');
    expect(first((l) => !!l.bubbles)).toBe('u3-2');
    expect(first((l) => l.friends.some((f) => !!f.tough))).toBe('u3-3');
    expect(first((l) => l.friends.length > 1)).toBe('u2-7');
    expect(first((l) => l.friends.some((f) => f.wants === 2))).toBe('u4-1');
    expect(first((l) => l.friends.some((f) => !!f.hidden))).toBe('u4-2');
    expect(first((l) => l.friends.some((f) => !!f.party))).toBe('u4-3');
    for (const id of ['u3-1', 'u3-2', 'u3-3', 'u4-1', 'u4-2', 'u4-3']) expect(levelById(id)!.tip).toBeDefined();
  });

  it('no bath feels like the two before it: each brings something they did not have', () => {
    const all = LEVELS.map(ideasOf);
    LEVELS.forEach((l, i) => {
      if (l.boss) return;
      const near = new Set([...(all[i - 1] ?? []), ...(all[i - 2] ?? [])]);
      expect(all[i]!.filter((x) => !near.has(x)), `${l.id} ${l.title.en}`).not.toEqual([]);
    });
    // in the later units each bath says what is going on, in its own words
    const told = LEVELS.filter((l) => l.unit >= 5);
    for (const l of told) {
      expect(l.tip, l.id).toBeDefined();
      for (const t of [l.title.ro, l.title.en]) expect(t.length, t).toBeLessThanOrEqual(32);
    }
    expect(new Set(told.map((l) => l.tip!.ro)).size).toBe(told.length);
    expect(new Set(LEVELS.map((l) => l.title.ro)).size).toBe(LEVELS.length);
  });

  it('the later units stay gentle: they start small, no bath leaps ahead, the boss is among the largest', () => {
    for (const unit of [5, 6, 7, 8]) {
      const spots = LEVELS.filter((l) => l.unit === unit).map((l) => l.friends.reduce((n, f) => n + planSpots(f), 0));
      expect(spots[0]!, `u${unit}`).toBeLessThanOrEqual(16);
      expect(Math.max(...spots), `u${unit}`).toBeLessThanOrEqual(34);
      expect(spots[7]!, `u${unit}`).toBeGreaterThanOrEqual(Math.max(...spots) - 4);
    }
    // what a plan names must fit: jam only after a treat, a leaf for whatever lies under one, a friend to come back
    for (const l of LEVELS) {
      l.friends.forEach((f, i) => {
        if (f.crumbs || f.early) expect(f.foods?.length ?? f.wants ?? 0, l.id).toBeGreaterThan(0);
        if (f.foods) expect(f.choices ?? 1, l.id).toBeGreaterThanOrEqual(new Set(f.foods).size);
        if (f.started) expect(f.started[0] + f.started[1], l.id).toBeLessThanOrEqual(f.mud);
        expect(f.under ?? 0, l.id).toBeLessThanOrEqual(f.leaves ?? 0);
        if (f.again) { expect(i, l.id).toBeGreaterThan(0); expect(f.who, l.id).toBeUndefined(); }
      });
    }
    // the party comes only where the unit has it
    for (const l of LEVELS.filter((x) => x.unit >= 5 && x.unit <= 7)) expect(l.friends.some((f) => f.party)).toBe(false);
    expect(levelById('u8-8')!.friends.filter((f) => f.party)).toHaveLength(2);
  });
});

describe('whoever comes', () => {
  it('every friend can carry every plan: as many spots as the level counts, and all of them can be washed', () => {
    for (const l of LEVELS.filter((x) => x.unit >= 5 || x.friends.some((f) => f.early || f.at))) {
      for (const who of CAST) {
        const cfg = configFromLevel(l, 3);
        const friends = cfg.friends.map((f) => (f.again || f.who ? f : { ...f, who }));
        const s = play({ ...cfg, friends });
        expect([s.status, s.spotsDone], `${l.id} ${who}`).toEqual(['won', s.spotsTotal]);
      }
    }
  });
});

describe('the bot', () => {
  it('wins every bath with three stars and no wrong pick, well before any sun sets', () => {
    for (const l of LEVELS) {
      const s = play(configFromLevel(l));
      expect(s.status, l.id).toBe('won');
      expect(adventureStars(s), l.id).toBe(3);
      expect(s.misses, l.id).toBe(0);
      expect(s.score, l.id).toBeGreaterThanOrEqual(perfectScore(l.friends, s.cfg.first, s.cfg.last));
      expect(s.spotsDone, l.id).toBe(s.spotsTotal);
      expect(s.done, l.id).toBe(l.friends.length);
      expect(s.timeMs, l.id).toBeLessThan(90_000);
      if (l.sun) expect(s.sunLeft, l.id).toBeGreaterThan(s.cfg.sunSec * 60 * 0.5);
      expect(outcomeOf(s)).toMatchObject({ won: true, stars: 3, levelId: l.id, score: s.score });
    }
  });

  it('wins a bath from every unit with three stars on three more seeds: who comes and where the spots lie change', () => {
    for (const u of UNITS) {
      for (const index of [1, 4, 8]) {
        const l = levelById(`u${u.unit}-${index}`)!;
        const seen = new Set<string>();
        for (const seed of [1, 2, 3]) {
          const s = play(configFromLevel(l, seed));
          expect(s.status, `${l.id} #${seed}`).toBe('won');
          expect(adventureStars(s), `${l.id} #${seed}`).toBe(3);
          const first = createGame(configFromLevel(l, seed)).friend;
          seen.add(`${first.who}:${first.spots.map((sp) => `${sp.x},${sp.y}`).join(' ')}:${first.wants.join()}`);
        }
        // a level played again is not the same level (the very first bath alone names its friend and has few places)
        if (l.id !== 'u1-1') expect(seen.size, l.id).toBeGreaterThan(1);
      }
    }
  });

  it('plays the same bath the same way from the same seed', () => {
    const l = levelById('u6-5')!;
    const a = play(configFromLevel(l, 42));
    const b = play(configFromLevel(l, 42));
    expect(a).toEqual(b);
    expect(play(configFromLevel(l, 43)).timeMs).not.toBe(a.timeMs);
    // with no seed given, a level's own id is its seed
    expect(createGame(configFromLevel(l)).friend).toEqual(createGame(configFromLevel(l)).friend);
  });

  it('a painting afternoon has four different friends (D-243: Țup came twice)', () => {
    const who = LEVELS.find((l) => l.id === 'u8-6')!.friends.map((f) => f.who);
    expect(new Set(who).size).toBe(who.length);
  });

  it('does nothing once the level is over', () => {
    const s = play(configFromLevel(levelById('u1-1')!));
    const before = JSON.stringify(s);
    botMove(s);
    tick(s);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('small hands', () => {
  it('a slow, imprecise player who takes the wrong tool now and then still finishes every bath: none can be lost', () => {
    let misses = 0;
    let slowest = 0;
    for (const l of LEVELS) {
      const s = createGame(configFromLevel(l, 5));
      const hands = smallHands(l.unit * 100 + l.index);
      // twenty minutes at most; the sun may well set, and nothing ends when it does
      while (s.status === 'playing' && s.timeMs < 1_200_000) { hands(s); tick(s); }
      expect(s.status, l.id).toBe('won');
      expect(s.spotsDone, l.id).toBe(s.spotsTotal);
      const stars = adventureStars(s);
      expect(stars, l.id).toBeGreaterThanOrEqual(1);
      expect(outcomeOf(s).won, l.id).toBe(true);
      expect(outcomeOf(s).xp, l.id).toBeGreaterThanOrEqual(15);
      misses += s.misses;
      slowest = Math.max(slowest, s.timeMs);
    }
    // it did play as a small child does: wrong picks happened, and the longest bath took minutes, not hours
    expect(misses).toBeGreaterThan(20);
    expect(misses).toBeLessThan(64 * 12);
    expect(slowest).toBeLessThan(900_000);
  });

  it('where the tray offers only the next tool, even small hands make no wrong pick before supper', () => {
    for (const id of ['u1-1', 'u1-2', 'u1-4', 'u1-5']) {
      const s = createGame(configFromLevel(levelById(id)!, 9));
      const hands = smallHands(77);
      while (s.status === 'playing' && s.timeMs < 600_000) { hands(s); tick(s); }
      expect(s.status, id).toBe('won');
      expect(s.misses, id).toBe(0);
      expect(adventureStars(s), id).toBe(3);
    }
  });

  it('a level cannot be lost by doing nothing, or by doing everything wrong', () => {
    const idle = createGame(configFromLevel(levelById('u3-1')!));
    for (let i = 0; i < 60 * 300; i++) tick(idle);
    expect(idle.status).toBe('playing');
    expect(idle.sunLeft).toBe(0);
    const wrong = createGame(configFromLevel(levelById('u2-1')!));
    const useless = ['shower', 'towel', 'brush'] as const;
    for (let i = 0; i < 60 * 120; i++) {
      const sp = wrong.friend.spots[0]!;
      // a new useless tool every second, pressed on the mud
      if (wrong.phase === 'wash') { pickTool(wrong, useless[Math.floor(i / 60) % 3]!); pointAt(wrong, sp.x, sp.y); press(wrong, i % 60 > 30 && i % 60 < 36); }
      tick(wrong);
    }
    expect(wrong.status).toBe('playing');
    expect(wrong.misses).toBeGreaterThan(50);
    expect(wrong.score).toBe(0);
    // and it is finished all the same, for one star
    const s = play(wrong.cfg);
    s.misses = wrong.misses;
    s.score = 0;
    expect(adventureStars(s)).toBe(1);
  });
});
