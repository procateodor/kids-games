import { render, screen } from '@testing-library/react';
import { beforeAll } from 'vitest';
import { ResultLost, resultsAsked } from './Overlays';
import { askAgain } from './again';
import { AGAIN as RO } from './again.ro';
import { AGAIN as EN } from './again.en';
import { SHELL_STRINGS } from './strings';
import type { Locale } from './types';

type Said = { title: string; hint?: string };
const files = import.meta.glob<{ STRINGS: Record<Locale, { lost?: unknown }> }>(['../*/strings.ts'], { eager: true });
/** Each cause a game's own strings name: `snake.wall`, in the language's own words. */
const own = (locale: Locale): [string, Said][] => Object.entries(files).flatMap(([path, m]) => {
  const lost = m.STRINGS?.[locale]?.lost;
  const game = path.split('/')[1]!;
  return lost && typeof lost === 'object' ? Object.entries(lost).filter(([, v]) => v && typeof v === 'object' && 'title' in v).map(([c, v]): [string, Said] => [`${game}.${c}`, v as Said]) : [];
});

beforeAll(async () => { await resultsAsked; });

const card = (locale: Locale, tell: string, heading: string, hint: string, advice?: string) => {
  const at = render(<ResultLost t={SHELL_STRINGS[locale]} title="Nivel" heading={heading} icon={null} hint={hint} tell={tell} advice={advice} score={0} goal={null} still onRetry={() => {}} onExit={() => {}} />);
  const said = () => { const d = screen.getByRole('dialog'); return [d.querySelector('h2')!.textContent, d.querySelector('[id$=hint]')!.textContent]; };
  const first = said();
  at.rerender(<ResultLost t={SHELL_STRINGS[locale]} title="Nivel" heading={heading} icon={null} hint={hint} tell={tell} advice={advice} score={5} goal={null} still onRetry={() => {}} onExit={() => {}} />);
  expect(said()).toEqual(first);
  at.unmount();
  return first;
};

describe('a loss told again (kit/again.ts)', () => {
  it.each([['ro', RO], ['en', EN]] as const)('is never told twice running in the same words, and comes round to the first (%s)', async (locale, set) => {
    const tell = locale === 'ro' ? 'snake.wall' : 'snake.self';
    const own = ['Bum!', 'Întoarce mai devreme.'];
    await askAgain(locale);
    const told: (string | null)[][] = [];
    for (let i = 0; i < 6; i++) told.push(card(locale, tell, own[0]!, own[1]!));
    const three = [own, ...set[tell]!.map((x) => [...x])];
    expect(told).toEqual([...three, ...three]);
  });

  it("keeps what the run itself has to say, and the game's own line where there is no other", async () => {
    await askAgain('ro');
    const say = () => card('ro', 'splash.bath', 'La baie!', 'Ieși din cercuri. Ai adunat 3 monede.', 'Ieși din cercuri.');
    say();
    expect(say()[1]).toBe(`${RO['splash.bath']![0][1]} Ai adunat 3 monede.`);
    const snap = () => card('ro', 'snap.crumbs', 'Prea multe firimituri!', 'Biscuitele s-a rupt.');
    snap();
    expect(snap()).toEqual([RO['snap.crumbs']![0][0], 'Biscuitele s-a rupt.']);
  });

  it('names nothing that only some of the levels with this cause have', () => {
    const says = (set: typeof RO, game: string) => Object.entries(set).filter(([k]) => k.startsWith(game)).flatMap(([, v]) => v.flat()).join(' ');
    // (a level of Șarpele may ask for crystals; the garden is lost below the carrots the level asks for, not at none; a cloth hides what lies under)
    expect(says(RO, 'snake.')).not.toMatch(/\bm[ăe]r(e|ul|ele)?\b/i);
    expect(says(EN, 'snake.')).not.toMatch(/apple/i);
    expect(says(RO, 'moles.carrots')).not.toMatch(/nu mai sunt/i);
    expect(says(EN, 'moles.carrots')).not.toMatch(/no carrots/i);
    expect(says(RO, 'sort.moves')).not.toMatch(/ce stă sub/);
    // (Nori may have sunk without a tap, and may have met a thundercloud where there is no opening; hail falls without a dotted path)
    expect(says(RO, 'cloud.obstacle')).not.toMatch(/\brar\b|deschidere/i);
    expect(says(EN, 'cloud.obstacle')).not.toMatch(/slowly|opening/i);
    expect(says(RO, 'guardians.home')).not.toMatch(/puncte/i);
    expect(says(EN, 'guardians.home')).not.toMatch(/dotted/i);
  });

  it('has two more tellings for every cause a game names, in both languages, none like another', () => {
    expect(own('ro').length).toBeGreaterThan(25);
    expect(Object.keys(EN).sort()).toEqual(Object.keys(RO).sort());
    for (const [locale, set] of [['ro', RO], ['en', EN]] as const) {
      for (const [what, said] of own(locale)) {
        expect(set[what], what).toBeDefined();
        const all = [said, ...set[what]!.map(([title, hint]) => ({ title, hint }))];
        expect(new Set(all.map((x) => x.title)).size, `${locale} ${what}`).toBe(3);
        expect(new Set(all.map((x) => x.hint)).size, `${locale} ${what}`).toBe(3);
      }
      for (const [what, two] of Object.entries(set)) for (const [title, advice] of two) {
        expect(title.length, what).toBeLessThanOrEqual(40);
        // no longer than a game's own advice may be, no blame and no hurry
        expect(advice.length, what).toBeLessThanOrEqual(110);
        expect(`${title} ${advice}`, what).not.toMatch(/din nou acum|vina|greșit|trebuia|fault|should have|wrong|hurry up|repede acum/i);
      }
    }
  });
});
