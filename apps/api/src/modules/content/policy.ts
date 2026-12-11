import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ContentManifest } from '@poiana/shared';

/**
 * The plus content (doc 18 §6): `content:build` writes plus levels to `<CONTENT_PLUS_DIR>/levels/<gameId>/<id>.json`
 * and their voice to `<dir>/audio/<locale>/<line>.<ext>`. Read once at start: a level's `access` moves it between the
 * web bundle and here with no code change (doc 13 Phase 17 §13).
 */
export interface ContentStore {
  manifest: ContentManifest;
  level(gameId: string, levelId: string): { body: string; hash: string } | null;
  audio(locale: string, file: string): { path: string; type: string } | null;
}

const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const AUDIO = /^[a-z0-9][a-z0-9.-]{0,95}\.(mp3|ogg|webm|m4a)$/;
const TYPES: Record<string, string> = { mp3: 'audio/mpeg', ogg: 'audio/ogg', webm: 'audio/webm', m4a: 'audio/mp4' };
const list = (dir: string) => { try { return readdirSync(dir); } catch { return []; } };

export function loadContent(dir: string): ContentStore {
  const levels = new Map<string, { body: string; hash: string; gameId: string; levelId: string }>();
  for (const gameId of list(join(dir, 'levels')).filter((g) => ID.test(g))) {
    for (const f of list(join(dir, 'levels', gameId)).filter((f) => f.endsWith('.json'))) {
      const levelId = f.slice(0, -5);
      if (!ID.test(levelId)) continue;
      const body = readFileSync(join(dir, 'levels', gameId, f), 'utf8');
      levels.set(`${gameId}/${levelId}`, { body, hash: createHash('sha256').update(body).digest('hex').slice(0, 16), gameId, levelId });
    }
  }
  const entries = [...levels.values()].sort((a, b) => `${a.gameId}/${a.levelId}`.localeCompare(`${b.gameId}/${b.levelId}`));
  const version = createHash('sha256').update(entries.map((e) => e.hash).join(',')).digest('hex').slice(0, 16);
  return {
    manifest: { version, levels: entries.map((e) => ({ gameId: e.gameId, levelId: e.levelId, hash: e.hash, bytes: Buffer.byteLength(e.body) })) },
    level: (gameId, levelId) => { const l = levels.get(`${gameId}/${levelId}`); return l ? { body: l.body, hash: l.hash } : null; },
    audio(locale, file) {
      if (!/^(ro|en)$/.test(locale) || !AUDIO.test(file)) return null;
      const path = join(dir, 'audio', locale, file);
      try { if (!statSync(path).isFile()) return null; } catch { return null; }
      return { path, type: TYPES[file.split('.').pop()!]! };
    },
  };
}
