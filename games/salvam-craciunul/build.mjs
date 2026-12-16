// Construiește o singură pagină HTML, fără dependențe externe, care se poate deschide direct din fișier (offline).
// Folosire:  node build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, 'src');
const out = join(root, 'Salvam_Craciunul_Misterul_Stelei_Furate_V2_4.html');
const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const dataUri = rel => `data:${MIME[extname(rel)]};base64,${readFileSync(join(src, rel)).toString('base64')}`;
const read = rel => readFileSync(join(src, rel), 'utf8');
const safeScript = s => s.replace(/<\/script/gi, '<\\/script');

let html = read('index.html');
const css = read('styles.css').replace(/url\((assets\/[^)]+)\)/g, (_, p) => `url(${dataUri(p)})`);
html = html.replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`);
html = html.replace('href="assets/favicon.png"', () => `href="${dataUri('assets/favicon.png')}"`);
// Ilustrația principală: o singură dată, în <img id="keyart">; restul aplicației o citește de acolo.
html = html.replace('src="assets/keyart.jpg"', () => `src="${dataUri('assets/keyart.jpg')}"`);

// Logo-ul apare de mai multe ori: îl încorporăm o singură dată și îl atribuim din script.
const logo = dataUri('assets/logo.webp');
html = html.replaceAll(' src="assets/logo.webp"', ' data-logo');
const logoScript = `<script>(function(){var u=${JSON.stringify(logo)};document.querySelectorAll('img[data-logo]').forEach(function(i){i.src=u});})();</script>`;

html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${safeScript(read(f))}\n</script>`);
html = html.replace('<script>\n', () => `${logoScript}\n<script>\n`);

const left = html.match(/(?:src|href)="assets\/[^"]+"/g);
if (left) throw new Error('Resurse neîncorporate: ' + left.join(', '));
if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/data:[^"')]+/g, ''))) console.warn('Atenție: există adrese externe în pagină.');
writeFileSync(out, html);
console.log(`✓ ${out} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
