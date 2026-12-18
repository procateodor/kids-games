import type { LevelEnvelope } from '@/engine-kit/types';
import logic, { helpOf, HELP_VOICE, inferPeriod, mirrorOf, notYetVoice } from '../logic';
import { describe as describeState } from '../logic/describe';
import { lint } from '../logic/lint';
import type { ModAction, ModState } from '../logic/types';
import type { ModConfig } from '../schema';

/* D-120: the three twists, the mirror necklace, the two rhythms (`layers`) and the broken necklace (several decoys). */
const types = (s: { events: Array<{ type: string }> }) => s.events.map((e) => e.type);
const run = (c: ModConfig, actions: ModAction[], from?: ModState) => {
  let s = from ?? logic.init(c);
  for (const a of actions) s = logic.reduce(s, a, c).state;
  return s;
};
const env = (ageBand: '3-6' | '7-10') => ({ ageBand, hints: [] }) as unknown as LevelEnvelope;
const has = (c: ModConfig, text: string, level?: LevelEnvelope) => expect(lint(c, level).join('\n')).toContain(text);

// R W B | B W R: the last bead mirrors the first
const mirror = (o: Partial<ModConfig> = {}): ModConfig => ({
  theme: 'orchard', sequence: ['circle-red', 'circle-white', 'circle-blue', 'circle-blue', 'circle-white', 'circle-red'],
  hidden: [5], decoys: [], tray: ['circle-red', 'circle-white'], rule: 'mirror', unitHint: 'none', checking: 'live', ...o,
});
// shapes every 2 (circle, square), colours every 3 (red, yellow, blue); no period-6 unit is visible for 5 and 11
const SEQ = ['circle-red', 'square-yellow', 'circle-blue', 'square-red', 'circle-yellow', 'square-blue',
  'circle-red', 'square-yellow', 'circle-blue', 'square-red', 'circle-yellow', 'square-blue'];
const layers = (o: Partial<ModConfig> = {}): ModConfig => ({
  theme: 'orchard', sequence: SEQ, hidden: [5, 7, 10, 11], decoys: [],
  tray: ['square-yellow', 'circle-blue', 'square-blue', 'circle-yellow', 'square-red', 'square-blue'],
  rule: 'layers', unitHint: 'after', checking: 'on-request', ...o,
});
// star, circle, square ×3 with two wrong beads
const broken = (o: Partial<ModConfig> = {}): ModConfig => ({
  theme: 'orchard',
  sequence: ['star-violet', 'circle-green', 'square-yellow', 'star-violet', 'circle-green', 'square-yellow', 'star-violet', 'circle-green', 'square-yellow'],
  hidden: [], decoys: [{ at: 4, shows: 'circle-yellow' }, { at: 8, shows: 'square-green' }], tray: ['square-yellow', 'star-violet', 'circle-green'],
  rule: 'repeat', unitHint: 'none', checking: 'on-request', ...o,
});

describe('the mirror necklace (rule „mirror”)', () => {
  it('a mirror cord is clean; its help is the mirror line, its „not yet” sends the child across', () => {
    expect(lint(mirror(), env('3-6'))).toEqual([]);
    expect(helpOf(mirror())).toEqual({ kind: 'mirror' });
    expect(mirrorOf(mirror(), 1)).toBe(4);
    expect(notYetVoice(mirror())).toBe('mod.not-yet.mirror');
    expect(logic.solve(mirror()).facts).toEqual({ period: null, answers: [{ at: 5, token: 'circle-red', tile: 0 }] });
  });
  it('live: a wrong bead floats back, its mirror partner bounces and the mirror line appears (no rhythm pulse)', () => {
    const step = logic.reduce(logic.init(mirror()), { type: 'place', tile: 1, at: 5 }, mirror());
    expect(types(step)).toEqual(['mod/place', 'mod/slide-back', 'mod/partner', 'mod/unit', 'feedback/notice']);
    expect(step.events[2]).toMatchObject({ at: 5, partner: 0 });
    expect(step.events[3]).toMatchObject({ help: 'mirror', say: false });
    expect(step.events[4]).toMatchObject({ voice: 'mod.not-yet.mirror' });
    expect(step.state).toMatchObject({ unit: true, placed: logic.init(mirror()).placed });
    expect(types(logic.reduce(step.state, { type: 'place', tile: 1, at: 5 }, mirror()))).toEqual(['mod/place', 'mod/slide-back', 'mod/partner', 'feedback/notice']);
    // once drawn, the tied cord does not name it again
    const after = mirror({ unitHint: 'after' });
    const drawn = logic.reduce(logic.init(after), { type: 'place', tile: 1, at: 5 }, after).state;
    expect(types(logic.reduce(drawn, { type: 'place', tile: 0, at: 5 }, after))).toEqual(['mod/place', 'mod/wave', 'mod/tied']);
  });
  it('„before” draws the line from the start; „after” names it once the cord is tied', () => {
    expect(logic.init(mirror({ unitHint: 'before' })).unit).toBe(true);
    const after = mirror({ unitHint: 'after' });
    const step = logic.reduce(logic.init(after), { type: 'place', tile: 0, at: 5 }, after);
    expect(types(step)).toEqual(['mod/place', 'mod/wave', 'mod/unit', 'mod/tied']);
    expect(step.events[2]).toMatchObject({ help: 'mirror', length: 6, say: true });
    expect(logic.audio(after).voice).toContain(HELP_VOICE.mirror);
    expect(logic.audio(after).voice).toContain('mod.not-yet.mirror');
  });
  it('on request: a failed check marks the place, bounces its partner and draws the line once', () => {
    const c = mirror({ hidden: [1, 5], tray: ['circle-red', 'circle-white', 'circle-blue'], checking: 'on-request' });
    const full = run(c, [{ type: 'place', tile: 2, at: 1 }, { type: 'place', tile: 0, at: 5 }]);
    const step = logic.reduce(full, { type: 'tie' }, c);
    expect(types(step)).toEqual(['mod/wave', 'mod/miss', 'mod/partner', 'mod/unit', 'feedback/retry']);
    expect(step.events[2]).toMatchObject({ at: 1, partner: 4 });
    expect(step.events[3]).toMatchObject({ help: 'mirror', say: false });
    expect(types(logic.reduce(step.state, { type: 'tie' }, c))).toEqual(['mod/wave', 'mod/miss', 'mod/partner', 'feedback/retry']);
  });
  it('the check stopping at the centre bead of an odd cord bounces nothing', () => {
    const c: ModConfig = { ...mirror(), sequence: ['circle-red', 'star-yellow', 'circle-red'], hidden: [], decoys: [{ at: 1, shows: 'star-blue' }],
      tray: ['star-yellow', 'circle-red'], checking: 'on-request', unitHint: 'none' };
    expect(types(logic.reduce(logic.init(c), { type: 'tie' }, c))).toEqual(['mod/wave', 'mod/miss', 'mod/unit', 'feedback/retry']);
    expect(lint(c).join()).toContain("position 1 is the mirror's centre");
  });
  it('lint: a mirror cord reads the same both ways and shows every answer’s mirror place; rhythm beads may mirror too', () => {
    has(mirror({ sequence: ['circle-red', 'circle-white', 'circle-blue', 'circle-blue', 'circle-white', 'circle-white'], tray: ['circle-white', 'circle-red'] }), 'reads the same from both ends');
    has(mirror({ hidden: [0, 5], tray: ['circle-red', 'circle-red'] }), 'position 0: its mirror place 5 is not shown');
    has(mirror({ sequence: ['pic-egg', 'pic-chick', 'pic-egg'], hidden: [1, 2], tray: ['pic-chick', 'pic-egg'] }), 'uses the rule „given”');
    const act = mirror({ sequence: ['act-clap', 'act-stomp', 'act-stomp', 'act-clap'], hidden: [3], tray: ['act-clap', 'act-stomp'], checking: 'on-request' });
    expect(lint(act, env('7-10'))).toEqual([]);
  });
});

describe('two rhythms (rule „layers”)', () => {
  it('the shapes and the colours each show their own period; the whole cord shows none that fills 5 and 11', () => {
    const c = layers();
    expect([inferPeriod(c, 'shape'), inferPeriod(c, 'color')]).toEqual([2, 3]);
    expect(helpOf(c)).toEqual({ kind: 'layers', shape: 2, color: 3 });
    expect(lint(c, env('7-10'))).toEqual([]);
    expect(lint({ ...c, rule: 'repeat', unitHint: 'none' }, env('7-10')).join()).toContain('position 5 cannot be inferred');
    expect(logic.solve(c).facts).toMatchObject({ period: null, layers: { shape: 2, color: 3 } });
  });
  it('a failed check draws both frames; a right cord names the two rhythms', () => {
    const c = layers();
    const wrong = run(c, [{ type: 'place', tile: 0, at: 5 }, { type: 'place', tile: 1, at: 7 }, { type: 'place', tile: 3, at: 10 }, { type: 'place', tile: 2, at: 11 }]);
    const step = logic.reduce(wrong, { type: 'tie' }, c);
    expect(types(step)).toEqual(['mod/wave', 'mod/miss', 'mod/unit', 'feedback/retry']);
    expect(step.events[2]).toMatchObject({ help: 'layers', length: 3, say: false });
    for (const a of logic.solve(c).script) expect(logic.reduce(logic.init(c), a, c)).toBeDefined();
    const won = logic.reduce(run(c, logic.solve(c).script.slice(0, -1)), { type: 'tie' }, c);
    expect(types(won)).toEqual(['mod/wave', 'mod/unit', 'mod/tied']);
    expect(won.events[1]).toMatchObject({ help: 'layers', say: true });
    expect(logic.audio(c).voice).toContain('mod.layers');
  });
  it('live: a wrong bead makes the visible beads pulse, as on a repeat cord', () => {
    const c = layers({ checking: 'live', unitHint: 'none' });
    expect(types(logic.reduce(logic.init(c), { type: 'place', tile: 0, at: 5 }, c))).toEqual(['mod/place', 'mod/slide-back', 'mod/rhythm', 'feedback/notice']);
  });
  it('lint: beads only, two different rhythms above one, every shape and colour inferable, enough beads, ages 7–10', () => {
    has(layers(), 'is for ages 7–10', env('3-6'));
    has(layers({ sequence: ['act-clap', 'act-stomp', 'act-clap', 'act-stomp'], hidden: [3], tray: ['act-stomp'] }), 'needs beads');
    has(layers({ sequence: ['circle-red', 'circle-white', 'circle-red', 'circle-white', 'circle-red', 'circle-white'], hidden: [5], tray: ['circle-white'] }), 'need rhythms of their own');
    has(layers({ sequence: ['circle-red', 'square-white', 'triangle-red', 'circle-white', 'square-red', 'triangle-white'], hidden: [2, 5],
      tray: ['triangle-red', 'triangle-white'] }), 'position 2: no visible bead shows its shape (every 3)');
    const off = [...SEQ]; off[11] = 'circle-blue';
    has(layers({ sequence: off, tray: ['square-yellow', 'circle-blue', 'square-blue', 'circle-yellow'] }), 'position 11: the shape rhythm (every 2) gives square, not circle');
    has(layers({ sequence: SEQ.slice(0, 6), hidden: [4, 5], tray: ['circle-yellow', 'square-blue'] }), '4 visible beads; rhythms of 2 and 3 need at least 5');
    has(layers({ hidden: [1, 5, 7, 10, 11], tray: ['square-yellow', 'square-blue', 'square-yellow', 'circle-yellow', 'square-blue'], unitHint: 'before' }), 'the first unit of each rhythm must be visible');
    // red, red, white: no colour period below the cord's length
    has(layers({ sequence: ['circle-red', 'square-red', 'circle-white'], hidden: [], tray: ['circle-red', 'circle-red'] }), 'no shape rhythm or no colour rhythm');
    expect(helpOf(layers({ sequence: ['circle-red', 'square-red', 'circle-white'], hidden: [] }))).toBeNull();
  });
});

describe('the broken necklace (several decoys)', () => {
  const c = broken();
  it('is clean, and the counter of wrong beads goes down as each one falls', () => {
    expect(lint(c, env('7-10'))).toEqual([]);
    const s0 = logic.init(c);
    expect(describeState(s0, c, 'ro')).toMatch(/2 mărgele sunt greșite\.$/);
    expect(describeState(s0, c, 'en')).toMatch(/2 beads are wrong\.$/);
    const one = logic.reduce(s0, { type: 'clear', at: 4 }, c);
    expect(one.events[1]).toMatchObject({ reason: 'wrong-found', voice: 'mod.wrong-found.more' });
    expect(describeState(one.state, c, 'ro')).toMatch(/O mărgea e greșită\. Mai e un loc gol\.$/);
    expect(describeState(one.state, c, 'en')).toMatch(/One bead is wrong\. One place is still empty\.$/);
    const two = logic.reduce(one.state, { type: 'clear', at: 8 }, c);
    expect(two.events[1]).toMatchObject({ voice: 'mod.wrong-found' });
    expect(two.events[2]).toMatchObject({ type: 'feedback/partial', found: 0, of: 2 });
    expect(run(c, logic.solve(c).script).status).toBe('won');
  });
  it('declares the line for „one more”; the check stops at the first wrong bead still on the cord', () => {
    expect(logic.audio(c).voice).toEqual(expect.arrayContaining(['mod.wrong-found', 'mod.fits', 'mod.wrong-found.more']));
    expect(logic.audio({ ...c, decoys: c.decoys.slice(0, 1), hidden: [8] }).voice).not.toContain('mod.wrong-found.more');
    expect(logic.reduce(logic.init(c), { type: 'tie' }, c).state.mark).toBe(4);
    expect(logic.reduce(run(c, [{ type: 'clear', at: 4 }]), { type: 'tie' }, c).events[0]).toMatchObject({ type: 'mod/empty', slots: [4] });
  });
  it('lint: up to three, each wrong bead inferable from the beads left', () => {
    has(broken({ decoys: [{ at: 1, shows: 'circle-yellow' }, { at: 4, shows: 'circle-yellow' }, { at: 7, shows: 'circle-red' }] }), 'position 1 cannot be inferred');
    expect(lint(broken({ decoys: [{ at: 1, shows: 'circle-yellow' }, { at: 5, shows: 'square-red' }, { at: 6, shows: 'star-red' }] }), env('7-10'))).toEqual([]);
  });
});

describe('the help, rule by rule', () => {
  it('none for „given” levels or when the beads show no rhythm; the repeat unit otherwise', () => {
    expect(helpOf({ ...mirror(), rule: 'given' })).toBeNull();
    expect(helpOf({ ...mirror(), rule: 'repeat', sequence: ['circle-red', 'circle-white', 'circle-blue'], hidden: [1] })).toBeNull();
    expect(helpOf(broken())).toEqual({ kind: 'repeat', length: 3 });
    expect(HELP_VOICE).toEqual({ repeat: 'mod.unit', mirror: 'mod.mirror', layers: 'mod.layers' });
  });
});
