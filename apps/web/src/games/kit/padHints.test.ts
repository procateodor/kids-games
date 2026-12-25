import { GAMES } from '../registry';
import { PAD_HINTS, padHint, padSigns } from './padHints';

const words = import.meta.glob<{ STRINGS?: Record<string, { controlsTouch?: string }> }>('../*/strings.ts', { eager: true });
/** What fits on one row of the smallest start panel (measured at 320 px). */
const ONE_ROW = 40;
/** The last row of a line is hardly ever full: measured at 320 px, this many letters more add no row to any panel. */
const SPARE = 10;
const FOLDERS = {
  sarpele: 'snake', autostrada: 'highway', racheta: 'rocket', dealuri: 'hills', bolidul: 'jet', norisor: 'cloud', perechile: 'pairs',
  goana: 'runner', peticele: 'blocks', cosurile: 'sort', zidul: 'bricks', cartitele: 'moles', culesul: 'catch', livada: 'match',
  turnul: 'stack', bulele: 'bubbles', baia: 'care', camara: 'tidy', istetii: 'quiz', paznicii: 'guardians', turnirul: 'arena',
  stropii: 'splash', eroii: 'heroes', catesunt: 'howmany', bucatele: 'pieces', trosc: 'snap', cuvintel: 'words',
};

describe('the start panel\'s line for a controller', () => {
  test.each(GAMES.map((g) => g.id))('%s has one in both languages, with the keys\' signs filled in', (id) => {
    for (const locale of ['ro', 'en'] as const) {
      const line = padHint(id, locale, 'Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)');
      expect(line).toBeTruthy();
      expect(line).not.toMatch(/[{}ţşŢŞ]/);
    }
  });

  test.each(Object.entries(FOLDERS))('%s: no longer than the finger\'s line, or on one row, so the panel does not grow', (id, folder) => {
    const { STRINGS } = words[`../${folder}/strings.ts`]!;
    for (const locale of ['ro', 'en'] as const) {
      expect(padHint(id, locale, '')!.length).toBeLessThanOrEqual(Math.max(ONE_ROW, STRINGS![locale]!.controlsTouch!.length + SPARE));
    }
  });

  test('no line for a game that is gone', () => {
    const ids = GAMES.map((g) => g.id).sort();
    expect(Object.keys(PAD_HINTS).sort()).toEqual(ids);
    expect(Object.keys(FOLDERS).sort()).toEqual(ids);
    expect(padHint('nothing', 'ro', '')).toBeNull();
  });

  test('the keys are called what is printed on them', () => {
    expect(padSigns('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toEqual({ a: '✕', b: '○', s: 'Options' });
    expect(padSigns('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toEqual({ a: 'B', b: 'A', s: '+' });
    expect(padSigns('Some pad')).toEqual({ a: 'A', b: 'B', s: 'Start' });
  });
});
