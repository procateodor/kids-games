import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { stage } from '../../kit/stage';
import { PAD_KEY } from '../../kit/TouchPad';
import type { Locale } from '../../kit/types';
import { BOOK } from '../dev/testing';
import { layBoard } from '../engine/board';
import { WORDS_LEVELS, wordsModule } from '../index';
import { STRINGS } from '../strings';
import { fetchTable } from './table';
import { KEY, WordsGame } from './WordsGame';

const wordsOf = (loc: Locale, id: string) => layBoard(BOOK[loc].rounds.get(id)![0]!).slots.map((s) => s.word);

beforeAll(async () => {
  // jsdom has no 2D canvas: the board stays blank and the rest of the game still works
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  await Promise.all([fetchTable('ro'), fetchTable('en')]);
});
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const board = () => screen.getByRole('img', { name: /Litere:|Letters:|Lada|crate/ }).getAttribute('aria-label')!;
const go = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const begin = () => { fireEvent.click(screen.getByRole('button', { name: 'Start' })); go(3300); };
const key = (k: string) => fireEvent.keyDown(window, { key: k });

describe('WordsGame', () => {
  test('says what to do before the start, then is played from the keyboard to the end', () => {
    const onFinish = vi.fn();
    render(<WordsGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={onFinish} hearts={4} />);
    expect(screen.getByRole('dialog', { name: 'Primul cuvânt' })).toBeInTheDocument();
    expect(screen.getByText(/^Găsește cuvintele din poze\./)).toBeInTheDocument();
    expect(screen.getByText('Fără să apeși becul')).toBeInTheDocument();
    // (two boards of one word each)
    const [a, b] = BOOK.ro.rounds.get('u1-1')!.map((r) => layBoard(r).slots[0]!.word) as [string, string];
    expect(board()).toContain(`Cuvântul 1: ${a[0]!.toUpperCase()} `);
    expect(board()).toContain(BOOK.ro.clues[a]);
    begin();
    for (const c of a) key(c);
    key('Enter');
    go(2500);
    expect(board()).toMatch(/Găsite 1 din 2/);
    for (const c of b.toUpperCase()) key(c);
    key('Enter');
    go(6000);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ won: true, stars: 3, levelId: 'u1-1' }));
  });

  test('the bulb a friend offers says that it is free, and the star for no help stays (D-275)', () => {
    const onFinish = vi.fn();
    render(<WordsGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={onFinish} />);
    begin();
    stage.step = 3;
    try {
      go(500);
      fireEvent.click(screen.getByRole('button', { name: 'Cere ajutor, fără să te coste steaua' }));
      go(500);
    } finally { stage.step = 0; }
    go(500);
    expect(screen.getByRole('button', { name: 'Cere ajutor' })).toBeInTheDocument();
    for (const word of BOOK.ro.rounds.get('u1-1')!.map((r) => layBoard(r).slots[0]!.word)) { for (const c of word) key(c); key('Enter'); go(3500); }
    go(4000);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ won: true, stars: 3 }));
  });

  test('the leaves a level lost gives the next try are its own: said as any leaves are, and none in the endless crate (D-275)', () => {
    const plain = render(<WordsGame mode="adventure" levelId="u8-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText(/^Ai 3 frunze: una cade la o încercare goală/)).toBeInTheDocument();
    plain.unmount();
    const eased = render(<WordsGame mode="adventure" levelId="u8-1" locale="ro" help={4} onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByText(/^Ai 7 frunze: una cade la o încercare goală/)).toBeInTheDocument();
    begin();
    expect(board()).toMatch(/7 frunze/);
    eased.unmount();
    render(<WordsGame mode="endless" difficulty="calm" locale="ro" help={4} onExit={() => {}} onFinish={() => {}} />);
    begin(); go(3000);
    expect(board()).toMatch(/42 de litere în sac/);
  });

  test('is played with a screen reader’s buttons: each letter named, the word said ready, the find told', () => {
    render(<WordsGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    begin();
    const word = wordsOf('en', 'u1-1')[0]!.toUpperCase();
    const group = within(screen.getByRole('group', { name: 'The letters' }));
    for (const c of word) fireEvent.click(group.getByRole('button', { name: new RegExp(`^${c}(,|$)`) }));
    go(100);
    expect(group.getByRole('button', { name: `${word.slice(-1)}, chosen` })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(group.getByRole('button', { name: 'The word is ready' }));
    go(1500);
    expect(board()).toMatch(/Found 1 of 2/);
  });

  test('P is a letter and Escape the pause', () => {
    render(<WordsGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    begin();
    key('p');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    go(100);
    expect(screen.getByRole('button', { name: 'P, chosen' })).toBeInTheDocument();
    key('Backspace'); go(100);
    expect(screen.getByRole('button', { name: 'P' })).toBeInTheDocument();
    key('Escape');
    expect(screen.getByRole('dialog', { name: 'Paused' })).toBeInTheDocument();
  });

  test('a friend’s sentence is read in the board’s label, its gap a pause', () => {
    render(<WordsGame mode="adventure" levelId="u7-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    begin(); go(200);
    const said = BOOK.ro.rounds.get('u7-1')![0]!.text!;
    expect(board()).toContain(said.replace('____', '…'));
  });

  test('endless lists what the sack holds; its keys shake the crate and ask a friend', () => {
    render(<WordsGame mode="endless" difficulty="calm" bestScore={90} locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Fără sfârșit · Liniștit' })).toBeInTheDocument();
    begin(); go(3000);
    expect(board()).toMatch(/De sus în jos: .+ 42 de litere în sac/);
    fireEvent.click(screen.getByRole('button', { name: 'Cere ajutor' }));
    fireEvent.click(screen.getByRole('button', { name: 'Scutură lada' }));
    go(3000);
    expect(board()).toMatch(/42 de litere în sac/);
  });
});

describe('the words game for the registry', () => {
  test('every level is in the layout, with its goal in both languages', () => {
    expect(wordsModule.layout.flatMap((l) => l.levels)).toEqual(WORDS_LEVELS.map((l) => l.id));
    for (const l of WORDS_LEVELS) for (const loc of ['ro', 'en'] as const) expect(l.goal[loc], l.id).toMatch(/^\p{Lu}.{10,70}\.$/u);
  });
  test('its keys are the kit’s size, and both languages say the same things', () => {
    expect(KEY).toBe(PAD_KEY);
    expect(Object.keys(STRINGS.ro)).toEqual(Object.keys(STRINGS.en));
    expect(Object.keys(STRINGS.ro.say)).toEqual(Object.keys(STRINGS.en.say));
  });
});
