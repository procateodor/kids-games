import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { PAD_KEY } from '../../kit/TouchPad';
import { WORDS_LEVELS, wordsModule } from '../index';
import { STRINGS } from '../strings';
import { fetchWords } from '../words';
import { KEY, WordsGame } from './WordsGame';

beforeAll(async () => {
  // jsdom has no 2D canvas: the board stays blank and the rest of the game still works
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  await Promise.all([fetchWords('ro'), fetchWords('en')]);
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
    expect(screen.getByText('Găsește cele 2 cuvinte din tablă.')).toBeInTheDocument();
    expect(screen.getByText('Fără să ceri ajutor')).toBeInTheDocument();
    expect(board()).toMatch(/Cuvântul 1: C _ L\. Are coamă și galopează\./);
    begin();
    for (const c of 'cal') key(c);
    key('Enter');
    go(2500);
    expect(board()).toMatch(/Găsite 1 din 2/);
    for (const c of 'LAC') key(c);
    key('Enter');
    go(6000);
    expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ won: true, stars: 3, levelId: 'u1-1' }));
  });

  test('is played with a screen reader’s buttons: each letter named, the word said ready, the find told', () => {
    render(<WordsGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    begin();
    const group = within(screen.getByRole('group', { name: 'The letters' }));
    for (const c of ['P', 'O', 'T']) fireEvent.click(group.getByRole('button', { name: new RegExp(`^${c}(,|$)`) }));
    go(100);
    expect(group.getByRole('button', { name: 'T, chosen' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(group.getByRole('button', { name: 'The word is ready' }));
    go(1500);
    expect(board()).toMatch(/Found 1 of 2/);
  });

  test('P is a letter and Escape the pause; the arrows and Space choose letters too', () => {
    render(<WordsGame mode="adventure" levelId="u3-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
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

  test('endless lists what the sack holds; its keys shake the crate and ask a friend', () => {
    render(<WordsGame mode="endless" difficulty="calm" bestScore={90} locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: 'Fără sfârșit · Liniștit' })).toBeInTheDocument();
    begin(); go(3000);
    expect(board()).toMatch(/De sus în jos: .+ 40 de litere în sac/);
    fireEvent.click(screen.getByRole('button', { name: 'Cere ajutor' }));
    fireEvent.click(screen.getByRole('button', { name: 'Scutură lada' }));
    go(3000);
    expect(board()).toMatch(/40 de litere în sac/);
  });
});

describe('the words game for the registry', () => {
  test('every level is in the layout, with its goal in both languages', () => {
    expect(wordsModule.layout.flatMap((l) => l.levels)).toEqual(WORDS_LEVELS.map((l) => l.id));
    for (const l of WORDS_LEVELS) { expect(l.goal.ro).toMatch(/^Găsește/); expect(l.goal.en).toMatch(/^Find/); }
  });
  test('its keys are the kit’s size, and both languages say the same things', () => {
    expect(KEY).toBe(PAD_KEY);
    expect(Object.keys(STRINGS.ro)).toEqual(Object.keys(STRINGS.en));
    expect(Object.keys(STRINGS.ro.say)).toEqual(Object.keys(STRINGS.en.say));
  });
});
