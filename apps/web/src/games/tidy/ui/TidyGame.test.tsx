import { act, fireEvent, render, screen } from '@testing-library/react';
import { ruleOf } from '../engine/deal';
import type { Thing } from '../engine/types';
import { TIDY_GAME_ID, TIDY_LAYOUT, TIDY_LEVELS, tidyModule } from '../index';
import { TIDY_LEVEL_COUNT } from '../count';
import { LOOKS } from '../looks';
import { STRINGS } from '../strings';
import { TidyGame } from './TidyGame';

// a whole level is played with the keys here, frame by frame: more than vitest's five seconds on a busy machine
vi.setConfig({ testTimeout: 120_000 });

// jsdom has no 2D canvas: the pantry stays blank and the rest of the game still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

/** Time passes a little at a time, as frames do: the countdown and the loop go on between renders. */
const wait = (ms: number) => { for (let at = 0; at < ms; at += 200) act(() => { vi.advanceTimersByTime(200); }); };
const board = (): string => screen.getByRole('img', { name: /^(Cămara|The pantry)/ }).getAttribute('aria-label') ?? '';

describe('TidyGame', () => {
  test('shows the level, its goal, its tip and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<TidyGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} seed={3} />);
    expect(screen.getByRole('dialog', { name: 'Două culori' })).toBeInTheDocument();
    expect(screen.getByText('Pune la locul lor 10 lucruri.')).toBeInTheDocument();
    expect(screen.getByText('2 runde, fiecare cu etichete noi.')).toBeInTheDocument();
    expect(screen.getByText(/Trage fiecare jucărie în borcanul/)).toBeInTheDocument();
    expect(screen.getByText('Fă 300 de puncte')).toBeInTheDocument();
    expect(screen.getByText('Cel mult 2 greșeli')).toBeInTheDocument();
    // what the labels ask for is said in words: nothing is written on the picture
    expect(board()).toMatch(/^Cămara\. Runda 1 din 2\. Etichetele cer: 1: cele (roșii|albastre|galbene|verzi); 2: cele (roșii|albastre|galbene|verzi)\. Au rămas 4 lucruri pe masă\. Scor 0\.$/);
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    wait(3400);
    // Space and Enter lift and let go here, the digits put straight in and the arrows move the ring: none of them pauses
    for (const key of ['ArrowRight', 'ArrowDown', 'a', 'w', ' ', 'ArrowLeft', 'Backspace', 'Enter', '4', '9']) fireEvent.keyDown(window, { key });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyUp(window, { key: ' ' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(board()).toMatch(/^Cămara, în pauză\. Runda 1 din 2\./);
    // a pause puts the thing in hand back
    expect(board()).not.toContain('În mână');
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('the keys alone play a whole level: lift, choose, drop, or a number straight in; it ends won with its stars', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<TidyGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={onFinish} seed={3} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3400);
    const left = (): number => Number(/(\d+) things? left/.exec(board())?.[1] ?? -1);
    expect(left()).toBe(4);
    // lifted with Space: the board's description says what is in hand
    fireEvent.keyDown(window, { key: ' ' });
    wait(1800);
    expect(board()).toMatch(/In hand: a (red|blue|yellow|green) (ball|block|triangle|star|heart)\./);
    fireEvent.keyDown(window, { key: 'Backspace' });
    wait(1800);
    expect(board()).not.toContain('In hand');
    // every thing is tried in jar 1 and then in jar 2: one of them is its own
    for (let i = 0; i < 80 && !onFinish.mock.calls.length; i++) {
      fireEvent.keyDown(window, { key: i % 2 ? '2' : '1' });
      wait(i % 2 ? 2400 : 200);
    }
    expect(onFinish).toHaveBeenCalledTimes(1);
    const outcome = onFinish.mock.calls[0]![0];
    expect(outcome).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, foodEaten: 10 });
    expect(outcome.stars).toBeGreaterThanOrEqual(1);
    wait(3200);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('a level on the moving shelf with golden things says so, in English too', () => {
    render(<TidyGame mode="adventure" levelId="u4-7" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: TIDY_LEVELS.find((l) => l.id === 'u4-7')!.title.en })).toBeInTheDocument();
    expect(screen.getByText(/^Put \d+ things away where they belong\.$/)).toBeInTheDocument();
    expect(screen.getByText('Things ride the shelf. What you miss comes round again, but counts as a slip.')).toBeInTheDocument();
    expect(screen.getByText('Golden things: three times the points.')).toBeInTheDocument();
    expect(screen.getByText(/^Score \d+ points$/)).toBeInTheDocument();
    expect(screen.getByText('3 slips at most')).toBeInTheDocument();
    expect(board()).toMatch(/^The pantry\. Round 1 of \d\. The labels ask for: 1: .+; 2: .+\. \d+ things left on the moving shelf\. Score 0\.$/);
  });

  test('the containers open with stars; the first is chosen', () => {
    render(<TidyGame mode="adventure" levelId="u2-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'Your jars' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Glass Jars' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Wicker Baskets. Opens at 24 stars won in this game.' })).toHaveAttribute('aria-disabled', 'true');
    expect(LOOKS.map((l) => l.stars)).toEqual([0, 24, 72, 132]);
    expect(LOOKS.at(-1)!.stars).toBeLessThanOrEqual(TIDY_LEVELS.length * 3);
  });

  test('an unknown level falls back to the first, and a pause from the bar works with the mouse', () => {
    vi.useFakeTimers();
    render(<TidyGame mode="adventure" levelId="nope" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Two Colours' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    wait(3400);
    fireEvent.click(screen.getAllByRole('button', { name: 'Pause' }).at(-1)!);
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
    vi.useRealTimers();
  });
});

describe('The Pantry’s words', () => {
  const thing = (part: Partial<Thing>): Thing => ({ id: 1, hue: -1, size: 1, shape: -1, food: -1, golden: false, slot: 0, x: 0, px: 0, laps: 0, wrongs: 0, ...part });

  test('count in both languages', () => {
    const { ro, en } = STRINGS;
    expect(ro.goal(1)).toBe('Pune la locul lor 1 lucru.');
    expect(ro.goal(24)).toBe('Pune la locul lor 24 de lucruri.');
    expect(en.goal(1)).toBe('Put 1 thing away where they belong.');
    expect(ro.rounds(3)).toBe('3 runde, fiecare cu etichete noi.');
    expect(en.rounds(2)).toBe('2 rounds, each with new labels.');
    expect(ro.starScore(120)).toBe('Fă 120 de puncte');
    expect([ro.starMisses(0), ro.starMisses(1), ro.starMisses(2)]).toEqual(['Nicio greșeală', 'Cel mult o greșeală', 'Cel mult 2 greșeli']);
    expect([en.starMisses(0), en.starMisses(1), en.starMisses(2)]).toEqual(['Not a single slip', 'One slip at most', '2 slips at most']);
    expect([ro.sorted(0), ro.sorted(1), ro.sorted(5), ro.sorted(20)]).toEqual(['Bine! Totul e la locul lui.', 'Bine! A mai rămas un lucru.', 'Bine! Au mai rămas 5 lucruri.', 'Bine! Au mai rămas 20 de lucruri.']);
    expect([en.sorted(0), en.sorted(1), en.sorted(5)]).toEqual(['Good! Everything is in its place.', 'Good! 1 thing left.', 'Good! 5 things left.']);
    expect(ro.looks.locked(24)).toBe('Se deschide la 24 de stele câștigate în joc.');
    expect(ro.combo(3)).toBe('Combo ×3');
    expect(en.combo(5)).toBe('Combo ×5');
  });

  test('say what a label asks for and what is in hand', () => {
    const { ro, en } = STRINGS;
    expect([ro.sign(ruleOf({ hue: 0 })), en.sign(ruleOf({ hue: 0 }))]).toEqual(['cele roșii', 'red things']);
    expect([ro.sign(ruleOf({ size: 0 })), en.sign(ruleOf({ size: 2 }))]).toEqual(['cele mici', 'large things']);
    expect([ro.sign(ruleOf({ shape: 3 })), en.sign(ruleOf({ shape: 4 }))]).toEqual(['stelele', 'hearts']);
    expect([ro.sign(ruleOf({ food: 0 })), en.sign(ruleOf({ food: 2 }))]).toEqual(['merele', 'strawberries']);
    expect([ro.sign(ruleOf({ hue: 1, shape: 2 })), en.sign(ruleOf({ hue: 1, shape: 2 }))]).toEqual(['triunghiurile albastre', 'blue triangles']);
    expect([ro.sign(ruleOf({ hue: 3, size: 2 })), en.sign(ruleOf({ hue: 3, size: 2 }))]).toEqual(['cele verzi și mari', 'large green things']);
    expect([ro.sign(ruleOf({ food: 1, size: 0 })), en.sign(ruleOf({ food: 1, size: 0 }))]).toEqual(['morcovii mici', 'small carrots']);
    expect([ro.sign(ruleOf({ hue: 2, count: 3 })), en.sign(ruleOf({ hue: 2, count: 3 }))]).toEqual(['cele galbene, 3 locuri', 'yellow things, room for 3']);
    expect([ro.sign(ruleOf({ count: 1 })), en.sign(ruleOf({ count: 4 }))]).toEqual(['orice, un loc', 'anything, room for 4']);
    expect([ro.sign(ruleOf({ other: true })), en.sign(ruleOf({ other: true }))]).toEqual(['ce nu se potrivește nicăieri', 'whatever fits no label']);

    expect([ro.thing(thing({ hue: 0, shape: 0 }), true), en.thing(thing({ hue: 0, shape: 0, size: 0 }), true)]).toEqual(['o minge roșie mijlocie', 'a small red ball']);
    expect([ro.thing(thing({ hue: 1, shape: 1 }), false), en.thing(thing({ hue: 1, shape: 1 }), false)]).toEqual(['un cub albastru', 'a blue block']);
    expect([ro.thing(thing({ hue: 2, shape: 3, size: 2 }), true), en.thing(thing({ hue: 2, shape: 3 }), false)]).toEqual(['o stea galbenă mare', 'a yellow star']);
    expect([ro.thing(thing({ hue: 3, shape: 4, size: 0 }), true), ro.thing(thing({ hue: 3, shape: 2, size: 0 }), true)]).toEqual(['o inimă verde mică', 'un triunghi verde mic']);
    expect([ro.thing(thing({ food: 0 }), false), en.thing(thing({ food: 0 }), false), en.thing(thing({ food: 3 }), false)]).toEqual(['un măr', 'an apple', 'an acorn']);
    expect([ro.thing(thing({ food: 2, golden: true }), false), en.thing(thing({ food: 1, golden: true, size: 2 }), true)]).toEqual(['o căpșună aurie', 'a golden large carrot']);
    expect(ro.thing(thing({ food: 1, golden: true, size: 2 }), true)).toBe('un morcov mare auriu');
    expect(ro.lifted('un măr')).toBe('În mână: un măr.');
    expect(ro.wrong('un măr', 'morcovii', false)).toBe('Nu acolo: eticheta cere morcovii, iar tu ai un măr. Încearcă alt borcan.');
    expect(ro.wrong('un măr', ro.sign(ruleOf({ food: 0, count: 3 })), true)).toBe('Borcanul acesta e plin. Numără punctele și caută altul.');
    expect(ro.sorted(2)).toBe('Bine! Au mai rămas două lucruri.');
    expect(en.wrong('an apple', 'carrots', true)).toBe('This jar is full. Count the dots and find another.');
    expect(en.hinted(2)).toBe('Look where it goes: jar 2 is glowing.');
    expect(ro.newLabels(2, ['merele', 'morcovii'], true)).toBe('Runda 2. Etichete noi: 1: merele; 2: morcovii. Lucrurile vin pe raft.');
    expect(en.newLabels(3, ['red things'], false)).toBe('Round 3. New labels: 1: red things.');
    expect([ro, en].map((t) => t.newLabels(2, ['x'], false, false))).toEqual(['Runda 2. Etichete: 1: x.', 'Round 2. Labels: 1: x.']);
    expect([ro.roundDone(true), en.roundDone(false)]).toEqual(['Rundă curată, fără nicio greșeală!', 'The round is done.']);
  });

  test('shout a word or two beside the bar, and describe the board for a screen reader', () => {
    const { ro, en } = STRINGS;
    // what is shouted beside the bar is a word or two: a phone held sideways has room for no more
    for (const t of [ro, en]) {
      for (const text of Object.values(t.short)) {
        expect(text.split(' ').length).toBeLessThanOrEqual(3);
        expect(text.length).toBeLessThanOrEqual(16);
      }
    }
    expect(ro.boardLabel({ round: 1, rounds: 1, signs: ['cele roșii', 'cele albastre'], held: 'o minge roșie', left: 1, shelf: false, score: 40, paused: false }))
      .toBe('Cămara. Etichetele cer: 1: cele roșii; 2: cele albastre. În mână: o minge roșie. A rămas un lucru pe masă. Scor 40.');
    expect(ro.boardLabel({ round: 2, rounds: 3, signs: ['merele'], held: null, left: 20, shelf: true, score: 0, paused: true }))
      .toBe('Cămara, în pauză. Runda 2 din 3. Etichetele cer: 1: merele. Au rămas 20 de lucruri pe raftul care merge. Scor 0.');
    expect(en.boardLabel({ round: 1, rounds: 2, signs: ['apples', 'carrots'], held: 'an apple', left: 1, shelf: true, score: 10, paused: false }))
      .toBe('The pantry. Round 1 of 2. The labels ask for: 1: apples; 2: carrots. In hand: an apple. 1 thing left on the moving shelf. Score 10.');
  });
});

describe('The Pantry for the registry', () => {
  test('lists 64 levels in eight units of eight, each with its goal in both languages', () => {
    expect(TIDY_GAME_ID).toBe('camara');
    expect(TIDY_LEVEL_COUNT).toBe(64);
    expect(TIDY_LEVELS).toHaveLength(TIDY_LEVEL_COUNT);
    expect(TIDY_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8, 8, 8, 8, 8, 8]);
    expect(TIDY_LAYOUT.map((u) => u.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `unit-${n}`));
    expect(TIDY_LAYOUT.flatMap((u) => u.levels)).toEqual(TIDY_LEVELS.map((l) => l.id));
    expect(TIDY_LEVELS[0]!.goal).toEqual({ ro: 'Pune la locul lor 10 lucruri.', en: 'Put 10 things away where they belong.' });
    expect(TIDY_LEVELS[63]!.goal.en).toMatch(/^Put \d+ things away where they belong\./);
    expect(TIDY_LEVELS.find((l) => l.id === 'u3-1')!.goal.ro).toMatch(/^Pune la locul lor \d+ (de )?lucruri\. Lucrurile vin pe raft\./);
    expect(TIDY_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `u${n}-8`));
    for (const l of TIDY_LEVELS) for (const text of [l.title.ro, l.title.en, l.goal.ro, l.goal.en]) expect(text.length).toBeGreaterThan(3);
  });

  test('is a game of levels only, and a gentle one', () => {
    expect(tidyModule.endless).toBeUndefined();
    expect(tidyModule.gentle).toBe(true);
    expect(tidyModule.Game).toBe(TidyGame);
    expect(tidyModule.units).toHaveLength(8);
    const tones = tidyModule.units.map((u) => u.tone);
    for (const tone of tones) expect(['brand', 'green', 'blue', 'gold', 'purple', 'streak']).toContain(tone);
    for (let i = 1; i < tones.length; i++) expect(tones[i]).not.toBe(tones[i - 1]);
    for (const u of tidyModule.units) {
      expect(u.title.ro.length).toBeGreaterThan(3);
      expect(u.about.en.length).toBeGreaterThan(10);
      expect(u.friends).toHaveLength(2);
      expect(u.friends[0].who).not.toBe(u.friends[1].who);
    }
  });
});
