import { describe, expect, it } from 'vitest';
import { rand } from './kit/rng';
import { starsFor, type GameOutcome } from './kit/types';
import { GAMES } from './registry';
import { LEX, configOf as wordsConfig } from './words/dev/testing';

/*
 * The stars of a level won and the rules the result's card reads (`outcome.kept`), over every game: the bot plays
 * levels from the first to the last, well and carelessly, and each win has one star and one more for each rule kept.
 * The Tournament has the one exception: a match the referee called is one star, whatever else was kept.
 */

interface State { status: 'playing' | 'won' | 'lost'; out?: { cause: string } | null }
type Fn = (...a: unknown[]) => unknown;
interface Level { id: string; questions?: number; rival?: { stats: unknown; look: unknown } }
type Mod = Record<string, unknown>;
interface Engine { game: Mod; bot: Mod; levels: Mod; config: Mod; scoring: Mod; f(name: string): Fn }
/** One step of a player: `slip()` is true now and then for a careless one. */
type Hand = (e: Engine, s: State, slip: () => boolean, n: number) => void;

const files = import.meta.glob<Mod>('./*/engine/{game,bot,levels,config,scoring}.ts');
const DIR: Record<string, string> = {
  sarpele: 'snake', autostrada: 'highway', racheta: 'rocket', dealuri: 'hills', bolidul: 'jet', norisor: 'cloud', perechile: 'pairs', goana: 'runner',
  peticele: 'blocks', cosurile: 'sort', zidul: 'bricks', cartitele: 'moles', culesul: 'catch', livada: 'match', turnul: 'stack', bulele: 'bubbles',
  baia: 'care', camara: 'tidy', istetii: 'quiz', paznicii: 'guardians', turnirul: 'arena', stropii: 'splash', eroii: 'heroes', catesunt: 'howmany', bucatele: 'pieces', trosc: 'snap', cuvintel: 'words',
};

async function engine(dir: string): Promise<Engine> {
  const get = async (name: string) => (await files[`./${dir}/engine/${name}.ts`]?.()) ?? {};
  const e = { game: await get('game'), bot: await get('bot'), levels: await get('levels'), config: await get('config'), scoring: await get('scoring') };
  return { ...e, f: (name) => (e.game[name] ?? e.bot[name] ?? e.config[name] ?? e.levels[name]) as Fn };
}

/** A game whose bot moves the state itself; a careless player lets the moment pass. */
const byBot: Hand = (e, s, slip) => { if (!slip()) e.f('botMove')(s); };
const thrusters = (read: string): Hand => (e, s, slip) => { if (slip()) return; const t = e.f(read)(s) as { left: boolean; right: boolean }; e.f('setThrust')(s, t.left, t.right); };
const minds = new WeakMap<object, unknown>();
/** What a bot has in mind of a run, kept beside it. */
const mindOf = (e: Engine, s: State): unknown => { if (!minds.has(s)) minds.set(s, e.f('newMind')()); return minds.get(s); };
const HANDS: Record<string, Hand> = {
  snake: (e, s, slip) => { if (!slip()) e.f('queueTurn')(s, e.f('botDirection')(s)); },
  highway: (e, s, slip) => { const d = slip() ? 0 : e.f('botSteer')(s); if (d) e.f('steer')(s, d); },
  cloud: (e, s, slip) => { if (!slip() && e.f('botPuff')(s)) e.f('puff')(s); },
  runner: (e, s, slip) => { if (!slip()) for (const a of e.f('botActs')(s, []) as unknown[]) e.f('act')(s, a); },
  rocket: thrusters('botFly'),
  jet: thrusters('botThrust'),
  hills: (e, s, slip) => { e.f('setPedal')(s, slip() ? 0 : e.f('botDrive')(s)); },
  blocks: (e, s, slip) => {
    // (a careless gardener plants wherever there is room)
    const any = slip() && [0, 1, 2].some((slot) => Array.from({ length: 64 }, (_, i) => i).some((i) => (e.f('place')(s, slot, i % 8, i >> 3) as unknown[]).length > 0));
    const m = any || s.status !== 'playing' ? null : e.f('botMove')(s) as { slot: number; x: number; y: number } | null;
    if (m) e.f('place')(s, m.slot, m.x, m.y);
  },
  pairs: (e, s, slip, n) => {
    if (n % 40) return;
    const shut = (s as unknown as { cards: { id: number }[] }).cards;
    const id = slip() ? shut[(n / 40 * 7) % shut.length]!.id : e.f('botTurn')(s);
    if (id !== null) e.f('turn')(s, id);
  },
  sort: (e, s, slip, n) => {
    if (n % 30) return;
    const baskets = (s as unknown as { baskets: unknown[] }).baskets.length;
    const b = slip() ? (n / 30 * 5) % baskets : e.f('botPress')(s);
    if (b !== null) e.f('press')(s, b);
  },
  quiz: (e, s, slip, n) => {
    const q = s as unknown as { phase: string; since: number; left: string[] };
    if (q.phase === 'ask' && q.since === 20 && slip()) {
      if (n % 2 && q.left[0]) e.f('lifeline')(s, q.left[0]);
      else e.f('answer')(s, ((e.f('current')(s) as { right: number }).right + 1) % 4);
    } else e.f('botMove')(s);
  },
  heroes: (e, s, slip) => { e.f(slip() ? 'carelessMove' : 'botMove')(s); },
  howmany: (e, s, slip) => { e.f('botMove')(s, slip()); },
  pieces: (e, s, slip) => { e.f('botMove')(s, slip()); },
  // (a lapse leaves the hand where it was, still pulling)
  snap: (e, s, slip) => { const mind = mindOf(e, s); if (!slip()) e.f('botMove')(s, mind); },
  // (a lapse is a line through the first three letters, whatever they make)
  words: (e, s, slip, n) => {
    if (!slip()) { e.f('botMove')(s, mindOf(e, s)); return; }
    if (n % 50) return;
    e.f('clear')(s);
    for (const a of (s as unknown as { stones: { id: number }[] }).stones.slice(0, 3)) e.f('reach')(s, a.id);
    e.f('submit')(s);
  },
};

/** The configuration of a level, as each game makes it. */
function configOf(dir: string, e: Engine, level: Level, seed: number): unknown {
  const make = e.f('configFromLevel');
  if (dir === 'quiz') return make(level, Array.from({ length: level.questions! }, (_, i) => ({ key: `q${i}`, idea: 'test', text: `${i}?`, options: ['a', 'b', 'c', 'd'], right: i % 4, why: '.' })), seed);
  if (dir === 'arena') return make(level, { stats: level.rival!.stats, look: level.rival!.look }, seed);
  if (dir === 'words') return wordsConfig(level.id, 'ro', seed);
  return dir === 'pairs' ? make(level, seed) : make(level);
}

/** A player's lapses: none, short ones, long ones. */
const CARE = [0, 0.02, 0.05];
const LONGEST = 60_000;
const seen = new Set<string>();

describe('the stars of a level won are one, and one for each rule kept', () => {
  it.each(GAMES.map((g) => [DIR[g.id]!, g.id] as const))('%s', { timeout: 60_000 }, async (dir) => {
    const e = await engine(dir);
    const levels = e.levels.LEVELS as Level[];
    let wins = 0;
    for (const at of [0, 3, Math.floor(levels.length / 3), Math.floor(levels.length / 2)]) {
      for (const [k, lapse] of CARE.entries()) {
        const s = e.f('createGame')(configOf(dir, e, levels[at]!, k + 1), ...(dir === 'words' ? [LEX.ro] : [])) as State;
        const own = e.bot.makeBot as (() => (s: State) => void) | undefined;
        const mover = own?.();
        const hand: Hand = mover ? (_, st, slip) => { if (!slip()) mover(st); } : HANDS[dir] ?? byBot;
        const dice = { rng: at * 31 + k + 1 };
        let away = 0;
        const slip = () => { if (away > 0) away--; else if (rand(dice) < lapse) away = Math.floor(rand(dice) * 40 * k); return away > 0; };
        for (let n = 0; n < LONGEST && s.status === 'playing'; n++) { hand(e, s, slip, n); e.f(e.game.tick ? 'tick' : 'advance')(s); }
        const o = (e.scoring.outcomeOf as Fn)(s) as GameOutcome;
        if (!o.won) { expect(o.kept, `${levels[at]!.id} not won`).toBeUndefined(); continue; }
        wins++;
        expect(o.kept).toHaveLength(2);
        // the referee's call: one star, and the rule of the turns is one the card can name
        if (dir === 'arena' && s.out?.cause === 'call') { expect([o.stars, o.kept![1]]).toEqual([1, false]); continue; }
        expect(o.stars, `${levels[at]!.id} ${String(o.kept)}`).toBe(1 + o.kept!.filter(Boolean).length);
        expect(starsFor(o.kept!)).toBe(o.stars);
        // rule three of these two is a stricter rule two: it is never kept alone
        if (dir === 'pairs' || dir === 'sort') expect(o.kept![0] || !o.kept![1]).toBe(true);
        seen.add(String(o.kept));
      }
    }
    expect(wins).toBeGreaterThanOrEqual(4);
  });

  // (since the pars were set from children's runs, a clean run that misses only its score no longer comes by chance)
  it.each(['bubbles', 'catch', 'moles', 'tidy'])('%s: a clean run short of its score has two stars, and the card can say which rule was missed', async (dir) => {
    const e = await engine(dir);
    const cfg = configOf(dir, e, (e.levels.LEVELS as Level[])[0]!, 1) as { par: { score: number } };
    const s = e.f('createGame')({ ...cfg, par: { ...cfg.par, score: 1e9 } }) as State;
    for (let n = 0; n < LONGEST && s.status === 'playing'; n++) { (HANDS[dir] ?? byBot)(e, s, () => false, n); e.f(e.game.tick ? 'tick' : 'advance')(s); }
    const o = (e.scoring.outcomeOf as Fn)(s) as GameOutcome;
    expect([o.won, o.stars, String(o.kept)]).toEqual([true, 2, 'false,true']);
    seen.add(String(o.kept));
  });

  it('every mix of rules kept and missed came up', () => { expect([...seen].sort()).toEqual(['false,false', 'false,true', 'true,false', 'true,true']); });
});
