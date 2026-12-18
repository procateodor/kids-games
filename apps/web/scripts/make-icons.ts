// Renders the PWA icons of doc 11 §A.2 from the master SVG with the Playwright Chromium already used by the tests.
//   tsx scripts/make-icons.ts        writes public/icons/{icon-192,icon-512,icon-maskable-512,apple-touch-icon}.png
//                                    and public/icons/favicon.svg; the files are committed.
import { chromium } from 'playwright';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SRC = join(ROOT, 'src/design/brand/icon.svg');
const OUT = join(ROOT, 'public/icons');
mkdirSync(OUT, { recursive: true });
const svg = readFileSync(SRC, 'utf8');
const exe = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';

// The art is full-bleed with its subject inside the central 80 %, so the maskable icon is the same picture.
// The rounded variants clip the corners for platforms that show the PNG as it is.
const targets: Array<{ file: string; size: number; radius: number }> = [
  { file: 'icon-192.png', size: 192, radius: 0.22 },
  { file: 'icon-512.png', size: 512, radius: 0.22 },
  { file: 'icon-maskable-512.png', size: 512, radius: 0 },
  { file: 'apple-touch-icon.png', size: 180, radius: 0 },          // iOS applies its own mask
];

const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div style="width:${t.size}px;height:${t.size}px;border-radius:${t.radius * 100}%;overflow:hidden">${svg.replace('<svg ', `<svg width="${t.size}" height="${t.size}" `)}</div>
  </body></html>`);
  await page.screenshot({ path: join(OUT, t.file), omitBackground: true, clip: { x: 0, y: 0, width: t.size, height: t.size } });
  console.log(`icons  ${t.file} ${t.size}×${t.size}`);
}
await browser.close();
// the favicon has its own drawing when there is one (the leaf alone, no background; D-127), else the icon itself
const FAVICON = join(ROOT, 'src/design/brand/favicon.svg');
copyFileSync(existsSync(FAVICON) ? FAVICON : SRC, join(OUT, 'favicon.svg'));
console.log('icons  favicon.svg');
