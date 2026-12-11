export interface AttemptRecord {
  id: string;
  levelId: string;
  gameId: string;
  startedAt: string;
  durationMs: number;
  outcome: 'completed' | 'abandoned';
  moves: number;
  runs: number;
  retries: number;
  hintsShown: number;
  restarts: number;
}

export interface LevelProgress {
  levelId: string;
  gameId: string;
  completions: number;
  firstCompletedAt: string | null;
  lastPlayedAt: string;
  totals: { attempts: number; retries: number; hintsShown: number; abandons: number; durationMs: number };
}

export interface ProgressState {
  version: 1;
  profile: { id: string; name: string };
  levels: Record<string, LevelProgress>;
  history: AttemptRecord[];
}

/** What the Play screen passes (doc 10 §5.3). Declared here so that platform does not depend on engine-kit. */
export interface AttemptInput {
  levelId: string; gameId: string;
  durationMs: number; moves: number; runs: number; retries: number; hintsShown: number; restarts: number;
}
