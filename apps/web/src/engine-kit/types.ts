import type { ComponentType } from 'react';
import type { z } from 'zod';

/** Interface and content languages; identical to `@poiana/shared` (`locales.ts`), repeated so that engine `logic/`
 *  folders import nothing but this file (doc 05 §3). A type test asserts the two match. */
export type Locale = 'ro' | 'en';
/** Every text in a content file exists in every locale; the validator rejects a missing one. */
export type LocalizedText = Record<Locale, string>;
/** Whether a level is in the free content or needs a plan (doc 18 §6). Engines never read it. */
export type LevelAccess = 'free' | 'plus';

export type AgeBand = '3-6' | '7-10';
export type GradeId =
  | 'prescolar-3-5' | 'prescolar-5-6'
  | 'clasa-pregatitoare' | 'clasa-1' | 'clasa-2' | 'clasa-3' | 'clasa-4';
export type SubjectId =
  | 'orientare-spatiala' | 'numeratie' | 'adunare-egalitate'
  | 'siruri-numerice' | 'limba-romana' | 'modele-secvente';
/** The folder name under src/engines. Not a closed union: engines are discovered, not listed (§5). */
export type EngineId = string;
export type Difficulty = 1 | 2 | 3 | 4 | 5;

/** A named place inside a scene that shared UI can point at (ghost hand, hint ring). */
export type AnchorId = string;

export interface CompetencyRef { ref: string; alignment: 'direct' | 'proposed' }

export type HintTrigger =
  | { idleMs: number }
  | { failedRuns: number }
  | { movesWithoutSuccess: number };

export interface HintSpec {
  trigger: HintTrigger;
  text: LocalizedText;
  voice: string;
  highlight: AnchorId;
}

export type DemoSpec =
  | { kind: 'ghost-tap'; target: AnchorId; repeat: number }
  | { kind: 'ghost-drag'; from: AnchorId; to: AnchorId }
  | { kind: 'ghost-program'; commands: string[]; thenTap: AnchorId };

/** The part of a level file that is identical for every engine. */
export interface LevelEnvelope<C = unknown> {
  schemaVersion: 1;
  id: string;
  gameId: string;
  engine: EngineId;
  order: number;
  access: LevelAccess;
  title: LocalizedText;
  ageBand: AgeBand;
  grades: GradeId[];
  subject: SubjectId;
  competencies: CompetencyRef[];
  difficulty: Difficulty;
  pedagogy: { objective: LocalizedText; newConcept: LocalizedText; buildsOn: LocalizedText };
  instruction: { text: LocalizedText; voice: string };
  demo: DemoSpec | null;
  hints: HintSpec[];
  success: { voice: string; sticker: string };
  config: C;
  verified?: unknown;
}

/** Events every engine may emit; the host understands these without engine help. */
export type SharedEvent =
  | { type: 'feedback/retry'; reason: string; voice?: string }
  | { type: 'feedback/notice'; reason: string; voice?: string }
  | { type: 'feedback/partial'; found: number; of: number };

export interface EngineEventBase { type: string }

/** An event as the reducer emits it. `show`, when present, is the state the Scene must render from
 *  this event on; the host presents it just before the director plays the event (§6.4). */
export type Emitted<S, E extends EngineEventBase> = (E | SharedEvent) & { show?: S };

export interface Step<S, E extends EngineEventBase> {
  state: S;
  events: Array<Emitted<S, E>>;
  counts?: { moves?: number; runs?: number };
}

export interface Evaluation { solved: boolean; progress?: number }

export interface SolveResult<A = unknown> { solvable: boolean; facts: Record<string, unknown>; script: A[] }

export interface SceneProps<C, S, A, E extends EngineEventBase> {
  level: LevelEnvelope<C>;
  state: S;
  interactive: boolean;
  busy: boolean;
  dispatch(action: A): void;
  registerDirector(play: (event: Emitted<S, E>, signal: AbortSignal) => Promise<void>): void;
  /** The child's own best on this level so far (D-119 `record`), if the engine keeps one; never anyone else's. */
  personalBest?: number;
}

/** Everything that runs without a browser. Exported from `logic/index.ts`. */
export interface EngineLogic<C, S, A, E extends EngineEventBase> {
  id: EngineId;
  configSchema: z.ZodType<C>;
  lint(config: C, level: LevelEnvelope): string[];
  init(config: C): S;
  reduce(state: S, action: A, config: C): Step<S, E>;
  evaluate(state: S, config: C): Evaluation;
  solve(config: C): SolveResult<A>;
  describe(state: S, config: C, locale: Locale): string;
  audio(config: C): { sfx: string[]; voice: string[] };
  anchorPattern: RegExp;
  /** Optional (D-119): a personal record this attempt reached, such as the endless garden's furthest count; the
   *  child's own best per level is kept on the device (platform/progression). Never a score shown against others. */
  record?(state: S, config: C): number | undefined;
}

/** `src/engines/<id>/index.ts` default-exports this: `{ ...logic, Scene }`. */
export interface EngineModule<C, S, A, E extends EngineEventBase> extends EngineLogic<C, S, A, E> {
  Scene: ComponentType<SceneProps<C, S, A, E>>;
}
