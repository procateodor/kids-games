import { describe, expect, it } from 'vitest';
import { configFromLevel } from './config';
import { BOSSES, KIND_IDS, KINDS, PLACE_KINDS, SKILL_IDS, SKILLS } from './data';
import { KIND_TIPS, LEVELS, UNITS, levelById, stageNumber } from './levels';
import { BOSS_NAMES, HERO_NAMES, ITEM_NAMES, KIND_NAMES, PLACES, SKILL_NAMES } from './names';
import { SKILL_LINES } from './skillLines';
import { SLOT_NAMES } from './shop';
import { buildRoom } from './rooms';
import { ITEM_IDS } from './save';
import { FLOOR, BUSH, type KindId, type Room, type Text } from './types';
import { entryOf, gateOf } from './world';

/** The tiles feet can reach from a place. */
function reach(room: Room, x: number, y: number): Set<number> {
  const ok = (c: number, r: number) => c >= 0 && r >= 0 && c < room.w && r < room.h && (room.cells[r * room.w + c] === FLOOR || room.cells[r * room.w + c] === BUSH);
  const seen = new Set<number>();
  const queue = [[Math.floor(x), Math.floor(y)] as const];
  while (queue.length) {
    const [c, r] = queue.pop()!;
    if (!ok(c, r) || seen.has(r * room.w + c)) continue;
    seen.add(r * room.w + c);
    queue.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return seen;
}

/** Words a children's game about washing mud does not use. */
const BANNED = /\b(fight|kill|enemy|enemies|weapon|damage|die|dies|dead|attack|shoot|gun|luptă|lupta|ucide|inamic|dușman|armă|arma|moare|atac|împușc)/i;

describe('splash trail: the path', () => {
  it('has ten places of eight trails, each ending with its big one', () => {
    expect(LEVELS.length).toBe(80);
    expect(UNITS.length).toBe(10);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(80);
    LEVELS.forEach((l, i) => {
      expect(l.id).toBe(`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`);
      expect(l.stage).toBe(i + 1);
      expect(!!l.boss).toBe(i % 8 === 7);
      expect(l.rooms.length).toBeGreaterThanOrEqual(i < 8 ? 2 : 4);
      expect(l.rooms.length).toBeLessThanOrEqual(6);
      expect(l.rooms.at(-1)!.boss).toBe(l.boss ? l.place : -1);
      expect(l.par).toBeGreaterThanOrEqual(60);
    });
    expect(levelById('u3-8')?.title).toEqual(BOSS_NAMES[2]);
    expect(stageNumber('u2-1')).toBe(9);
    expect(stageNumber('nope')).toBe(0);
  });

  it('grows harder along the way, never in a jump', () => {
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i]!.hpK).toBeGreaterThan(LEVELS[i - 1]!.hpK);
      expect(LEVELS[i]!.hpK / LEVELS[i - 1]!.hpK).toBeLessThan(1.05);
      expect(LEVELS[i]!.paceK).toBeGreaterThanOrEqual(LEVELS[i - 1]!.paceK);
    }
  });

  it('brings the Mudlings one at a time, each met alone first and named on its trail', () => {
    const met = new Set<KindId>();
    for (const l of LEVELS) {
      const fresh = l.kinds.filter((k) => !met.has(k));
      expect(fresh.length, l.id).toBeLessThanOrEqual(1);
      if (l.stage > 8 && fresh.length) {
        expect(l.fresh).toBe(fresh[0]);
        expect(l.title).toEqual(KIND_NAMES[fresh[0]!]);
        expect(l.tip).toEqual(KIND_TIPS[fresh[0]!]);
        expect(l.rooms[0]!.cast).toEqual([fresh[0]]);
      }
      fresh.forEach((k) => met.add(k));
      // nobody waits in a room before the trail that brings it
      const cfg = configFromLevel(l);
      for (let i = 0; i < l.rooms.length; i++) for (const sp of buildRoom(cfg, i).spawns) if (sp.boss < 0) expect(met.has(sp.kind), `${l.id} ${sp.kind}`).toBe(true);
    }
    expect(met.size).toBe(PLACE_KINDS.flat().length);
    expect(met.size).toBeGreaterThanOrEqual(18);
    expect(BOSSES.length).toBe(10);
  });

  it('the first place teaches one thing a trail, and the bar comes with the fourth', () => {
    const first = LEVELS.slice(0, 8);
    for (const l of first) { expect(l.tip?.ro.length).toBeGreaterThan(20); expect(l.rooms.every((r) => r.boss >= 0 || r.cast)).toBe(true); }
    expect(first[0]!.kinds).toEqual(['pic']);
    expect(configFromLevel(first[2]!).skills).toBe(false);
    expect(configFromLevel(first[3]!).skills).toBe(true);
    expect(first[4]!.rooms.some((r) => r.pick === 'heart')).toBe(true);
    // from the second place on, a heart lies in the room before each big one's
    for (const l of LEVELS.filter((d) => d.boss && d.unit > 1)) expect(l.rooms[l.rooms.length - 2]!.pick, l.id).toBe('heart');
  });

  it('every room has a way from the way in to the gate and to everyone who waits in it', () => {
    for (const l of LEVELS) {
      const cfg = configFromLevel(l);
      for (let i = 0; i < l.rooms.length; i++) {
        const b = buildRoom(cfg, i);
        const at = entryOf(b.room);
        const ok = reach(b.room, at.x, at.y);
        const g = gateOf(b.room);
        expect(ok.has(Math.floor(g.y) * b.room.w + Math.floor(g.x)), `${l.id} room ${i} gate`).toBe(true);
        expect(b.spawns.length, `${l.id} room ${i}`).toBeGreaterThan(0);
        for (const sp of b.spawns) {
          expect(ok.has(Math.floor(sp.y) * b.room.w + Math.floor(sp.x)), `${l.id} room ${i} ${sp.kind}`).toBe(true);
          // nobody rises next to the way in
          expect(Math.hypot(sp.x - at.x, sp.y - at.y)).toBeGreaterThan(3);
        }
        if (b.pick) expect(ok.has(Math.floor(b.pick.y) * b.room.w + Math.floor(b.pick.x))).toBe(true);
      }
    }
  });

  it('gives every trail that brings no new Mudling an idea of its own: its few Mudlings, all of them there, and rooms that are not the last trail’s again', () => {
    const grounds = (l: (typeof LEVELS)[number]) => l.rooms.slice(0, -1).map((r) => r.tpl);
    const practice = LEVELS.filter((l) => l.unit > 1 && !l.boss && !l.fresh);
    expect(practice).toHaveLength(47);
    const ideas = new Set<string>();
    for (const l of practice) {
      const before = LEVELS[l.stage - 2]!;
      // how many rooms in a row are the same grounds in the same order as in the trail before
      const [a, b] = [grounds(before), grounds(l)];
      let run = 0;
      for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) { let n = 0; while (i + n < a.length && j + n < b.length && a[i + n] === b[j + n]) n++; run = Math.max(run, n); }
      expect(run, `${l.id} after ${before.id}`).toBeLessThanOrEqual(2);
      // (the last of all is where everyone comes together)
      if (l.id === 'u10-7') continue;
      expect(l.cast!.length, l.id).toBeGreaterThanOrEqual(2);
      expect(l.cast!.length, l.id).toBeLessThanOrEqual(3);
      ideas.add([[...l.cast!].sort().join('+'), l.rooms[0]!.own ?? '', l.rooms.some((r) => r.gifts)].join(' '));
      for (const shape of [false, true, 'low'] as const) {
        const seen = new Set(l.rooms.flatMap((_, i) => buildRoom(configFromLevel(l, undefined, undefined, shape), i).spawns.map((sp) => sp.kind)));
        // everyone the start panel names is there; who fills up the last of a room's measure is the plainest one
        for (const k of l.cast!) expect(seen.has(k), `${l.id} ${k}`).toBe(true);
        for (const k of seen) expect(l.cast!.includes(k) || k === 'pic', `${l.id} ${k}`).toBe(true);
      }
    }
    expect(ideas.size).toBe(46);
  });

  it('a quiet room has a gift to each side that feet can reach, and patches lie on open ground, in every shape', () => {
    let quiet = 0;
    for (const l of LEVELS) for (const shape of [false, true, 'low'] as const) l.rooms.forEach((plan, i) => {
      const b = buildRoom(configFromLevel(l, undefined, undefined, shape), i);
      expect(b.gifts.length).toBe(plan.gifts ? 2 : 0);
      expect(b.patches.length > 0, `${l.id} room ${i}`).toBe(plan.own === 'water' || plan.own === 'mud');
      const at = entryOf(b.room);
      const ok = reach(b.room, at.x, at.y);
      for (const p of [...b.gifts, ...b.patches]) expect(ok.has(Math.floor(p.y) * b.room.w + Math.floor(p.x)), `${l.id} room ${i}`).toBe(true);
      if (!plan.gifts) return;
      quiet++;
      expect(b.pick).toBeNull();
      expect(b.spawns.map((sp) => sp.kind)).toEqual(['pic']);
      expect(Math.hypot(b.gifts[0]!.x - b.gifts[1]!.x, b.gifts[0]!.y - b.gifts[1]!.y)).toBeGreaterThan(5);
    });
    expect(quiet).toBeGreaterThan(20);
  });

  it('builds a trail the same way on every try', () => {
    const cfg = configFromLevel(levelById('u5-3')!);
    expect(JSON.stringify(buildRoom(cfg, 2))).toBe(JSON.stringify(buildRoom(configFromLevel(levelById('u5-3')!), 2)));
  });
});

describe('splash trail: the words', () => {
  const texts: Array<[string, Text]> = [
    ...LEVELS.flatMap((l): Array<[string, Text]> => [[l.id, l.title], ...(l.tip ? [[`${l.id} tip`, l.tip] as [string, Text]] : [])]),
    ...UNITS.flatMap((u): Array<[string, Text]> => [[`unit ${u.unit}`, u.title], [`unit ${u.unit} about`, u.about]]),
    ...KIND_IDS.map((k): [string, Text] => [k, KIND_NAMES[k]]),
    ...SKILL_IDS.flatMap((k): Array<[string, Text]> => [[k, SKILL_NAMES[k]], [`${k} line`, SKILL_LINES[k]]]),
    ...ITEM_IDS.map((k): [string, Text] => [k, ITEM_NAMES[k]]),
    ...BOSS_NAMES.map((t, i): [string, Text] => [`boss ${i}`, t]),
    ...Object.entries(HERO_NAMES), ...Object.entries(SLOT_NAMES),
  ];

  it('names everything in both languages, with nothing a washing game should not say', () => {
    for (const [key, t] of texts) {
      expect(t.ro.trim().length, key).toBeGreaterThan(1);
      expect(t.en.trim().length, key).toBeGreaterThan(1);
      expect(BANNED.test(t.ro), `${key}: ${t.ro}`).toBe(false);
      expect(BANNED.test(t.en), `${key}: ${t.en}`).toBe(false);
      // (cedilla forms are not Romanian letters)
      expect(/[şţŞŢ]/.test(t.ro), key).toBe(false);
    }
    expect(PLACES.length).toBe(10);
  });

  it('gives every trail its own name and every Mudling, skill and piece of gear its own too', () => {
    for (const list of [LEVELS.map((l) => l.title), KIND_IDS.map((k) => KIND_NAMES[k]), SKILL_IDS.map((k) => SKILL_NAMES[k]), ITEM_IDS.map((k) => ITEM_NAMES[k])]) {
      expect(new Set(list.map((t) => t.ro)).size).toBe(list.length);
      expect(new Set(list.map((t) => t.en)).size).toBe(list.length);
    }
  });

  it('has at least 24 skills in three tiers, and tables that hold together', () => {
    expect(SKILL_IDS.length).toBeGreaterThanOrEqual(24);
    for (const tier of [0, 1, 2]) expect(SKILL_IDS.filter((id) => SKILLS[id].tier === tier).length).toBeGreaterThan(3);
    for (const k of KIND_IDS) { expect(KINDS[k].hp).toBeGreaterThan(0); expect(KINDS[k].moves.every((m) => m.wind >= 36)).toBe(true); }
    for (const b of BOSSES) { expect(b.moves.length).toBeGreaterThanOrEqual(2); expect(b.moves.every((m) => m.wind >= 40)).toBe(true); }
  });
});
