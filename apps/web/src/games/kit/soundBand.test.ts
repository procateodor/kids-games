/** The games written for the band (D-265): none of the old bare notes, and nothing kept outside the game's own sound, so that two of them can be heard side by side. */
const SOURCES = import.meta.glob<string>('../*/ui/sound.ts', { query: '?raw', import: 'default', eager: true });
const ON_THE_BAND = ['snake', 'runner', 'highway', 'jet', 'rocket', 'hills', 'cloud', 'catch', 'bricks', 'splash', 'bubbles', 'moles', 'arena', 'guardians'];

test.each(ON_THE_BAND)('%s', (game) => {
  const source = SOURCES[`../${game}/ui/sound.ts`]!;
  expect(source).toMatch(/extends GameSound/);
  expect(source).not.toMatch(/this\.(tone|tap)\(/);
  expect(source).not.toMatch(/^(let|var) /m);
});
