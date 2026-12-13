import type { Emitted, Evaluation, Step } from '@/engine-kit/types';
import type { SilConfig } from '../schema';
import { built, letters, pieces, rightChoice, slotCount, syllableGaps } from './task';
import type { SilAction, SilEvent, SilState } from './types';

type Ev = Emitted<SilState, SilEvent>;
type Out = Step<SilState, SilEvent>;
const none = (state: SilState): Out => ({ state, events: [] });

export function init(config: SilConfig): SilState {
  return { status: 'playing', placed: Array.from({ length: slotCount(config) }, () => null), found: [], mark: null, cuts: [], chosen: null };
}

/** The ending: Ilinca reads the word, says it, and nibbles its picture. */
function win(state: SilState, syllables: string[], word: string, picture: number, events: Ev[]): SilState {
  const won: SilState = { ...state, mark: null, status: 'won' };
  events.push({ type: 'sil/read', syllables, upto: syllables.length - 1, ok: true });
  events.push({ type: 'sil/word', word });
  events.push({ type: 'sil/nibble', picture, show: won });
  return won;
}

// ------------------------------------------------------------------ count, first (ages 3–6, always live)
function choose(state: SilState, index: number, config: SilConfig): Out {
  const t = config.task;
  if (t.mode !== 'count' && t.mode !== 'first') return none(state);
  const n = t.mode === 'count' ? t.choices.length : t.options.length;
  if (!Number.isInteger(index) || index < 0 || index >= n) return none(state);
  const events: Ev[] = [];
  if (index !== rightChoice(config)) {
    events.push({ type: 'sil/choose', index, ok: false });
    // No voice says „greșit”: Ilinca claps the word (or the syllable) again, slowly, for the child to count along.
    events.push({ type: 'feedback/notice', reason: 'not-yet', voice: t.mode === 'count' ? 'sil.clap' : 'sil.not-yet' });
    events.push({ type: 'sil/clap', syllables: t.mode === 'count' ? [...t.word.syllables] : [t.syllable], slow: true });
    return { state, events, counts: { moves: 1 } };
  }
  const w = t.mode === 'count' ? t.word : t.options[index]!;
  const grown: SilState = { ...state, chosen: index };
  events.push({ type: 'sil/choose', index, ok: true });
  events.push({ type: 'sil/grow', syllables: [...w.syllables], show: grown });
  return { state: win(grown, [...w.syllables], w.id, t.mode === 'count' ? 0 : index, events), events, counts: { moves: 1 } };
}

// ------------------------------------------------------------------ build (ages 7–10)
function place(state: SilState, tile: number, at: number, config: SilConfig): Out {
  const t = config.task;
  if (t.mode !== 'build') return none(state);
  if (!Number.isInteger(tile) || tile < 0 || tile >= t.tray.length || state.placed.includes(tile)) return none(state);
  if (!Number.isInteger(at) || at < 0 || at >= state.placed.length) return none(state);
  const events: Ev[] = [];
  let base: SilState = { ...state, mark: null };
  const old = base.placed[at];
  if (old !== null && old !== undefined) {
    base = { ...base, placed: base.placed.map((x, i) => (i === at ? null : x)) };
    events.push({ type: 'sil/slide-back', tile: old, at, wrong: false, show: base });
  }
  const next: SilState = { ...base, placed: base.placed.map((x, i) => (i === at ? tile : x)) };
  if (t.checking === 'on-request') {
    events.push({ type: 'sil/place', tile, at, ok: null, show: next });
    return { state: next, events, counts: { moves: 1 } };
  }
  const target = t.words[0]!;
  const ok = t.tray[tile] === target.syllables[at];
  events.push({ type: 'sil/place', tile, at, ok, show: next });
  if (!ok) {
    events.push({ type: 'sil/slide-back', tile, at, wrong: true, show: base });
    events.push({ type: 'feedback/notice', reason: 'not-yet', voice: 'sil.not-yet' });
    return { state: base, events, counts: { moves: 1 } };
  }
  const now = built(next, config);
  if (now.every((s, i) => s === target.syllables[i])) {
    return { state: win({ ...next, found: [0] }, [...target.syllables], target.id, 0, events), events, counts: { moves: 1 } };
  }
  events.push({ type: 'feedback/partial', found: now.filter((s, i) => s === target.syllables[i]).length, of: target.syllables.length });
  return { state: next, events, counts: { moves: 1 } };
}

function clear(state: SilState, at: number, config: SilConfig): Out {
  if (config.task.mode !== 'build' || at < 0 || at >= state.placed.length) return none(state);
  const tile = state.placed[at];
  if (tile === null || tile === undefined) return none(state);
  const next: SilState = { ...state, mark: null, placed: state.placed.map((x, i) => (i === at ? null : x)) };
  return { state: next, events: [{ type: 'sil/slide-back', tile, at, wrong: false, show: next }], counts: { moves: 1 } };
}

/** How many leading syllables two words share. */
const prefix = (a: ReadonlyArray<string | null>, b: readonly string[]) => {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
};

/** „Citește!” in `build`: a new word is found (or the level won), a word made before is said again, or Ilinca stops. */
function readBuild(state: SilState, config: SilConfig): Out {
  const t = config.task;
  if (t.mode !== 'build' || t.checking !== 'on-request') return none(state);
  const syl = built(state, config);
  const empty = syl.flatMap((s, i) => (s === null ? [i] : []));
  if (empty.length) {
    return { state, events: [{ type: 'sil/empty', slots: empty }, { type: 'feedback/notice', reason: 'empty', voice: 'sil.empty' }] };
  }
  const read = syl as string[];
  const events: Ev[] = [];
  const w = t.words.findIndex((x) => prefix(read, x.syllables) === x.syllables.length);
  const emptied: SilState = { ...state, mark: null, placed: state.placed.map(() => null) };
  const tiles = state.placed.filter((x): x is number => x !== null);
  if (w >= 0 && state.found.includes(w)) {
    events.push({ type: 'sil/read', syllables: read, upto: read.length - 1, ok: true });
    events.push({ type: 'sil/word', word: t.words[w]!.id });
    events.push({ type: 'feedback/notice', reason: 'again', voice: 'sil.found.again' });
    events.push({ type: 'sil/return', tiles, show: emptied });
    return { state: emptied, events, counts: { runs: 1 } };
  }
  if (w >= 0) {
    const found = [...state.found, w];
    if (found.length === t.words.length) {
      return { state: win({ ...state, found }, read, t.words[w]!.id, w, events), events, counts: { runs: 1 } };
    }
    events.push({ type: 'sil/read', syllables: read, upto: read.length - 1, ok: true });
    events.push({ type: 'sil/word', word: t.words[w]!.id });
    const next: SilState = { ...emptied, found };
    events.push({ type: 'sil/found', word: w, show: { ...state, found } });
    events.push({ type: 'sil/return', tiles, show: next });
    events.push({ type: 'feedback/partial', found: found.length, of: t.words.length });
    return { state: next, events, counts: { runs: 1 } };
  }
  // Not a word yet: stop at the first syllable that differs from the closest word still to make.
  const todo = t.words.filter((_, i) => !state.found.includes(i));
  const at = Math.min(read.length - 1, Math.max(...todo.map((x) => prefix(read, x.syllables))));
  const next: SilState = { ...state, mark: at };
  events.push({ type: 'sil/read', syllables: read, upto: at, ok: false });
  events.push({ type: 'sil/wiggle', at, show: next });
  events.push({ type: 'feedback/retry', reason: 'not-yet', voice: 'sil.not-yet' });
  return { state: next, events, counts: { runs: 1 } };
}

// ------------------------------------------------------------------ split (grades 1–2)
function cut(state: SilState, gap: number, config: SilConfig): Out {
  const t = config.task;
  if (t.mode !== 'split' || !Number.isInteger(gap) || gap < 0 || gap >= letters(t.word).length - 1) return none(state);
  const on = !state.cuts.includes(gap);
  const next: SilState = { ...state, mark: null, cuts: on ? [...state.cuts, gap].sort((a, b) => a - b) : state.cuts.filter((g) => g !== gap) };
  return { state: next, events: [{ type: 'sil/cut', gap, on, show: next }], counts: { moves: 1 } };
}

function readSplit(state: SilState, config: SilConfig): Out {
  const t = config.task;
  if (t.mode !== 'split') return none(state);
  if (!state.cuts.length) return { state, events: [{ type: 'feedback/notice', reason: 'cut', voice: 'sil.cut' }] };
  const right = syllableGaps(t.word);
  const ps = pieces(t.word, state.cuts);
  const events: Ev[] = [];
  const n = letters(t.word).length;
  let wrong = -1;
  for (let g = 0; g < n - 1 && wrong < 0; g++) if (state.cuts.includes(g) !== right.includes(g)) wrong = g;
  if (wrong < 0) return { state: win(state, ps, t.word.id, 0, events), events, counts: { runs: 1 } };
  // Ilinca reads the pieces up to the one holding the letter before the wrong gap.
  const upto = state.cuts.filter((g) => g < wrong).length;
  const next: SilState = { ...state, mark: wrong };
  events.push({ type: 'sil/read', syllables: ps, upto, ok: false });
  events.push({ type: 'sil/gap-miss', gap: wrong, show: next });
  events.push({ type: 'feedback/retry', reason: 'not-yet', voice: 'sil.not-yet' });
  return { state: next, events, counts: { runs: 1 } };
}

export function reduce(state: SilState, action: SilAction, config: SilConfig): Out {
  if (state.status !== 'playing') return none(state);
  switch (action.type) {
    case 'choose': return choose(state, action.index, config);
    case 'place': return place(state, action.tile, action.at, config);
    case 'clear': return clear(state, action.at, config);
    case 'read': return config.task.mode === 'split' ? readSplit(state, config) : readBuild(state, config);
    case 'cut': return cut(state, action.gap, config);
    default: return none(state);
  }
}

export function evaluate(state: SilState, config: SilConfig): Evaluation {
  const t = config.task;
  if (state.status === 'won') return { solved: true, progress: 1 };
  if (t.mode !== 'build') return { solved: false, progress: 0 };
  return { solved: false, progress: state.found.length / t.words.length };
}
