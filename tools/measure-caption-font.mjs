#!/usr/bin/env node
// Writes tools/caption-metrics.json: the advance width of every allowed caption character in Nunito 700,
// measured in a real browser with the bundled font (doc 09 §3.2 rule 10). Run after changing fonts or the character set.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['latin', 'latin-ext'].map((s) =>
  readFileSync(join(ROOT, `node_modules/@fontsource-variable/nunito/files/nunito-${s}-wght-normal.woff2`)).toString('base64'));
const chars = [
  ...' abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  ...'ăâîșțĂÂÎȘȚ',
  ...'.,;:!?-–—’\'"„”“…()×+=<>/%',
];
const exe = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
const browser = await chromium.launch({ executablePath: exe }).catch(() => chromium.launch());
const page = await browser.newPage();
await page.setContent(`<style>
@font-face{font-family:N;font-weight:200 1000;src:url(data:font/woff2;base64,${files[0]}) format('woff2')}
@font-face{font-family:N;font-weight:200 1000;src:url(data:font/woff2;base64,${files[1]}) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF}
</style><span style="font:700 20px N">aăâîșț</span>`);
const advances = await page.evaluate(async (chars) => {
  await document.fonts.load('700 1000px N', chars.join(''));
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = '700 1000px N';
  return Object.fromEntries(chars.map((c) => [c, Math.round(ctx.measureText(c).width * 10) / 10]));
}, chars);
await browser.close();
writeFileSync(join(ROOT, 'tools/caption-metrics.json'),
  JSON.stringify({ font: 'Nunito Variable 700', unitsPerEm: 1000, advances }, null, 1) + '\n');
console.log(`caption metrics: ${chars.length} characters`);
