import { initialSession, sessionReducer, type SessionState } from '../host/sessionReducer';

type S = { n: number };
const at = (phase: SessionState<S>['phase'], extra: Partial<SessionState<S>> = {}): SessionState<S> =>
  ({ ...initialSession<S>(2), phase, logical: { n: 1 }, shown: { n: 1 }, ...extra });
const step = (state: S, moves = 1, runs = 0, retries = 0, partial = false) =>
  ({ type: 'STEP' as const, state, counts: { moves, runs }, retries, partial });

describe('session transitions (doc 05 §6.2)', () => {
  it('LOADED: loading → intro with a fresh attempt', () => {
    const s = sessionReducer(initialSession<S>(2), { type: 'LOADED', state: { n: 0 } });
    expect(s).toMatchObject({ phase: 'intro', logical: { n: 0 }, shown: { n: 0 }, hintsFired: [false, false], hintCursor: 0 });
  });
  it('LOAD_FAILED: loading → error', () => {
    expect(sessionReducer(initialSession<S>(1), { type: 'LOAD_FAILED', code: 'invalid' })).toMatchObject({ phase: 'error', errorCode: 'invalid' });
  });
  it('INTRO_DONE: intro → playing, stamps startedAt', () => {
    expect(sessionReducer(at('intro'), { type: 'INTRO_DONE', now: 42 })).toMatchObject({ phase: 'playing', attempt: { startedAt: 42 } });
  });
  it('STEP: counts moves, runs, retries, failed runs and moves since progress', () => {
    let s = at('playing');
    s = sessionReducer(s, step({ n: 2 }, 2, 0, 0));
    s = sessionReducer(s, step({ n: 3 }, 1, 1, 1));
    expect(s.attempt).toMatchObject({ moves: 3, runs: 1, retries: 1, failedRuns: 1, movesSinceProgress: 3 });
    s = sessionReducer(s, step({ n: 4 }, 1, 0, 0, true));
    expect(s.attempt.movesSinceProgress).toBe(0);
    expect(s.logical).toEqual({ n: 4 });
    expect(s.shown).toEqual({ n: 1 });
  });
  it('a retry without a run does not count as a failed run', () => {
    expect(sessionReducer(at('playing'), step({ n: 2 }, 1, 0, 1)).attempt.failedRuns).toBe(0);
  });
  it('SHOW: only in playing and success', () => {
    expect(sessionReducer(at('playing'), { type: 'SHOW', state: { n: 9 } }).shown).toEqual({ n: 9 });
    expect(sessionReducer(at('success'), { type: 'SHOW', state: { n: 9 } }).shown).toEqual({ n: 9 });
    const intro = at('intro');
    expect(sessionReducer(intro, { type: 'SHOW', state: { n: 9 } })).toBe(intro);
  });
  it('HINT_SHOWN: counts, cycles the cursor, marks automatic hints only', () => {
    let s = sessionReducer(at('playing'), { type: 'HINT_SHOWN', index: 1, automatic: false });
    expect(s).toMatchObject({ hintCursor: 0, hintsFired: [false, false], attempt: { hintsShown: 1 } });
    s = sessionReducer(s, { type: 'HINT_SHOWN', index: 0, automatic: true });
    expect(s).toMatchObject({ hintCursor: 1, hintsFired: [true, false], attempt: { hintsShown: 2 } });
  });
  it('SOLVED: playing → success only', () => {
    expect(sessionReducer(at('playing'), { type: 'SOLVED' }).phase).toBe('success');
    const intro = at('intro');
    expect(sessionReducer(intro, { type: 'SOLVED' })).toBe(intro);
  });
  it('RESTART from playing keeps the restart count; from success it is fresh', () => {
    const playing = at('playing', { attempt: { ...initialSession<S>(2).attempt, moves: 5, restarts: 1 }, hintsFired: [true, true] });
    const r = sessionReducer(playing, { type: 'RESTART', state: { n: 0 } });
    expect(r).toMatchObject({ phase: 'intro', sceneKey: 1, attempt: { moves: 0, restarts: 2 }, hintsFired: [false, false], logical: { n: 0 }, shown: { n: 0 } });
    const fromSuccess = sessionReducer(at('success', { attempt: { ...initialSession<S>(2).attempt, restarts: 3 } }), { type: 'RESTART', state: { n: 0 } });
    expect(fromSuccess.attempt.restarts).toBe(0);
  });
  it('input outside playing is ignored (same reference)', () => {
    const intro = at('intro');
    expect(sessionReducer(intro, step({ n: 2 }))).toBe(intro);
    const err = at('error');
    expect(sessionReducer(err, { type: 'RESTART', state: { n: 0 } })).toBe(err);
  });
});
