export interface Attempt {
  startedAt: number;
  moves: number;
  runs: number;
  retries: number;
  hintsShown: number;
  restarts: number;
  failedRuns: number;
  movesSinceProgress: number;
}

export type Phase = 'loading' | 'intro' | 'playing' | 'success' | 'error';

export interface SessionState<S> {
  phase: Phase;
  logical: S | null;
  shown: S | null;
  sceneKey: number;
  attempt: Attempt;
  hintsFired: boolean[];
  hintCursor: number;
  errorCode?: 'not-found' | 'invalid' | 'engine-load';
}

export type SessionAction<S> =
  | { type: 'LOADED'; state: S }
  | { type: 'LOAD_FAILED'; code: NonNullable<SessionState<S>['errorCode']> }
  | { type: 'INTRO_DONE'; now: number }
  | { type: 'STEP'; state: S; counts: { moves: number; runs: number }; retries: number; partial: boolean }
  | { type: 'SHOW'; state: S }
  | { type: 'HINT_SHOWN'; index: number; automatic: boolean }
  | { type: 'SOLVED' }
  | { type: 'RESTART'; state: S };

export const freshAttempt = (restarts = 0): Attempt => ({
  startedAt: 0, moves: 0, runs: 0, retries: 0, hintsShown: 0, restarts, failedRuns: 0, movesSinceProgress: 0,
});

export const initialSession = <S>(hintCount: number): SessionState<S> => ({
  phase: 'loading', logical: null, shown: null, sceneKey: 0, attempt: freshAttempt(), hintsFired: Array(hintCount).fill(false), hintCursor: 0,
});

/** The transition table of doc 05 §6.2. Anything not listed leaves the state unchanged (same reference). */
export function sessionReducer<S>(s: SessionState<S>, a: SessionAction<S>): SessionState<S> {
  switch (a.type) {
    case 'LOADED':
      if (s.phase !== 'loading') return s;
      return { ...s, phase: 'intro', logical: a.state, shown: a.state, attempt: freshAttempt(), hintsFired: s.hintsFired.map(() => false), hintCursor: 0 };
    case 'LOAD_FAILED':
      if (s.phase !== 'loading') return s;
      return { ...s, phase: 'error', errorCode: a.code };
    case 'INTRO_DONE':
      if (s.phase !== 'intro') return s;
      return { ...s, phase: 'playing', attempt: { ...s.attempt, startedAt: a.now } };
    case 'STEP': {
      if (s.phase !== 'playing') return s;
      const t = s.attempt;
      return {
        ...s,
        logical: a.state,
        attempt: {
          ...t,
          moves: t.moves + a.counts.moves,
          runs: t.runs + a.counts.runs,
          retries: t.retries + a.retries,
          failedRuns: t.failedRuns + (a.counts.runs > 0 && a.retries > 0 ? 1 : 0),
          movesSinceProgress: a.partial ? 0 : t.movesSinceProgress + a.counts.moves,
        },
      };
    }
    case 'SHOW':
      if (s.phase !== 'playing' && s.phase !== 'success') return s;
      return { ...s, shown: a.state };
    case 'HINT_SHOWN': {
      if (s.phase !== 'playing') return s;
      const n = s.hintsFired.length || 1;
      return {
        ...s,
        attempt: { ...s.attempt, hintsShown: s.attempt.hintsShown + 1 },
        hintCursor: (a.index + 1) % n,
        hintsFired: a.automatic ? s.hintsFired.map((f, i) => (i === a.index ? true : f)) : s.hintsFired,
      };
    }
    case 'SOLVED':
      if (s.phase !== 'playing') return s;
      return { ...s, phase: 'success' };
    case 'RESTART':
      if (s.phase === 'playing')
        return { ...s, phase: 'intro', logical: a.state, shown: a.state, sceneKey: s.sceneKey + 1, attempt: freshAttempt(s.attempt.restarts + 1), hintsFired: s.hintsFired.map(() => false), hintCursor: 0 };
      if (s.phase === 'success')
        return { ...s, phase: 'intro', logical: a.state, shown: a.state, sceneKey: s.sceneKey + 1, attempt: freshAttempt(), hintsFired: s.hintsFired.map(() => false), hintCursor: 0 };
      return s;
  }
}
