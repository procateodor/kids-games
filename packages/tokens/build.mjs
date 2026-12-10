// Phase 1: an empty build so that apps/web can import tokens.css from day one. Filled in Phase 2 (doc 20 §2).
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/tokens.css', import.meta.url), '/* tokens: generated in Phase 2 */\n');
writeFileSync(new URL('./dist/tokens.ts', import.meta.url), 'export {};\n');
console.log('tokens: built (empty)');
