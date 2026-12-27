/*
 * The little moving pictures of a first meeting (screens/Games/Meet.tsx): four seconds of each game as it really is,
 * played by its own bot, so a child sees what one does in it before trying. Run it again when a game's look changes:
 *
 *   VITE_DEV_TOOLS=on npx vite --port 5173 &                      (the bot plays in a build with the dev tools only)
 *   PORT=5173 node scripts/record-clips.mjs [game …]              (all of them without a name)
 *
 * The page's clock is held and moved on by hand, one frame at a time, so a busy machine records the same picture; chance
 * is the same each time. Needs Playwright's browser, and python3 with Pillow 11.3 or later to pack the frames (AVIF).
 * SHEET=1 leaves a sheet of every fourth frame beside the clip, to look at; OUT another folder.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const OUT = process.env.OUT ?? join(import.meta.dirname, '../src/screens/Games/clips');
/** The picture: 640 × 400, what lies under the bar (60 px) of a small screen held sideways. */
const [W, H, BAR, SCALE, FPS, SECONDS, QUALITY] = [480, 300, 60, 4 / 3, 15, 4, 50];
/** The last frames melt into the ones before the first, so the picture comes round without a jump. */
const MELT = 5;

/**
 * What each game shows: a run long enough, and how far into it the picture begins (s; less than none in a game with no count before it). `bare`: its keys lie over a drawn
 * board and hide the friends beside it, so they are left out; elsewhere the keys are what one plays with. `words`: there
 * is something to read in it, so each language has its own. `deal`: which run without an end it is (they are dealt by the
 * clock, a new one each time), where only one that shows certain things will do.
 */
const RUNS = {
  sarpele: { run: 'nivel/u1-3', from: 1, bare: true }, autostrada: { run: 'nivel/u1-4', from: 3, bare: true }, racheta: { run: 'nivel/u1-3', from: 1.5, bare: true },
  dealuri: { run: 'nivel/u1-3', from: 3, bare: true }, norisor: { run: 'nivel/u1-3', from: 2, bare: true }, bolidul: { run: 'nivel/u1-4', from: 2, bare: true },
  goana: { run: 'nivel/u1-4', from: 2, bare: true }, perechile: { run: 'nivel/u1-3', from: 3 }, peticele: { run: 'fara-sfarsit/calm', from: 2, bare: true },
  cosurile: { run: 'nivel/u1-6', from: 1, bare: true }, zidul: { run: 'nivel/u1-3', from: 2, bare: true }, cartitele: { run: 'nivel/u1-4', from: 3, bare: true },
  culesul: { run: 'nivel/u1-4', from: 2, bare: true }, livada: { run: 'fara-sfarsit/calm', from: 3, bare: true, deal: 19 }, turnul: { run: 'fara-sfarsit/calm', from: 2, bare: true },
  bulele: { run: 'fara-sfarsit/calm', from: 1, bare: true }, baia: { run: 'nivel/u2-4', from: 0 }, camara: { run: 'nivel/u1-6', from: 1, bare: true },
  istetii: { run: 'nivel/u1-2', from: 0.5, words: true }, paznicii: { run: 'nivel/u1-3', from: 4, bare: true }, turnirul: { run: 'nivel/u1-3', from: 2, words: true },
  stropii: { run: 'nivel/u1-3', from: 2, bare: true }, eroii: { run: 'nivel/u1-4', from: 4, words: true }, catesunt: { run: 'nivel/u1-4', from: 0.5, words: true },
  cuvintel: { run: 'nivel/u1-4', from: -3, words: true }, bucatele: { run: 'nivel/u3-6', from: -3, words: true }, trosc: { run: 'fara-sfarsit/calm', from: 1, bare: true },
};

const PACK = `
import os, sys, glob
from PIL import Image
out, fps, q, melt, sheet = sys.argv[2], float(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6]
fr = [Image.open(f).convert('RGB') for f in sorted(glob.glob(sys.argv[1] + '/*.png'))]
n = len(fr) - melt
fr = fr[melt:n] + [Image.blend(fr[n + i], fr[i], (i + 1) / (melt + 1)) for i in range(melt)]
while True:
    fr[0].save(out, save_all=True, append_images=fr[1:], duration=round(1000 / fps), loop=0, quality=q, speed=3)
    if os.path.getsize(out) < 90 * 1024 or q <= 26: break  # (a busy picture takes a little less detail)
    q -= 8
if sheet:
    s = fr[::5]; w, h = s[0].width // 2, s[0].height // 2; c = 4
    im = Image.new('RGB', (w * c, h * -(-len(s) // c)))
    for i, f in enumerate(s): im.paste(f.resize((w, h)), (i % c * w, i // c * h))
    im.save(out + '.sheet.png')
`;

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(RUNS);
mkdirSync(OUT, { recursive: true });
const exe = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
const browser = await chromium.launch(existsSync(exe) ? { executablePath: exe } : {});
for (const id of names) {
  const { run, from, bare, words, deal } = RUNS[id];
  for (const locale of words ? ['ro', 'en'] : ['ro']) {
    const file = join(OUT, words ? `${id}.${locale}.avif` : `${id}.avif`);
    const frames = mkdtempSync(join(tmpdir(), 'clip-'));
    const context = await browser.newContext({ viewport: { width: W, height: H + BAR }, deviceScaleFactor: SCALE, hasTouch: false });
    const page = await context.newPage();
    await page.addInitScript(({ lang, day }) => {
      if (day) Date.now = () => day; // (until the page's clock is held)
      let n = 7;
      Math.random = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
      localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { muted: true, locale: lang, theme: 'light', reducedMotion: 'off' }, version: 1 }));
    }, { lang: locale, day: deal && 417 * 2 ** 32 + deal }); // (a run is dealt by the clock's lowest 32 bits)
    try {
      await page.goto(`http://localhost:${process.env.PORT ?? 5173}/joaca/${id}/${run}?open=1&bot=1`, { waitUntil: 'networkidle' });
      await page.clock.install();
      await page.getByRole('button', { name: 'Start', exact: true }).first().click({ timeout: 20_000 });
      await page.addStyleTag({ content: `[data-hud-fade], [data-controls]${bare ? ', [data-game] button' : ''} { visibility: hidden !important }` });
      await page.clock.pauseAt(Date.now() + 1000);
      const styles = await context.newCDPSession(page);
      await styles.send('Animation.enable');
      // the count before the start, then as far into the run as the picture begins
      await page.clock.runFor(3400 + from * 1000);
      for (let i = 0; i < FPS * SECONDS + MELT; i++) {
        const at = performance.now();
        await page.clock.runFor(1000 / FPS);
        writeFileSync(join(frames, `${String(i).padStart(3, '0')}.png`), await page.screenshot({ clip: { x: 0, y: BAR, width: W, height: H } }));
        if (await page.getByRole('dialog').count()) throw new Error(`the run was over after ${i} frames: choose a longer one`);
        // what the styles move goes by the real clock: slowed to the pace the frames are taken at
        await styles.send('Animation.setPlaybackRate', { playbackRate: Math.min(1, 1000 / FPS / (performance.now() - at)) });
      }
      execFileSync('python3', ['-I', '-c', PACK, frames, file, String(FPS), String(QUALITY), String(MELT), process.env.SHEET ?? '']);
      console.log(`${id}  ${(statSync(file).size / 1024).toFixed(0)} kB`);
    } catch (e) { console.error(`${id} ${locale}  NOT RECORDED: ${String(e).split('\n')[0]}`); process.exitCode = 1; }
    await context.close();
    rmSync(frames, { recursive: true, force: true });
  }
}
await browser.close();
