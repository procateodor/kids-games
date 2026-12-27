// What the service worker keeps for offline (D-279, src/sw): the build's name in the page's head, and `offline.json`, the
// list of the build's files with the first letters of each one's digest, written when all the others are. The name is
// only in the page: in the code it made a new file of every chunk at each build, whether anything had changed or not.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';

const KINDS = /\.(js|css|html|svg|png|webp|woff2|json|mp3|webmanifest)$/;
/**
 * Not kept: the sharing pictures; the English voice, which has a cache of its own (doc 09 §3.8); the back office and the error
 * reports, which reach only the devices of staff (Phase 19); the worker and what only the build and the host read.
 */
const NOT = [/^og\//, /^audio\/voice\/en\//, /^audio\/sfx\/PLACEHOLDERS\.json$/, /^\.vite\//, /^assets\/(admin|reporting)-/, /^(csp|importmap|offline)\.json$/, /^sw\.js$/];
export const isKept = (path: string): boolean => KINDS.test(path) && !NOT.some((re) => re.test(path));

/** As src/sw/copies.ts reads it: nine bytes of SHA-256, safe in an address. */
export const digestOf = (bytes: Buffer): string => createHash('sha256').update(bytes).digest().subarray(0, 9).toString('base64url');

/** The page itself has no digest: later steps write in it (scripts/prerender-hero.mjs); the worker knows it by its name. */
export function listOf(dist: string, build: string): { build: string; files: Record<string, string> } {
  const paths = (readdirSync(dist, { recursive: true, encoding: 'utf8' })).map((p) => p.replaceAll('\\', '/')).filter(isKept).sort();
  return { build, files: Object.fromEntries(paths.map((p) => [p, p === 'index.html' ? '' : digestOf(readFileSync(join(dist, p)))])) };
}

export function offlineCopy(): Plugin {
  const build = new Date().toISOString();
  let outDir = 'dist';
  return {
    name: 'poiana-offline-copy',
    apply: 'build',                                    // (the tests and the preview close the same plugins)
    configResolved(c) { outDir = resolve(c.root, c.build.outDir); },
    transformIndexHtml: { order: 'post', handler: () => [{ tag: 'meta', attrs: { name: 'poiana-build', content: build }, injectTo: 'head' }] },
    closeBundle: { order: 'post', sequential: true, handler() { writeFileSync(join(outDir, 'offline.json'), JSON.stringify(listOf(outDir, build))); } },
  };
}
