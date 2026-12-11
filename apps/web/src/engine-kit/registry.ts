import type { EngineId, EngineModule } from './types';
import { EngineNotFoundError } from './errors';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEngine = EngineModule<any, any, any, any>;
type Loader = () => Promise<{ default: AnyEngine }>;

/** Engines are discovered, not listed: a folder under src/engines with a default export is an engine (doc 05 §5). */
const found = import.meta.glob<{ default: AnyEngine }>('/src/engines/*/index.ts');
const loaders = new Map<EngineId, Loader>(
  Object.entries(found).map(([path, load]) => [path.split('/')[3]!, load as Loader]),
);
const cache = new Map<EngineId, AnyEngine>();

export { EngineNotFoundError };

export async function loadEngine(id: EngineId): Promise<AnyEngine> {
  const hit = cache.get(id);
  if (hit) return hit;
  const load = loaders.get(id);
  if (!load) throw new EngineNotFoundError(id);
  const mod = (await load()).default;
  if (mod.id !== id) throw new EngineNotFoundError(`${id}: module declares ${mod.id}`);
  cache.set(id, mod);
  return mod;
}

/** Tests and the workbench's stage sandbox register the fixture engine here; never called in production code. */
export function registerEngine(id: EngineId, load: Loader): void { loaders.set(id, load); cache.delete(id); }

export const engineIds = (): EngineId[] => [...loaders.keys()];
export type { AnyEngine };
