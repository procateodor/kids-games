import type { Emitted, Step } from '@/engine-kit/types';
import type { ModConfig } from '../schema';
import { answerPositions, helpOf, mirrorOf, type Help } from './tokens';
import type { ModAction, ModEvent, ModState } from './types';

type Ev = Emitted<ModState, ModEvent>;
/** „Not yet” in the cord's own words: picture stories (mod-07, mod-14) speak of pictures, not beads; mirror cords
 *  (D-120) send the child to the other side. */
export const notYetVoice = (config: ModConfig) => {
  if (config.sequence[0]?.startsWith('pic-')) return 'mod.not-yet.picture';
  return config.rule === 'mirror' ? 'mod.not-yet.mirror' : 'mod.not-yet';
};
const none = (state: ModState): Step<ModState, ModEvent> => ({ state, events: [] });

export function init(config: ModConfig): ModState {
  return {
    placed: config.sequence.map(() => null),
    decoys: config.decoys.map((d) => d.at),
    mark: null,
    unit: config.unitHint === 'before' && helpOf(config) !== null,
    status: 'playing',
  };
}

/** Whether the child may put a tile at `at`: a hidden place, or a decoy's place. */
export const editableAt = (config: ModConfig, at: number) => config.hidden.includes(at) || config.decoys.some((d) => d.at === at);

/** What the cord shows at `at`: a tile's token, a decoy's wrong token, the given token, or null (empty). */
export function shownAt(state: ModState, config: ModConfig, at: number): string | null {
  const tile = state.placed[at];
  if (tile !== null && tile !== undefined) return config.tray[tile]!;
  if (state.decoys.includes(at)) return config.decoys.find((d) => d.at === at)!.shows;
  return editableAt(config, at) ? null : config.sequence[at]!;
}

/** Answers in place: positions whose shown token is right, out of every position the child changes. */
export function correctCount(state: ModState, config: ModConfig): { found: number; of: number } {
  const ps = answerPositions(config);
  return { found: ps.filter((p) => shownAt(state, config, p) === config.sequence[p]).length, of: ps.length };
}

/** The first position the cord is wrong at (a wrong tile or a decoy), or null; empty places count as wrong. */
export function firstWrong(state: ModState, config: ModConfig): number | null {
  for (let i = 0; i < config.sequence.length; i++) if (shownAt(state, config, i) !== config.sequence[i]) return i;
  return null;
}

/** The help drawn: how many places it spans, for the event. */
const helpEvent = (h: Help, config: ModConfig, say: boolean, show: ModState): Ev => ({
  type: 'mod/unit', from: 0, say, help: h.kind, show,
  length: h.kind === 'repeat' ? h.length : h.kind === 'layers' ? Math.max(h.shape, h.color) : config.sequence.length,
});

/** The ending: the full wave, the help for `after` levels, the knot. */
function win(next: ModState, config: ModConfig, events: Ev[]): ModState {
  const won: ModState = { ...next, mark: null, status: 'won' };
  events.push({ type: 'mod/wave', to: config.sequence.length - 1, ok: true });
  const h = helpOf(config);
  if (config.unitHint === 'after' && h !== null && !next.unit) {
    events.push(helpEvent(h, config, true, { ...next, unit: true }));
    won.unit = true;
  }
  events.push({ type: 'mod/tied', show: won });
  return won;
}

function place(state: ModState, tile: number, at: number, config: ModConfig): Step<ModState, ModEvent> {
  if (tile < 0 || tile >= config.tray.length || state.placed.includes(tile)) return none(state);
  if (at < 0 || at >= config.sequence.length || !editableAt(config, at)) return none(state);
  const events: Ev[] = [];
  let base: ModState = { ...state, mark: null };
  if (base.decoys.includes(at)) {
    base = { ...base, decoys: base.decoys.filter((d) => d !== at) };
    events.push({ type: 'mod/pop', at });
  }
  const old = base.placed[at];
  if (old !== null && old !== undefined) {
    base = { ...base, placed: base.placed.map((x, i) => (i === at ? null : x)) };
    events.push({ type: 'mod/slide-back', tile: old, at, wrong: false, show: base });
  }
  const next: ModState = { ...base, placed: base.placed.map((x, i) => (i === at ? tile : x)) };
  const ok = config.tray[tile] === config.sequence[at];
  if (config.checking === 'on-request') {
    events.push({ type: 'mod/place', tile, at, ok: null, show: next });
    return { state: next, events, counts: { moves: 1 } };
  }
  events.push({ type: 'mod/place', tile, at, ok, show: next });
  if (!ok) {
    events.push({ type: 'mod/slide-back', tile, at, wrong: true, show: base });
    if (config.rule === 'mirror') {
      // a mirror cord (D-120): the partner bounces, and the mirror line the „not yet” speaks of is drawn if it is not
      events.push({ type: 'mod/partner', at, partner: mirrorOf(config, at) });
      if (!base.unit) {
        base = { ...base, unit: true };
        events.push(helpEvent({ kind: 'mirror' }, config, false, base));
      }
    } else if (config.rule !== 'given') events.push({ type: 'mod/rhythm', to: at });
    events.push({ type: 'feedback/notice', reason: 'not-yet', voice: notYetVoice(config) });
    return { state: base, events, counts: { moves: 1 } };
  }
  if (firstWrong(next, config) === null) return { state: win(next, config, events), events, counts: { moves: 1 } };
  const c = correctCount(next, config);
  events.push({ type: 'feedback/partial', found: c.found, of: c.of });
  return { state: next, events, counts: { moves: 1 } };
}

function clear(state: ModState, at: number, config: ModConfig): Step<ModState, ModEvent> {
  if (at < 0 || at >= config.sequence.length) return none(state);
  const tile = state.placed[at];
  if (tile !== null && tile !== undefined) {
    const next: ModState = { ...state, mark: null, placed: state.placed.map((x, i) => (i === at ? null : x)) };
    return { state: next, events: [{ type: 'mod/slide-back', tile, at, wrong: false, show: next }], counts: { moves: 1 } };
  }
  if (state.decoys.includes(at)) {
    const next: ModState = { ...state, mark: null, decoys: state.decoys.filter((d) => d !== at) };
    const c = correctCount(next, config);
    // the broken necklace (D-120): while wrong beads are left, „Ai găsit una! Mai caută.”
    return {
      state: next,
      events: [
        { type: 'mod/pop', at },
        { type: 'feedback/notice', reason: 'wrong-found', voice: next.decoys.length ? 'mod.wrong-found.more' : 'mod.wrong-found' },
        { type: 'feedback/partial', found: c.found, of: c.of },
      ],
      counts: { moves: 1 },
    };
  }
  // A given bead on a find-the-wrong-bead level: it belongs here (a move without success).
  if (config.decoys.length && !editableAt(config, at)) {
    return { state, events: [{ type: 'mod/stays', at }, { type: 'feedback/notice', reason: 'fits', voice: 'mod.fits' }], counts: { moves: 1 } };
  }
  return none(state);
}

function tie(state: ModState, config: ModConfig): Step<ModState, ModEvent> {
  if (config.checking !== 'on-request') return none(state);
  const empty = answerPositions(config).filter((p) => shownAt(state, config, p) === null);
  if (empty.length) {
    return { state, events: [{ type: 'mod/empty', slots: empty }, { type: 'feedback/notice', reason: 'empty', voice: 'mod.empty' }] };
  }
  const events: Ev[] = [];
  const wrong = firstWrong(state, config);
  if (wrong === null) return { state: win(state, config, events), events, counts: { runs: 1 } };
  events.push({ type: 'mod/wave', to: wrong, ok: false });
  let next: ModState = { ...state, mark: wrong };
  events.push({ type: 'mod/miss', at: wrong, show: next });
  const partner = mirrorOf(config, wrong);
  if (config.rule === 'mirror' && partner !== wrong) events.push({ type: 'mod/partner', at: wrong, partner });
  const h = helpOf(config);
  if (h !== null && !next.unit) {
    next = { ...next, unit: true };
    events.push(helpEvent(h, config, false, next));
  }
  events.push({ type: 'feedback/retry', reason: 'not-yet', voice: notYetVoice(config) });
  return { state: next, events, counts: { runs: 1 } };
}

export function reduce(state: ModState, action: ModAction, config: ModConfig): Step<ModState, ModEvent> {
  if (state.status !== 'playing') return none(state);
  switch (action.type) {
    case 'place': return place(state, action.tile, action.at, config);
    case 'clear': return clear(state, action.at, config);
    case 'tie': return tie(state, config);
  }
}

export const evaluate = (state: ModState, config: ModConfig) => {
  const c = correctCount(state, config);
  return { solved: state.status === 'won', progress: c.of ? c.found / c.of : 1 };
};
