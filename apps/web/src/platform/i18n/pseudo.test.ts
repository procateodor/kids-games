import { initPseudo, pseudoEnabled, pseudoize } from './pseudo';
import { pick } from './pick';

describe('pseudo-locale (doc 14 §8.3)', () => {
  afterEach(() => { initPseudo('', true); });
  it('accents, brackets and lengthens by about 40 %', () => {
    expect(pseudoize('Play')).toBe('[Þļáý ~~]');
    const long = pseudoize('Settings and progress');
    expect(long.length).toBeGreaterThanOrEqual(Math.floor('Settings and progress'.length * 1.4));
    expect(pseudoize('')).toBe('');
    expect(pseudoize('[Þļáý ~~]')).toBe('[Þļáý ~~]');
    expect(pseudoize('<src>Ab</src> · cd')).toBe('[<src>Åƀ</src> · çð ~~~]');
  });
  it('exists only in development builds', () => {
    expect(initPseudo('?pseudo=1', false)).toBe(false);
    expect(initPseudo('?pseudo=1', true)).toBe(true);
    expect(pick({ ro: 'Joacă', en: 'Play' }, 'en')).toBe('[Þļáý ~~]');
    expect(initPseudo('', true)).toBe(false);
    expect(pseudoEnabled()).toBe(false);
    expect(pick({ ro: 'Joacă', en: 'Play' }, 'en')).toBe('Play');
  });
});
