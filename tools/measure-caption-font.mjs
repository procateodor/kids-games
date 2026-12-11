// Writes tools/caption-metrics.json: the advance width of every character a caption may contain,
// in Nunito 700, in thousandths of the font size. Run once per font change:
//   node tools/measure-caption-font.mjs node_modules/@fontsource-variable/nunito/files/ tools/caption-metrics.json
// It needs Playwright with Chromium (a development dependency of apps/web); it is an authoring tool and is not
// part of any build. Run it from the folder that holds content/. It also prints how far the table is from the
// browser's own measurement of every caption, which is the reason for the 3 % reserve in build-levels.mjs.
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const [dir, outFile] = process.argv.slice(2);
const b64 = (f) => readFileSync(dir + f).toString('base64');
const chars = [...new Set(' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzĂÂÎȘȚăâîșț0123456789.,!?:;-–—()+=×<>/%„”“’\'"…')];
const browser = await chromium.launch(); const page = await browser.newPage();
await page.setContent(`<style>
@font-face{font-family:N;font-weight:200 1000;src:url(data:font/woff2;base64,${b64('nunito-latin-wght-normal.woff2')}) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:N;font-weight:200 1000;src:url(data:font/woff2;base64,${b64('nunito-latin-ext-wght-normal.woff2')}) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
</style><canvas></canvas>`);
const { advances, check } = await page.evaluate(async ({ chars, samples }) => {
  await document.fonts.load('700 100px N', 'Țș ăâî'); await document.fonts.ready;
  const ctx = document.querySelector('canvas').getContext('2d'); ctx.font = '700 1000px N';
  const advances = {}; for (const c of chars) advances[c] = Math.round(ctx.measureText(c).width);
  ctx.font = '700 36px N';
  return { advances, check: samples.map((t) => [t, ctx.measureText(t).width]) };
}, { chars, samples: ['ro', 'en'].flatMap((l) => Object.values(JSON.parse(readFileSync(`content/voice/lines.${l}.json`, 'utf8')).lines)) });
await browser.close();
const fallback = Math.max(...Object.values(advances));
const est = (t) => [...t].reduce((a, c) => a + (advances[c] ?? fallback), 0) * 36 / 1000;
let worst = 0; for (const [t, w] of check) worst = Math.max(worst, (est(t) - w) / w, (w - est(t)) / w);
console.log('characters', Object.keys(advances).length, 'worst relative difference between the table and the browser:', (worst * 100).toFixed(2) + '%');
writeFileSync(outFile, JSON.stringify({ font: 'Nunito', weight: 700, unit: 'thousandths of the font size', measuredWith: 'Chromium canvas.measureText, @fontsource-variable/nunito (latin + latin-ext)', fallback, advances }, null, 1) + '\n');
