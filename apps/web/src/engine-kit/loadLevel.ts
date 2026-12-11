import { levelEnvelope } from './level-schema';
import { loadEngine, type AnyEngine } from './registry';
import { LevelInvalidError, LevelNotFoundError } from './errors';
import type { LevelEnvelope } from './types';

const files = import.meta.glob<{ default: unknown }>('/src/content/levels/*/*.json');

/** Where a level body comes from when it is not in the bundle (doc 05 §4.4): the Play screen passes the content
 *  client of doc 18 §6 in the `on` build; tests pass a stub. The kit knows nothing about accounts or plans. */
export type RemoteLevelSource = (gameId: string, levelId: string) => Promise<unknown>;

export interface LoadedLevel { level: LevelEnvelope; engine: AnyEngine }

export async function loadLevel(gameId: string, levelId: string, remote?: RemoteLevelSource): Promise<LoadedLevel> {
  const load = files[`/src/content/levels/${gameId}/${levelId}.json`];
  if (!load && !remote) throw new LevelNotFoundError(gameId, levelId);
  const raw = load ? (await load()).default : await remote!(gameId, levelId);
  return parseLevel(raw);
}

/** Two-pass validation: envelope, then the engine's config schema, then its lint (doc 05 §4.1). */
export async function parseLevel(raw: unknown): Promise<LoadedLevel> {
  const parsed = levelEnvelope.safeParse(raw);
  if (!parsed.success) throw new LevelInvalidError(String((raw as { id?: unknown })?.id ?? '?'), parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`));
  const envelope = parsed.data as LevelEnvelope;
  const engine = await loadEngine(envelope.engine);
  const config = engine.configSchema.safeParse(envelope.config);
  if (!config.success) throw new LevelInvalidError(envelope.id, config.error.issues.map((i) => `config.${i.path.join('.')}: ${i.message}`));
  const problems = engine.lint(config.data, envelope);
  if (problems.length) throw new LevelInvalidError(envelope.id, problems);
  return { level: { ...envelope, config: config.data }, engine };
}
