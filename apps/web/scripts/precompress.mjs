// Precompression of the platform build (doc 16 §1.6): a .br and a .gz beside every text file of dist over 1 kB, so the
// API process serves them with Content-Encoding and no work per request. Only for `VITE_PLATFORM=on`: the `off` build is
// served by a static host that compresses on its own.
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

if (process.env.VITE_PLATFORM !== 'on') process.exit(0);
const DIST = join(import.meta.dirname, '../dist');
const TEXT = /\.(js|mjs|css|html|svg|json|webmanifest|txt|xml|map)$/;
let n = 0;
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!TEXT.test(name) || statSync(p).size < 1024) continue;
    const buf = readFileSync(p);
    writeFileSync(`${p}.br`, brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }));
    writeFileSync(`${p}.gz`, gzipSync(buf, { level: 9 }));
    n++;
  }
};
walk(DIST);
console.log(`precompress: ${n} files (.br, .gz)`);
