import { describe, expect, it } from 'vitest';
import { configFromLevel, parScore, perfectScore, sunSeconds, toolsOf, worksOf } from './config';
import {
  ARRIVE_STEPS, COMBO_STEP, GLAD_STEPS, MAX_MULT, MAX_SPOTS, POINTS, REACH, SIZE, SLOTS, act, createGame, cycleTool, feed, hintFood, hintTool, holdRing, leave,
  lowest, moveRing, multiplier, needOf, passBy, pickTool, pointAt, press, spotDone, spotOpen, spotsLeft, tick, toolFits, trayTools,
  spotsSeen, standing,
} from './game';
import { adventureStars, enoughScore, fewMisses, goalProgress, inTime, outcomeOf, secondStar, shownProgress, xpFor } from './scoring';
import { CAST, FOODS, STAGE, TOOLS, type FriendPlan, type GameEvent, type GameState, type LevelDef, type Spot, type Tool } from './types';

/** A level made for a test: one plain bath unless told otherwise. */
function level(over: Partial<LevelDef> & { friends: FriendPlan[] }): LevelDef {
  return { id: 't-1', unit: 1, index: 1, title: { ro: 'Probă', en: 'Test' }, tray: 'all', hintSec: 3, misses: 2, ...over };
}
const game = (over: Partial<LevelDef> & { friends: FriendPlan[] }, seed = 7): GameState => createGame(configFromLevel(level(over), seed));

/** Steps, with everything they reported (the engine reuses its list, so each step's is copied). */
function run(s: GameState, steps: number): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < steps; i++) all.push(...tick(s));
  return all;
}
/** To the wash: the friend has come in. */
function arrived(over: Partial<LevelDef> & { friends: FriendPlan[] }, seed = 7): GameState {
  const s = game(over, seed);
  run(s, ARRIVE_STEPS);
  expect(s.phase).toBe('wash');
  return s;
}
/** One tap with the tool in hand on a spot. */
function tap(s: GameState, sp: Spot): GameEvent[] {
  pointAt(s, sp.x, sp.y);
  press(s, true);
  const ev = run(s, 1);
  press(s, false);
  return [...ev, ...run(s, 1)];
}
/** Taps until the spot is a stage further (at most ten). */
function pass(s: GameState, sp: Spot): GameEvent[] {
  const from = sp.stage;
  const all: GameEvent[] = [];
  for (let i = 0; i < 10 && sp.stage === from; i++) all.push(...tap(s, sp));
  return all;
}
/** The whole bath of the friend in the tub, with the right tool each time and no wrong pick. */
function bathe(s: GameState): GameEvent[] {
  const all: GameEvent[] = [];
  for (let guard = 0; guard < 400 && s.phase === 'wash'; guard++) {
    const t = lowest(s);
    if (!t) { all.push(...run(s, 1)); continue; }
    if (s.tool !== t) pickTool(s, t);
    const sp = s.friend.spots.find((x) => spotOpen(s, x) && needOf(x) === t)!;
    all.push(...pass(s, sp));
  }
  return all;
}
const of = <T extends GameEvent['type']>(events: GameEvent[], type: T) => events.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

describe('a friend comes in', () => {
  it('is the same for the same seed, and differs between seeds', () => {
    const plan = { friends: [{ mud: 4, leaves: 1, wants: 1, choices: 3 }] };
    const a = game(plan, 11);
    const b = game(plan, 11);
    expect(a.friend).toEqual(b.friend);
    const seen = new Set<string>();
    const places = new Set<string>();
    for (let seed = 1; seed <= 40; seed++) {
      const s = game(plan, seed);
      seen.add(s.friend.who);
      places.add(s.friend.spots.map((sp) => `${sp.x},${sp.y}`).join(' '));
    }
    expect(seen.size).toBe(CAST.length);
    expect(places.size).toBeGreaterThan(10);
  });

  it('carries what the level asks for: so much mud, so many leaves, on places of its own body', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = game({ friends: [{ mud: 3, leaves: 2, hidden: 1, tough: 2, r: SIZE.small, wants: 2, choices: 4 }] }, seed);
      const fr = s.friend;
      expect(fr.spots).toHaveLength(6);
      expect(fr.spots.filter((sp) => sp.kind === 'mud')).toHaveLength(4);
      expect(fr.spots.filter((sp) => sp.kind === 'leaf')).toHaveLength(2);
      expect(fr.spots.filter((sp) => sp.hidden)).toHaveLength(1);
      expect(fr.spots.filter((sp) => sp.tough)).toHaveLength(2);
      const slots = SLOTS[fr.who];
      for (const sp of fr.spots) {
        const slot = slots.find(([x, y]) => x === sp.x && y === sp.y)!;
        expect(slot).toBeDefined();
        expect(sp.r).toBeLessThanOrEqual(Math.min(SIZE.small, slot[2]));
      }
      expect(new Set(fr.spots.map((sp) => `${sp.x},${sp.y}`)).size).toBe(6);
      expect(fr.wants).toHaveLength(2);
      expect(fr.wants[0]).not.toBe(fr.wants[1]);
      expect(fr.choices).toHaveLength(4);
      for (const w of fr.wants) expect(fr.choices).toContain(w);
    }
  });

  it('never carries more spots than fit, and is the friend a level names', () => {
    const s = game({ friends: [{ who: 'mimi', mud: 9, leaves: 5 }] });
    expect(s.friend.who).toBe('mimi');
    expect(s.friend.spots).toHaveLength(MAX_SPOTS);
    expect(s.spotsTotal).toBe(MAX_SPOTS);
  });

  it('says it has come, and can be washed once it is in the tub', () => {
    const s = game({ friends: [{ mud: 3 }] });
    expect(s.phase).toBe('arrive');
    const first = run(s, 1);
    expect(of(first, 'arrive')[0]).toMatchObject({ index: 0, spots: 3, party: false, who: s.friend.who });
    // a press while it is still coming in does nothing
    const sp = s.friend.spots[0]!;
    pointAt(s, sp.x, sp.y); press(s, true);
    run(s, ARRIVE_STEPS - 2);
    expect(sp.work).toBe(0);
    expect(s.phase).toBe('arrive');
    run(s, 1);
    expect(s.phase).toBe('wash');
  });

  it('holds its treats on the tray in the foods’ own order', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { choices } = game({ friends: [{ mud: 1, wants: 1, choices: 3 }] }, seed).friend;
      expect([...choices].sort((a, b) => FOODS.indexOf(a) - FOODS.indexOf(b))).toEqual(choices);
    }
    // one treat asked for and one on the tray: nothing to choose
    expect(game({ friends: [{ mud: 1, wants: 1 }] }).friend.choices).toHaveLength(1);
    expect(game({ friends: [{ mud: 1 }] }).friend.wants).toHaveLength(0);
  });
});

describe('washing', () => {
  it('goes mud, foam, drops, clean: the sponge, the water, the towel', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 1, r: SIZE.big }] });
    const sp = s.friend.spots[0]!;
    expect(needOf(sp)).toBe('sponge');
    expect(s.tool).toBe('sponge');
    const foam = of(pass(s, sp), 'stage')[0]!;
    expect(foam).toMatchObject({ kind: 'mud', to: STAGE.foam, done: false, points: POINTS.stage, combo: 1, x: sp.x, y: sp.y });
    expect(needOf(sp)).toBe('shower');
    pickTool(s, 'shower');
    expect(of(pass(s, sp), 'stage')[0]).toMatchObject({ to: STAGE.wet, done: false });
    expect(needOf(sp)).toBe('towel');
    pickTool(s, 'towel');
    const clean = pass(s, sp);
    expect(of(clean, 'stage')[0]).toMatchObject({ to: STAGE.clean, done: true });
    expect(spotDone(s, sp)).toBe(true);
    expect(s.score).toBe(POINTS.stage * 3 + POINTS.friend);
    expect(s.spotsDone).toBe(1);
    expect(s.stages).toBe(3);
    // nothing asked for: the friend is glad at once
    expect(of(clean, 'friend')[0]).toMatchObject({ bonus: POINTS.friend, last: true });
    expect(s.phase).toBe('glad');
  });

  it('takes three taps a stage, or about a second of holding, or less of rubbing', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 3, r: SIZE.big }] });
    const [a, b, c] = s.friend.spots as [Spot, Spot, Spot];
    tap(s, a); tap(s, a);
    expect(a.stage).toBe(STAGE.mud);
    tap(s, a);
    expect(a.stage).toBe(STAGE.foam);

    // holding still: a tap as the finger lands, then a little every step
    pointAt(s, b.x, b.y); press(s, true);
    let held = 0;
    while (b.stage === STAGE.mud && held < 200) { run(s, 1); held++; }
    press(s, false);
    expect(held).toBeGreaterThan(30);
    expect(held).toBeLessThan(72);

    // rubbing: the same, and the way the tool travels adds up
    pointAt(s, c.x, c.y); press(s, true);
    let rubbed = 0;
    while (c.stage === STAGE.mud && rubbed < 200) { pointAt(s, c.x + (rubbed % 2 ? 0.12 : -0.12), c.y); run(s, 1); rubbed++; }
    expect(rubbed).toBeLessThan(held / 2);
  });

  it('a quick wipe rubs every spot on its way, however few pictures the screen shows of it (D-273)', () => {
    /** One wipe across the first spot and far past it, told in one step as `parts` places. */
    const wipe = (parts: number) => {
      const s = arrived({ friends: [{ who: 'tup', mud: 1, r: SIZE.big }] });
      const sp = s.friend.spots[0]!;
      pointAt(s, sp.x - 1, sp.y); press(s, true); run(s, 1);
      for (let i = 1; i <= parts; i++) passBy(s, sp.x - 1 + (2 * i) / parts, sp.y);
      pointAt(s, sp.x + 1, sp.y); run(s, 1);
      return sp.work;
    };
    expect(wipe(0)).toBeGreaterThan(0.1);
    expect(wipe(8)).toBeCloseTo(wipe(0), 1);
    // lifted at once: what it had passed counts, and nothing after it
    const s = arrived({ friends: [{ who: 'tup', mud: 1, r: SIZE.big }] });
    const sp = s.friend.spots[0]!;
    pointAt(s, sp.x - 1, sp.y); press(s, true); run(s, 1);
    passBy(s, sp.x, sp.y); passBy(s, sp.x + 1, sp.y); pointAt(s, sp.x + 1, sp.y); press(s, false); run(s, 1);
    const { work } = sp;
    expect(work).toBeGreaterThan(0.1);
    run(s, 5);
    expect(sp.work).toBe(work);
  });

  it('the same rubbing takes the same time on a slow screen as on a quick one', () => {
    const until = (every: number) => {
      const s = arrived({ friends: [{ who: 'tup', mud: 1, r: SIZE.big }] });
      const sp = s.friend.spots[0]!;
      let n = 0;
      const at = (k: number) => sp.x + 0.15 * Math.sin(k / 3);
      pointAt(s, at(0), sp.y); press(s, true); run(s, 1);
      while (sp.stage === STAGE.mud && n < 300) { n++; if (n % every === 0) { for (let k = n - every + 1; k <= n; k++) passBy(s, at(k), sp.y); pointAt(s, at(n), sp.y); } run(s, 1); }
      return n;
    };
    expect(Math.abs(until(3) - until(1))).toBeLessThanOrEqual(3);
  });

  it('reaches a spot from a little past its edge, and no further', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 1, r: SIZE.big }] });
    const sp = s.friend.spots[0]!;
    pointAt(s, sp.x + sp.r + REACH + 0.05, sp.y); press(s, true); run(s, 1); press(s, false); run(s, 1);
    expect(sp.work).toBe(0);
    pointAt(s, sp.x + sp.r + REACH - 0.02, sp.y); press(s, true); run(s, 1); press(s, false);
    expect(sp.work).toBeGreaterThan(0);
  });

  it('a tool that fits nothing makes the friend shake its head, and nothing else', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 2, r: SIZE.big }], hintSec: 5 });
    const sp = s.friend.spots[0]!;
    pass(s, s.friend.spots[1]!);
    expect(s.combo).toBe(1);
    pickTool(s, 'towel');
    expect(toolFits(s)).toBe(false);
    expect(hintTool(s)).toBeNull();
    const before = { score: s.score, stage: sp.stage, work: sp.work };
    const ev = tap(s, sp);
    expect(of(ev, 'nope')).toEqual([{ type: 'nope', tool: 'towel', need: 'sponge' }]);
    expect(s.misses).toBe(1);
    expect(s.combo).toBe(0);
    expect({ score: s.score, stage: sp.stage, work: sp.work }).toEqual(before);
    expect(s.status).toBe('playing');
    // the tool to take pulses on the tray at once
    expect(hintTool(s)).toBe('sponge');
    // a second tap in surprise is not even a second shake
    expect(of(tap(s, sp), 'nope')).toHaveLength(0);
    // the same tool tried again later: the friend shakes its head again, but it is the same wrong pick
    run(s, 40);
    expect(of(tap(s, sp), 'nope')).toHaveLength(1);
    run(s, 40);
    expect(of(tap(s, s.friend.spots[1]!), 'nope')[0]).toMatchObject({ need: 'shower' });
    expect(s.misses).toBe(1);
    // another wrong tool is another wrong pick; the right one, used, wipes the slate
    pickTool(s, 'brush');
    run(s, 40);
    tap(s, sp);
    expect(s.misses).toBe(2);
    pickTool(s, 'sponge');
    pass(s, sp);
    pickTool(s, 'brush');
    run(s, 40);
    tap(s, sp);
    expect(s.misses).toBe(3);
    expect(s.score).toBe(POINTS.stage * 2);
  });

  it('a tool with spots of its own that lands on another’s is no wrong pick: the picture shows where it goes', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 2, r: SIZE.big }] });
    const [a, b] = s.friend.spots as [Spot, Spot];
    pass(s, a);
    // the sponge, tapped on the foam while the other spot is still mud
    expect(toolFits(s)).toBe(true);
    const ev = tap(s, a);
    expect(of(ev, 'nope')).toHaveLength(0);
    expect(of(ev, 'elsewhere')).toEqual([{ type: 'elsewhere', tool: 'sponge' }]);
    expect(s.misses).toBe(0);
    expect(s.combo).toBe(1);
    expect(hintTool(s)).toBeNull();
    // not said over and over
    expect(of(tap(s, a), 'elsewhere')).toHaveLength(0);
    // the sponge, pressed on the mud and dragged over the foam: nothing at all
    run(s, 40);
    pointAt(s, b.x, b.y); press(s, true); run(s, 1);
    pointAt(s, a.x, a.y);
    const drag = run(s, 60);
    expect(of(drag, 'nope')).toHaveLength(0);
    expect(of(drag, 'elsewhere')).toHaveLength(0);
    press(s, false);
    // a tap on clean fur is nothing either
    pointAt(s, 3, 3); press(s, true);
    expect(run(s, 1)).toEqual([]);
    expect(s.misses).toBe(0);
  });

  it('leaves and twigs come out with the brush, in one go', () => {
    const s = arrived({ friends: [{ who: 'oac', mud: 0, leaves: 2 }] });
    const sp = s.friend.spots[0]!;
    expect(sp.kind).toBe('leaf');
    expect(needOf(sp)).toBe('brush');
    expect(lowest(s)).toBe('brush');
    expect(of(tap(s, sp), 'nope')[0]).toMatchObject({ tool: 'sponge', need: 'brush' });
    pickTool(s, 'brush');
    run(s, 40);
    expect(of(pass(s, sp), 'stage')[0]).toMatchObject({ kind: 'leaf', to: STAGE.clean, done: true });
    expect(spotDone(s, sp)).toBe(true);
  });

  it('dried mud takes the sponge twice as long, and only the sponge', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 2, tough: 1, r: SIZE.big }] });
    const tough = s.friend.spots.find((sp) => sp.tough)!;
    const soft = s.friend.spots.find((sp) => !sp.tough)!;
    let taps = 0;
    while (soft.stage === STAGE.mud) { tap(s, soft); taps++; }
    let more = 0;
    while (tough.stage === STAGE.mud) { tap(s, tough); more++; }
    expect(taps).toBe(3);
    expect(more).toBe(6);
    pickTool(s, 'shower');
    let rinse = 0;
    while (tough.stage === STAGE.foam) { tap(s, tough); rinse++; }
    expect(rinse).toBe(3);
  });

  it('a first level may stop at foam, or start from drops', () => {
    const foam = arrived({ friends: [{ mud: 2 }], last: STAGE.foam });
    expect(foam.cfg.tools).toEqual(['sponge']);
    bathe(foam);
    expect(foam.phase).toBe('glad');
    expect(foam.friend.spots.every((sp) => sp.stage === STAGE.foam)).toBe(true);
    const dry = arrived({ friends: [{ mud: 2 }], first: STAGE.wet, tray: 'needed' });
    expect(dry.cfg.tools).toEqual(['towel']);
    expect(dry.tool).toBe('towel');
    expect(dry.friend.spots.every((sp) => sp.stage === STAGE.wet)).toBe(true);
    bathe(dry);
    expect(dry.spotsDone).toBe(2);
  });

  it('a row of right things makes the points grow, to five times at most; a wrong pick starts again', () => {
    expect(multiplier({ combo: 0 })).toBe(1);
    expect(multiplier({ combo: COMBO_STEP - 1 })).toBe(1);
    expect(multiplier({ combo: COMBO_STEP })).toBe(2);
    expect(multiplier({ combo: 999 })).toBe(MAX_MULT);
    const s = arrived({ friends: [{ who: 'tup', mud: 8, r: SIZE.small }] });
    const stages = of(bathe(s), 'stage');
    expect(stages).toHaveLength(24);
    expect(stages.map((e) => e.combo)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
    expect(stages[2]!.points).toBe(10);
    expect(stages[3]!.points).toBe(20);
    expect(stages[23]!.points).toBe(50);
    expect(s.maxCombo).toBe(24);
    expect(s.score).toBe(perfectScore(s.cfg.friends, 0, 3));
  });
});

describe('the tray', () => {
  it('holds every tool, the tools the level uses, or only the next one', () => {
    const all = arrived({ friends: [{ mud: 2 }] });
    expect(trayTools(all)).toEqual(TOOLS);
    const needed = arrived({ friends: [{ mud: 2 }], last: STAGE.wet, tray: 'needed' });
    expect(trayTools(needed)).toEqual(['sponge', 'shower']);
    expect(pickTool(needed, 'brush')).toBe(false);
    expect(needed.tool).toBe('sponge');
    expect(pickTool(needed, 'shower')).toBe(true);
    expect(of(run(needed, 1), 'tool')).toEqual([{ type: 'tool', tool: 'shower', auto: false }]);
    // the tool already in hand is no news
    pickTool(needed, 'shower');
    expect(of(run(needed, 1), 'tool')).toHaveLength(0);
  });

  it('with only the next tool on it, the right one is always in hand', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 2, leaves: 1, r: SIZE.big }], tray: 'next' });
    expect(trayTools(s)).toEqual(['sponge']);
    const seen: Tool[] = [];
    for (let guard = 0; guard < 400 && s.phase === 'wash'; guard++) {
      const sp = s.friend.spots.find((x) => spotOpen(s, x) && needOf(x) === s.tool);
      const ev = sp ? pass(s, sp) : run(s, 1);
      for (const e of of(ev, 'tool')) { expect(e.auto).toBe(true); seen.push(e.tool); }
      expect(of(ev, 'nope')).toHaveLength(0);
    }
    expect(seen).toEqual(['shower', 'towel', 'brush']);
    expect(s.misses).toBe(0);
    expect(s.phase).toBe('glad');
  });

  it('a gamepad’s key goes round the tools on it', () => {
    const s = arrived({ friends: [{ mud: 2, leaves: 1 }] });
    const seen: Tool[] = [];
    for (let i = 0; i < 4; i++) { cycleTool(s, 1); seen.push(s.tool); }
    expect(seen).toEqual(['shower', 'towel', 'brush', 'sponge']);
    cycleTool(s, -1);
    expect(s.tool).toBe('brush');
  });

  it('pulses the tool to take after a quiet while with one that fits nothing: a hint, never a penalty', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 1, r: SIZE.big }], hintSec: 2 });
    run(s, 60 * 5);
    // the sponge fits: nothing to hint at, however long the child looks
    expect(toolFits(s)).toBe(true);
    expect(hintTool(s)).toBeNull();
    pass(s, s.friend.spots[0]!);
    expect(toolFits(s)).toBe(false);
    expect(hintTool(s)).toBeNull();
    run(s, 60 * 2 - 10);
    expect(hintTool(s)).toBeNull();
    run(s, 12);
    expect(hintTool(s)).toBe('shower');
    expect(s.misses).toBe(0);
    expect(s.score).toBe(POINTS.stage);
    pickTool(s, 'shower');
    expect(hintTool(s)).toBeNull();
  });
});

describe('hidden spots and the puddle party', () => {
  it('hidden spots show after the first rinse, and count from the start', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 1, hidden: 2, r: SIZE.big }] });
    expect(s.spotsTotal).toBe(3);
    expect(spotsLeft(s)).toBe(3);
    expect(s.friend.spots.filter((sp) => spotOpen(s, sp))).toHaveLength(1);
    const sp = s.friend.spots[0]!;
    const hidden = s.friend.spots[1]!;
    // a tap where a hidden spot lies is a tap on clean fur
    expect(tap(s, hidden)).toEqual([]);
    expect(hidden.work).toBe(0);
    expect(of(pass(s, sp), 'reveal')).toHaveLength(0);
    pickTool(s, 'shower');
    expect(of(pass(s, sp), 'reveal')).toEqual([{ type: 'reveal', count: 2 }]);
    expect(s.friend.spots.filter((x) => spotOpen(s, x))).toHaveLength(3);
    expect(lowest(s)).toBe('sponge');
    const rest = bathe(s);
    expect(of(rest, 'reveal')).toHaveLength(0);
    expect(s.spotsDone).toBe(3);
  });

  it('the friend comes with the spots that show: what hides is told by the rinse, not before', () => {
    const s = game({ friends: [{ who: 'tup', mud: 3, hidden: 2, leaves: 1 }] });
    const came = [...tick(s)].find((e) => e.type === 'arrive');
    expect(came).toMatchObject({ spots: 4 });
    expect([spotsSeen(s), spotsLeft(s)]).toEqual([4, 6]);
  });

  it('a friend leaves as it is: foamy or rinsed where the level stops there, clean, or clean and fed', () => {
    const how = (over: Parameters<typeof game>[0]) => standing(game(over));
    expect(how({ friends: [{ mud: 3 }], last: 1 })).toBe('foam');
    expect(how({ friends: [{ mud: 3 }], first: 1, last: 2 })).toBe('rinsed');
    expect(how({ friends: [{ mud: 3 }] })).toBe('clean');
    expect(how({ friends: [{ mud: 3, wants: 1, choices: 2 }] })).toBe('full');
  });

  it('with nothing else to wash, the hidden spots show by themselves', () => {
    const s = game({ friends: [{ who: 'tup', mud: 0, hidden: 2, leaves: 1 }] });
    const ev = run(s, ARRIVE_STEPS + 2);
    expect(of(ev, 'reveal')).toHaveLength(0);
    pickTool(s, 'brush');
    const brushed = pass(s, s.friend.spots[2]!);
    expect(of(brushed, 'reveal')).toEqual([{ type: 'reveal', count: 2 }]);
    expect(s.phase).toBe('wash');
    bathe(s);
    expect(s.phase).toBe('glad');
  });

  it('a party’s splashes take one touch a stage and score double', () => {
    const s = arrived({ friends: [{ mud: 8, r: SIZE.small, party: true, wants: 1, choices: 2 }] });
    expect(of([{ type: 'arrive', who: s.friend.who, party: s.friend.party, index: 0, spots: 8, what: null, again: false }], 'arrive')[0]!.party).toBe(true);
    const sp = s.friend.spots[0]!;
    const ev = tap(s, sp);
    expect(of(ev, 'stage')[0]).toMatchObject({ to: STAGE.foam, points: POINTS.stage * 2 });
    bathe(s);
    expect(s.phase).toBe('feed');
    feed(s, s.friend.choices.indexOf(s.friend.wants[0]!));
    const fed = run(s, 1);
    expect(of(fed, 'fed')[0]!.points).toBe(POINTS.feed * MAX_MULT * 2);
    expect(of(fed, 'friend')[0]!.bonus).toBe(POINTS.friend * 2);
    expect(s.score).toBe(perfectScore(s.cfg.friends, 0, 3));
  });
});

describe('soap bubbles', () => {
  const foamy = (seed = 3) => arrived({ friends: [{ who: 'tup', mud: 8, r: SIZE.small }], bubbles: true }, seed);

  it('rise from the foam now and then, and float away if nobody pops them', () => {
    const s = foamy();
    let blown = 0;
    for (const sp of s.friend.spots) blown += of(pass(s, sp), 'bubble').length;
    expect(blown).toBeGreaterThanOrEqual(2);
    expect(blown).toBeLessThanOrEqual(4);
    expect(s.blown).toBe(blown);
    const up = s.bubbles.find((b) => b.on)!;
    const y = up.y;
    const popped = s.popped;
    leave(s);
    run(s, 30);
    expect(up.y).toBeLessThan(y);
    run(s, 60 * 6);
    expect(s.bubbles.some((b) => b.on)).toBe(false);
    expect(s.popped).toBe(popped);
    // no bubbles where the level has none
    const plain = arrived({ friends: [{ who: 'tup', mud: 8, r: SIZE.small }] });
    for (const sp of plain.friend.spots) expect(of(pass(plain, sp), 'bubble')).toHaveLength(0);
  });

  it('pop under any tool for a few points, every fourth for a gem’s worth; a pop is never a wrong pick', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 8, r: SIZE.small }, { who: 'oac', mud: 8, r: SIZE.small }], bubbles: true }, 3);
    const all: GameEvent[] = [];
    for (let guard = 0; guard < 4000 && s.status === 'playing'; guard++) {
      const t = s.phase === 'wash' ? lowest(s) : null;
      if (!t) { all.push(...run(s, 1)); continue; }
      if (s.tool !== t) pickTool(s, t);
      all.push(...pass(s, s.friend.spots.find((x) => spotOpen(s, x) && needOf(x) === t)!));
      for (const b of s.bubbles) {
        if (!b.on) continue;
        // with the brush, which nothing under the bubble needs
        pickTool(s, 'brush');
        pointAt(s, b.x, b.y); press(s, true);
        all.push(...run(s, 1));
        press(s, false);
        all.push(...run(s, 1));
        expect(b.on).toBe(false);
      }
    }
    expect(s.status).toBe('won');
    const pops = of(all, 'pop');
    expect(of(all, 'bubble').length).toBe(pops.length);
    expect(pops.length).toBeGreaterThanOrEqual(5);
    expect(pops.map((p) => p.gem)).toEqual(pops.map((_, i) => i % 4 === 3));
    expect(pops[0]!.points).toBe(POINTS.bubble);
    expect(pops[3]!.points).toBe(POINTS.gem);
    expect(s.popped).toBe(pops.length);
    expect(s.gems).toBe(pops.filter((p) => p.gem).length);
    expect(of(all, 'nope')).toHaveLength(0);
    expect(s.misses).toBe(0);
    // the bubbles are on top of a perfect bath's points
    expect(s.score).toBe(perfectScore(s.cfg.friends, 0, 3) + pops.reduce((n, e) => n + e.points, 0));
  });
});

describe('supper', () => {
  it('the friend asks once it is clean; the treat it asks for is taken, another is refused', () => {
    const s = arrived({ friends: [{ mud: 1, wants: 1, choices: 4 }] });
    const ask = of(bathe(s), 'ask');
    const want = s.friend.wants[0]!;
    expect(ask).toEqual([{ type: 'ask', who: s.friend.who, food: want }]);
    expect(s.phase).toBe('feed');
    const wrong = s.friend.choices.findIndex((f) => f !== want);
    const combo = s.combo;
    expect(combo).toBe(3);
    feed(s, wrong);
    expect(of(run(s, 1), 'refuse')).toEqual([{ type: 'refuse', i: wrong, food: s.friend.choices[wrong], want }]);
    expect(s.misses).toBe(1);
    expect(s.combo).toBe(0);
    expect(s.phase).toBe('feed');
    // a second wrong treat right away is the same wrong pick; a place with no treat is nothing
    feed(s, wrong);
    expect(run(s, 1)).toEqual([]);
    feed(s, 9);
    expect(run(s, 1)).toEqual([]);
    expect(s.misses).toBe(1);
    const right = s.friend.choices.indexOf(want);
    feed(s, right);
    const ev = run(s, 1);
    expect(of(ev, 'fed')[0]).toMatchObject({ i: right, food: want, points: POINTS.feed, next: null });
    expect(of(ev, 'friend')[0]).toMatchObject({ who: s.friend.who, bonus: POINTS.friend, last: true });
    expect(s.fed).toBe(1);
    expect(s.phase).toBe('glad');
  });

  it('two treats are asked for in order', () => {
    const s = arrived({ friends: [{ mud: 1, wants: 2, choices: 4 }] });
    bathe(s);
    const [first, second] = s.friend.wants as [typeof FOODS[number], typeof FOODS[number]];
    // the second one first: not yet
    feed(s, s.friend.choices.indexOf(second));
    expect(of(run(s, 1), 'refuse')[0]!.want).toBe(first);
    feed(s, s.friend.choices.indexOf(first));
    expect(of(run(s, 1), 'fed')[0]).toMatchObject({ food: first, next: second });
    expect(s.phase).toBe('feed');
    feed(s, s.friend.choices.indexOf(second));
    expect(of(run(s, 1), 'fed')[0]).toMatchObject({ food: second, next: null });
    expect(s.phase).toBe('glad');
    expect(s.fed).toBe(2);
  });

  it('hints at the treat after a long look, and not before', () => {
    const s = arrived({ friends: [{ mud: 1, wants: 1, choices: 3 }], hintSec: 2 });
    expect(hintFood(s)).toBe(-1);
    bathe(s);
    run(s, 60 * 4 - 5);
    expect(hintFood(s)).toBe(-1);
    run(s, 6);
    expect(hintFood(s)).toBe(s.friend.choices.indexOf(s.friend.wants[0]!));
    // a treat cannot be given while washing
    const w = arrived({ friends: [{ mud: 1, wants: 1, choices: 3 }] });
    feed(w, 0);
    expect(w.input.food).toBe(-1);
  });
});

describe('friend after friend', () => {
  it('the next one comes when the last is glad, never the same friend twice in a row, and the level ends with the last', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = arrived({ friends: [{ mud: 1 }, { mud: 1 }, { mud: 1 }] }, seed);
      const all: GameEvent[] = [];
      const who: string[] = [s.friend.who];
      for (let k = 0; k < 3; k++) {
        all.push(...bathe(s));
        expect(s.phase).toBe('glad');
        expect(s.done).toBe(k + 1);
        all.push(...run(s, s.timer - 1));
        expect(s.status).toBe('playing');
        all.push(...run(s, 1));
        if (k < 2) {
          expect(s.phase).toBe('arrive');
          expect(s.index).toBe(k + 1);
          who.push(s.friend.who);
          all.push(...run(s, ARRIVE_STEPS));
        }
      }
      expect(s.status).toBe('won');
      expect(of(all, 'won')).toHaveLength(1);
      expect(of(all, 'arrive').map((e) => e.index)).toEqual([1, 2]);
      expect(of(all, 'friend').map((e) => e.last)).toEqual([false, false, true]);
      expect(who[1]).not.toBe(who[0]);
      expect(who[2]).not.toBe(who[1]);
      // a finished game stands still
      expect(tick(s)).toEqual([]);
      const step = s.step;
      tick(s);
      expect(s.step).toBe(step);
    }
  });

  it('keeps the tool in hand between friends where it is still on the tray', () => {
    const s = arrived({ friends: [{ mud: 1 }, { mud: 0, leaves: 1 }], tray: 'needed' });
    bathe(s);
    expect(s.tool).toBe('towel');
    run(s, GLAD_STEPS + ARRIVE_STEPS);
    expect(s.tool).toBe('towel');
    expect(lowest(s)).toBe('brush');
  });
});

describe('the sun', () => {
  it('sets after its seconds, says so once, and ends nothing', () => {
    const s = game({ friends: [{ mud: 1 }], sun: true });
    const sec = s.cfg.sunSec;
    expect(sec).toBe(sunSeconds(s.cfg.friends, 0, 3));
    expect(sec % 5).toBe(0);
    expect(s.sunLeft).toBe(sec * 60);
    const before = run(s, sec * 60 - 1);
    expect(of(before, 'sunset')).toHaveLength(0);
    expect(inTime(s)).toBe(true);
    expect(of(run(s, 1), 'sunset')).toHaveLength(1);
    expect(inTime(s)).toBe(false);
    expect(of(run(s, 600), 'sunset')).toHaveLength(0);
    expect(s.status).toBe('playing');
    // the bath goes on as before, and is won: only the second star is gone
    bathe(s);
    run(s, GLAD_STEPS);
    expect(s.status).toBe('won');
    expect(secondStar(s)).toBe(false);
    expect(adventureStars(s)).toBe(2);
    expect(outcomeOf(s)).toMatchObject({ won: true, stars: 2 });
  });

  it('a level with no sun never sets', () => {
    const s = game({ friends: [{ mud: 1 }] });
    expect(s.cfg.sunSec).toBe(0);
    expect(of(run(s, 60 * 120), 'sunset')).toHaveLength(0);
  });
});

describe('keys and a gamepad', () => {
  it('the ring goes to the nearest spot the tool fits, and on from spot to spot the way it is sent', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 4, r: SIZE.big }] }, 5);
    expect(s.ringOn).toBe(false);
    moveRing(s, 1, 0);
    expect(s.ringOn).toBe(true);
    expect(s.ring).toBeGreaterThanOrEqual(0);
    const spots = s.friend.spots;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const from = spots[s.ring]!;
      moveRing(s, dx, dy);
      const to = spots[s.ring]!;
      if (to !== from) expect((to.x - from.x) * dx + (to.y - from.y) * dy).toBeGreaterThan(0);
      // the tool follows the ring
      expect([s.input.x, s.input.y]).toEqual([to.x, to.y]);
    }
    // all four are reachable
    const seen = new Set<number>();
    for (let i = 0; i < 40; i++) { moveRing(s, [1, 0, -1, 0][i % 4]!, [0, 1, 0, -1][i % 4]!); seen.add(s.ring); moveRing(s, i % 3 ? 1 : -1, 0); seen.add(s.ring); }
    expect(seen.size).toBe(4);
    // a pointer hides the ring again
    pointAt(s, 0, 0);
    expect(s.ringOn).toBe(false);
  });

  it('Space is a pass on the ring’s spot; kept down it works on, and the ring moves on as spots come clean', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 2, r: SIZE.big }] });
    act(s);
    const first = s.friend.spots[s.ring]!;
    run(s, 1);
    expect(first.work).toBeGreaterThan(0.3);
    act(s); run(s, 1); act(s); run(s, 1);
    expect(first.stage).toBe(STAGE.foam);
    // the sponge fits the other spot now: the ring is on it
    const other = s.friend.spots[s.ring]!;
    expect(other).not.toBe(first);
    let steps = 0;
    while (other.stage === STAGE.mud && steps < 300) { holdRing(s, true); run(s, 1); steps++; }
    expect(steps).toBeGreaterThan(40);
    expect(steps).toBeLessThan(80);
    holdRing(s, false);
    expect(s.input.down).toBe(false);
    // no spot for the sponge is left: the ring waits on the nearest spot, and a pass there with the sponge is a wrong pick
    expect(s.ring).toBeGreaterThanOrEqual(0);
    run(s, 40);
    act(s);
    expect(of(run(s, 1), 'nope')).toHaveLength(1);
    pickTool(s, 'shower');
    act(s);
    expect(of(run(s, 1), 'nope')).toHaveLength(0);
  });

  it('at supper the ring goes across the treats and gives the one it is on', () => {
    const s = arrived({ friends: [{ mud: 1, wants: 1, choices: 3 }] });
    bathe(s);
    expect(s.ring).toBe(0);
    moveRing(s, 1, 0);
    expect(s.ring).toBe(1);
    moveRing(s, 1, 0); moveRing(s, 1, 0);
    expect(s.ring).toBe(0);
    moveRing(s, -1, 0);
    expect(s.ring).toBe(2);
    moveRing(s, 0, 1);
    expect(s.ring).toBe(0);
    const want = s.friend.choices.indexOf(s.friend.wants[0]!);
    while (s.ring !== want) moveRing(s, 1, 0);
    // holding does nothing at supper
    holdRing(s, true);
    expect(s.input.down).toBe(false);
    act(s);
    expect(of(run(s, 1), 'fed')).toHaveLength(1);
    // glad: the keys rest
    moveRing(s, 1, 0); act(s);
    expect(s.ring).toBe(-1);
  });
});

describe('the pointer', () => {
  it('stays near the friend, and a finger lifted takes the tool away', () => {
    const s = arrived({ friends: [{ mud: 1 }] });
    pointAt(s, 99, -99);
    expect([s.input.x, s.input.y]).toEqual([4, -4]);
    expect(s.input.seen).toBe(true);
    press(s, true);
    expect(s.input.tap).toBe(true);
    run(s, 1);
    expect(s.input.tap).toBe(false);
    // still down: no new tap
    press(s, true);
    expect(s.input.tap).toBe(false);
    leave(s);
    expect(s.input.down).toBe(false);
    expect(s.input.seen).toBe(false);
  });

  it('nothing is taken, moved or given once the level is won', () => {
    const s = arrived({ friends: [{ mud: 1 }] });
    bathe(s);
    run(s, GLAD_STEPS);
    expect(s.status).toBe('won');
    expect(pickTool(s, 'brush')).toBe(false);
    moveRing(s, 1, 0); act(s); holdRing(s, true); feed(s, 0);
    expect(s.tool).not.toBe('brush');
    expect(s.input.food).toBe(-1);
    expect(hintTool(s)).toBeNull();
    expect(hintFood(s)).toBe(-1);
  });
});

describe('what the later baths tell', () => {
  it('a leaf hides mud, which shows when the leaf is brushed off, and must be washed too', () => {
    const s = arrived({ friends: [{ mud: 0, leaves: 2, under: 1 }] });
    expect(s.spotsTotal).toBe(3);
    expect([spotsSeen(s), spotsLeft(s)]).toEqual([2, 3]);
    pickTool(s, 'brush');
    const ev = pass(s, s.friend.spots[0]!);
    expect(of(ev, 'under')).toHaveLength(1);
    expect(s.friend.spots[2]).toMatchObject({ kind: 'mud', hidden: false });
    bathe(s);
    expect(s.phase).toBe('glad');
    expect(s.spotsDone).toBe(3);
  });

  it('a meal leaves jam round the mouth, washed off before the friend is glad; the first rinse does not bring it out', () => {
    for (const who of CAST) {
      const s = arrived({ friends: [{ who, mud: 8, wants: 1, choices: 2, crumbs: 2 }] });
      expect(of(bathe(s), 'reveal')).toEqual([]);
      expect(s.phase).toBe('feed');
      feed(s, s.friend.choices.indexOf(s.friend.wants[0]!));
      const ev = run(s, 1);
      expect(of(ev, 'crumbs')).toEqual([{ type: 'crumbs', count: 2 }]);
      expect(of(ev, 'friend')).toEqual([]);
      expect(s.phase).toBe('wash');
      expect(spotsSeen(s)).toBe(2);
      bathe(s);
      expect(s.phase, who).toBe('glad');
      expect(s.spotsDone).toBe(s.spotsTotal);
    }
  });

  it('who eats first is washed after', () => {
    const s = game({ friends: [{ mud: 2, wants: 1, choices: 2, early: true }] });
    expect(of(run(s, ARRIVE_STEPS), 'ask')).toEqual([{ type: 'ask', who: s.friend.who, food: s.friend.wants[0], early: true }]);
    expect(s.phase).toBe('feed');
    feed(s, s.friend.choices.indexOf(s.friend.wants[0]!));
    expect(of(run(s, 1), 'friend')).toEqual([]);
    expect(s.phase).toBe('wash');
    bathe(s);
    expect(s.phase).toBe('glad');
  });

  it('a spot that plays tag hops at every change, never onto another, and is still where the finger finds it', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = arrived({ friends: [{ mud: 4, hop: true }] }, seed);
      const sp = s.friend.spots[0]!;
      const at = [sp.x, sp.y];
      pickTool(s, 'sponge');
      pass(s, sp);
      expect(sp.stage).toBe(STAGE.foam);
      expect([sp.x, sp.y]).not.toEqual(at);
      expect([sp.fromX, sp.fromY]).toEqual(at);
      for (const o of s.friend.spots) if (o !== sp) expect(Math.hypot(o.x - sp.x, o.y - sp.y)).toBeGreaterThanOrEqual(0.35);
      bathe(s);
      expect(s.phase).toBe('glad');
    }
  });

  it('a bath somebody began asks only for what is left; the same friend can come back; the same treat twice', () => {
    const plan: FriendPlan[] = [{ mud: 4, started: [1, 2], foods: ['apple', 'apple'], choices: 3 }, { mud: 2, again: true }];
    const s = arrived({ friends: plan });
    expect(s.friend.spots.map((sp) => sp.stage)).toEqual([STAGE.foam, STAGE.wet, STAGE.wet, STAGE.mud]);
    expect(worksOf(plan[0]!, 0, 3)).toEqual({ stages: 7, treats: 2 });
    expect(s.friend.wants).toEqual(['apple', 'apple']);
    expect(s.friend.choices).toHaveLength(3);
    const who = s.friend.who;
    bathe(s);
    for (let k = 0; k < 2; k++) { feed(s, s.friend.choices.indexOf('apple')); expect(of(run(s, 1), 'fed'), `${k}`).toHaveLength(1); }
    const ev = run(s, GLAD_STEPS + 2);
    expect(of(ev, 'arrive')[0]).toMatchObject({ who, again: true });
    expect(s.friend.who).toBe(who);
  });

  it('spots keep to the part of the body a level names, and clear of the one large spot', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const spots = (plan: FriendPlan) => game({ friends: [plan] }, seed).friend.spots;
      const mean = (plan: FriendPlan, k: 'x' | 'y') => { const l = spots(plan); return l.reduce((n, sp) => n + sp[k], 0) / l.length; };
      expect(mean({ mud: 4, at: 'head' }, 'y')).toBeLessThan(mean({ mud: 4, at: 'belly' }, 'y'));
      expect(mean({ mud: 4, at: 'left' }, 'x')).toBeLessThan(0);
      expect(mean({ mud: 4, at: 'right' }, 'x')).toBeGreaterThan(0);
      const [big, ...rest] = spots({ mud: 3, giant: true });
      for (const o of rest) expect(Math.hypot(o.x - big!.x, o.y - big!.y)).toBeGreaterThan(big!.r);
    }
  });
});

describe('what a level is worth', () => {
  it('counts a stage of every spot and every treat, as the game lays them', () => {
    expect(worksOf({ mud: 3 }, 0, 3)).toEqual({ stages: 9, treats: 0 });
    expect(worksOf({ mud: 3, leaves: 2, hidden: 1, wants: 2 }, 0, 3)).toEqual({ stages: 14, treats: 2 });
    expect(worksOf({ mud: 3 }, 0, 1)).toEqual({ stages: 3, treats: 0 });
    // more than fit: the mud first, the leaves in the room left; never more than two treats
    expect(worksOf({ mud: 7, leaves: 5, wants: 5 }, 0, 3)).toEqual({ stages: 22, treats: 2 });
    expect(worksOf({ mud: 12 }, 0, 3)).toEqual({ stages: 24, treats: 0 });
  });

  it('the second star asks for most of a perfect bath; the tools are the ones the level uses', () => {
    const friends: FriendPlan[] = [{ mud: 4, leaves: 1, wants: 1 }, { mud: 8, party: true, wants: 1 }];
    const perfect = perfectScore(friends, 0, 3);
    expect(parScore(friends, 0, 3)).toBe(Math.round((perfect * 0.7) / 10) * 10);
    expect(parScore([{ mud: 0 }], 0, 0)).toBeGreaterThanOrEqual(10);
    expect(toolsOf(friends, 0, 3)).toEqual(TOOLS);
    expect(toolsOf([{ mud: 2 }], 1, 2)).toEqual(['shower']);
    expect(toolsOf([{ mud: 0, leaves: 2 }], 0, 3)).toEqual(['brush']);
    expect(toolsOf([{ mud: 0, hidden: 1 }], 0, 3)).toEqual(['sponge', 'shower', 'towel']);
  });

  it('gives a star for finishing, one for the score (or the sun), one for few wrong picks', () => {
    const s = arrived({ friends: [{ who: 'tup', mud: 4, r: SIZE.big, wants: 1, choices: 2 }], misses: 1 });
    expect(goalProgress(s)).toEqual({ value: 0, max: 4 });
    bathe(s);
    feed(s, s.friend.choices.indexOf(s.friend.wants[0]!));
    run(s, 1 + GLAD_STEPS);
    expect(s.status).toBe('won');
    expect(goalProgress(s)).toEqual({ value: 4, max: 4 });
    expect(enoughScore(s)).toBe(true);
    expect(fewMisses(s)).toBe(true);
    expect(adventureStars(s)).toBe(3);
    expect(xpFor(s, 3)).toBe(25);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', levelId: 't-1', won: true, stars: 3, score: s.score, xp: 25, foodEaten: 1, maxCombo: 13, powerUpsUsed: 0 });
    expect(outcomeOf(s).durationMs).toBe(Math.round(s.timeMs));
    // wrong picks cost the third star, a low score the second; the first is never lost
    s.misses = 2;
    expect(adventureStars(s)).toBe(2);
    s.score = 0;
    expect(adventureStars(s)).toBe(1);
    // several friends: the bar counts friends
    const many = game({ friends: [{ mud: 1 }, { mud: 1 }] });
    expect(many.cfg.goal).toBe('friends');
    expect(goalProgress(many)).toEqual({ value: 0, max: 2 });
  });

  it('fills the bar with every stage, foam and water too, never backwards and full at the end (D-228)', () => {
    for (const friends of [[{ who: 'tup', mud: 4, wants: 1 }], [{ mud: 2 }, { mud: 1, leaves: 1 }]] as FriendPlan[][]) {
      const s = arrived({ friends });
      expect(shownProgress(s)).toBe(0);
      pickTool(s, 'sponge');
      const sp = s.friend.spots.find((q) => q.kind === 'mud')!;
      for (let i = 0; i < 30 && sp.stage === STAGE.mud; i++) tap(s, sp);
      expect(sp.stage).toBe(STAGE.foam);
      expect(goalProgress(s).value).toBe(0);
      expect(shownProgress(s)).toBeGreaterThan(0);
      let last = shownProgress(s);
      for (const sp of s.friend.spots) { sp.stage = STAGE.clean; s.spotsDone++; expect(shownProgress(s)).toBeGreaterThanOrEqual(last); last = shownProgress(s); }
      expect(last).toBeLessThanOrEqual(goalProgress(s).max);
    }
  });
});
