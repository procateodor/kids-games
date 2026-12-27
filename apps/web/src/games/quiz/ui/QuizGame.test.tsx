import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Locale } from '../../kit/types';
import { NEXT_AFTER, STEP_MS } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { Question } from '../engine/types';
import { QUIZ_GAME_ID, QUIZ_LEVELS } from '../index';
import { LOOKS } from '../looks';
import { drawRound } from '../questions/draw';
import { LETTERS, STRINGS } from '../strings';
import { QuizGame, readyBank } from './QuizGame';

// jsdom has no 2D canvas; the quiz paints nothing on it anyway
beforeAll(async () => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  await readyBank('ro');
});

/** The 3-2-1: each number is a timer of its own, set once the last has shown. */
const countDown = () => { for (let i = 0; i < 8; i++) act(() => { vi.advanceTimersByTime(400); }); };
const wait = (ms: number) => { for (let t = 0; t < ms; t += 100) act(() => { vi.advanceTimersByTime(100); }); };
/** Long enough for „next” to be taken. */
const AFTER = Math.ceil(NEXT_AFTER * STEP_MS) + 200;
const said = () => document.querySelector('p.sr-only[aria-live="polite"][aria-atomic]')?.textContent ?? '';
const boardLabel = () => screen.getByRole('img', { name: /Scor \d+\.$|Score \d+\.$/ }).getAttribute('aria-label') ?? '';
const answers = () => Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-answer]'));
const onward = () => document.querySelector<HTMLButtonElement>('button[data-onward]')!;
const heading = () => document.querySelector<HTMLElement>('[data-board] h2')!;
/** The round a fixed seed deals: the game deals the same one. */
async function roundOf(id: string, locale: Locale, seed: number): Promise<Question[]> {
  return drawRound(levelById(id)!, { locale, seed, bank: await readyBank(locale) });
}
const press = (key: string) => fireEvent.keyDown(window, { key });

describe('QuizGame', () => {
  test('fetches the language\'s bank of facts first, then shows the round', async () => {
    render(<QuizGame mode="adventure" levelId="u2-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={1} />);
    expect(screen.getByRole('status')).toHaveTextContent('Getting the questions ready…');
    expect(document.querySelector(`[data-game="${QUIZ_GAME_ID}"]`)).toBeInTheDocument();
    expect(await screen.findByRole('dialog', { name: levelById('u2-1')!.title.en })).toBeInTheDocument();
    expect(screen.queryByText('Getting the questions ready…')).not.toBeInTheDocument();
  });

  test('shows the round, its goal and its star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    render(<QuizGame mode="adventure" levelId="u1-1" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} seed={3} />);
    expect(screen.getByRole('dialog', { name: levelById('u1-1')!.title.ro })).toBeInTheDocument();
    expect(screen.getByText('Răspunde corect la cel puțin 5 din 7 întrebări.')).toBeInTheDocument();
    // (the line's whole text: a little word tied on by a hyphen stands in a span of its own, kit/whole.tsx)
    expect(screen.getByText((_, e) => !!e?.matches('li > span') && e.textContent === 'Fără ceas: gândește-te în voie.')).toBeInTheDocument();
    expect(screen.getByText('Câștigă runda: 5 din 7 corecte')).toBeInTheDocument();
    expect(screen.getByText('Toate cele 7 corecte')).toBeInTheDocument();
    expect(screen.getByText('Câștigă fără niciun ajutor')).toBeInTheDocument();
    // the first rounds have no helps yet, and say nothing of them
    expect(screen.queryByText(/^(Două ajutoare|Un ajutor), /)).not.toBeInTheDocument();
    expect(screen.getByText('Tastele 1–4 sau A–D aleg răspunsul. Săgețile mută, Enter apasă.')).toBeInTheDocument();
    expect(boardLabel()).toBe('Întrebarea 1 din 7. 0 răspunsuri corecte. Scor 0.');
    // nothing of the round is shown behind the start panel
    expect(document.querySelector('[data-board]')).not.toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    countDown();
    // the question takes the focus, so a screen reader reads it
    expect(heading()).toHaveFocus();
    expect(heading()).toHaveTextContent(/^Întrebarea 1 din 7/);
    expect(answers()).toHaveLength(4);
    // Space is a key of the table here: it does not pause
    press(' ');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    press('Escape');
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(boardLabel()).toMatch(/^Pauză\. Întrebarea 1 din 7\./);
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    // under the menu the table takes no press and no focus
    expect(document.querySelector('[data-board]')).toHaveAttribute('inert');
    press('Escape');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    press('p');
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('after a lost round three of the questions missed come back on the next try, and no others of it', async () => {
    const facts = (await readyBank('en')).get('ani-food')!;
    vi.useFakeTimers();
    render(<QuizGame mode="adventure" levelId="u2-2" locale="en" onExit={() => {}} onFinish={() => {}} hearts={3} />);
    /** Plays the round with every answer wrong; the questions it asked. */
    const loseAll = () => {
      countDown();
      const asked: string[] = [];
      for (let i = 0; i < 7; i++) {
        const fact = facts.find((f) => heading().textContent!.includes(f.q))!;
        asked.push(fact.id);
        fireEvent.click(answers().find((a) => !a.textContent!.includes(fact.right))!);
        wait(AFTER);
        fireEvent.click(onward());
        wait(200);
      }
      wait(AFTER);
      fireEvent.click(screen.getByRole('button', { name: 'Done' }));
      wait(3200);
      return asked;
    };
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    const first = loseAll();
    fireEvent.click(screen.getByRole('button', { name: STRINGS.en.retry }));
    const second = loseAll();
    expect(second.filter((id) => first.includes(id))).toHaveLength(3);
    vi.useRealTimers();
  });

  test('a round lost begins the next time with a chance: a wrong answer goes and the question waits', async () => {
    const [q] = await roundOf('u1-1', 'ro', 3);
    vi.useFakeTimers();
    render(<QuizGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} seed={3} help={1} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    expect(screen.getByText(STRINGS.ro.boost.chance.name)).toBeInTheDocument();
    const wrong = (q!.right + 1) % 4;
    answers()[wrong]!.focus();
    fireEvent.click(answers()[wrong]!);
    wait(200);
    expect(heading()).toHaveFocus();
    expect(said()).toBe(STRINGS.ro.saidSpared(q!.options[wrong]!));
    expect(answers()[wrong]).toBeDisabled();
    expect(heading()).toHaveTextContent(q!.text);
    expect(onward()).toBeNull();
    fireEvent.click(answers()[q!.right]!);
    wait(200);
    expect(onward()).not.toBeNull();
  });

  test('a big round and its helps are told, in English too', async () => {
    await readyBank('en');
    render(<QuizGame mode="adventure" levelId="u4-8" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: levelById('u4-8')!.title.en })).toBeInTheDocument();
    expect(screen.getByText('Answer at least 7 of 10 questions right.')).toBeInTheDocument();
    expect(screen.getByText('No clock: take your time.')).toBeInTheDocument();
    expect(screen.getByText('Two helps, each to use once.')).toBeInTheDocument();
    expect(screen.getByText('Win the round: 7 of 10 right')).toBeInTheDocument();
    expect(screen.getByText('All 10 right')).toBeInTheDocument();
    expect(boardLabel()).toBe('Question 1 of 10. 0 right answers. Score 0.');
  });

  test('the cards\' looks open with stars; paper is chosen first', () => {
    render(<QuizGame mode="adventure" levelId="u2-1" locale="en" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('radiogroup', { name: 'The cards' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Paper' })).toBeChecked();
    expect(screen.getByRole('radio', { name: /^Chalkboard\. Opens at 24 stars/ })).toHaveAttribute('aria-disabled', 'true');
    expect(LOOKS.map((l) => l.stars)).toEqual([0, 24, 72, 132]);
    expect(LOOKS.at(-1)!.stars).toBeLessThanOrEqual(QUIZ_LEVELS.length * 3);
  });

  test('an unknown round falls back to the first', () => {
    render(<QuizGame mode="adventure" levelId="nope" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: LEVELS[0]!.title.ro })).toBeInTheDocument();
  });
});

describe('a round played through', () => {
  test('with the bot: seven right answers, three stars, and the result says so', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<QuizGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={onFinish} onNext={() => {}} autopilot seed={5} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    for (let i = 0; i < 200 && !onFinish.mock.calls.length; i++) act(() => { vi.advanceTimersByTime(250); });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-1', won: true, stars: 3, score: 250, foodEaten: 7, powerUpsUsed: 0, xp: 25 });
    // every dot is a right one, and the row of sparks stands at seven
    expect(document.querySelectorAll('[data-dot="right"]')).toHaveLength(7);
    expect(document.querySelector('[data-sparks]')).toHaveAttribute('data-sparks', '7');
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Level complete!')).toBeInTheDocument();
    expect(screen.getByText('7/7')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next level' })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('with the keys alone: digits and letters answer, Enter goes on, 5 and 6 are the helps, the arrows move among the keys', async () => {
    const qs = await roundOf('u1-4', 'ro', 5);
    const t = STRINGS.ro;
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<QuizGame mode="adventure" levelId="u1-4" locale="ro" onExit={() => {}} onFinish={onFinish} seed={5} />);
    expect(screen.getByText('Două ajutoare, fiecare o singură dată.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();

    // question 1, answered right with its digit
    let q = qs[0]!;
    expect(heading()).toHaveTextContent(q.text);
    expect(answers().map((b) => b.textContent)).toEqual(q.options.map((o, i) => `${LETTERS[i]}${LETTERS[i]}. ${o}`));
    press(String(q.right + 1));
    wait(200);
    const feedback = () => document.querySelector('[data-feedback]')!;
    expect(feedback()).toHaveAttribute('data-feedback', 'right');
    expect(within(feedback() as HTMLElement).getByText('Corect!')).toBeInTheDocument();
    expect(within(feedback() as HTMLElement).getByText('+10 puncte')).toBeInTheDocument();
    expect(within(feedback() as HTMLElement).getByText(q.why)).toBeInTheDocument();
    expect(said()).toBe(`Corect! 10 puncte. ${q.why}`);
    // the right answer is marked by more than its colour, and nothing more can be picked
    expect(answers()[q.right]).toHaveAttribute('data-state', 'right');
    expect(answers()[q.right]).toHaveTextContent('(răspunsul corect)');
    expect(answers().every((b) => b.disabled)).toBe(true);
    // the focus is on the key that goes on; a second press of the answer's key does nothing
    expect(onward()).toHaveFocus();
    expect(onward()).toHaveTextContent('Mai departe');
    press(String(q.right + 1));
    wait(AFTER);
    expect(heading()).toHaveTextContent(/^Întrebarea 1 din 7/);
    fireEvent.click(onward());
    wait(200);

    // question 2, answered otherwise with a letter: never „wrong”, always „almost” and the fact
    q = qs[1]!;
    expect(heading()).toHaveTextContent(/^Întrebarea 2 din 7/);
    expect(heading()).toHaveFocus();
    const miss = (q.right + 1) % 4;
    press(LETTERS[miss]!.toLowerCase());
    wait(200);
    expect(feedback()).toHaveAttribute('data-feedback', 'almost');
    expect(within(feedback() as HTMLElement).getByText('Aproape!')).toBeInTheDocument();
    expect(within(feedback() as HTMLElement).getByText(`Răspunsul corect: ${q.options[q.right]}`)).toBeInTheDocument();
    expect(said()).toBe(`Aproape! Răspunsul corect: ${q.options[q.right]}. ${q.why}`);
    expect(answers()[miss]).toHaveAttribute('data-state', 'yours');
    expect(answers()[miss]).toHaveTextContent('(alegerea ta)');
    expect(answers()[q.right]).toHaveAttribute('data-state', 'right');
    expect(document.body.textContent).not.toMatch(/Greșit|greșeală/);
    expect(document.querySelector('[data-sparks]')).toHaveAttribute('data-sparks', '0');
    // Enter goes on, wherever the focus is
    wait(AFTER);
    press('Enter');
    wait(200);

    // question 3: „half” takes two wrong answers away
    q = qs[2]!;
    expect(heading()).toHaveTextContent(/^Întrebarea 3 din 7/);
    press('5');
    wait(200);
    const out = answers().filter((b) => b.dataset.state === 'out');
    expect(out).toHaveLength(2);
    expect(out.every((b) => b.disabled && b.textContent!.includes('(scos)'))).toBe(true);
    expect(answers()[q.right]).not.toBeDisabled();
    expect(said()).toMatch(/^Două răspunsuri greșite au fost scoase\. Au rămas [A-D] și [A-D]\.$/);
    expect(document.querySelector('button[data-help="half"]')).toBeDisabled();
    expect(document.querySelector('button[data-help="half"]')).toHaveTextContent('folosit');
    // the friend thinks, then points, and says how sure a friend is
    press('6');
    wait(200);
    expect(document.querySelector('[data-hint]')).toHaveAttribute('data-hint', 'thinking');
    expect(document.querySelector('[data-hint]')).toHaveTextContent('Țup se gândește…');
    expect(answers().some((b) => b.dataset.state === 'hinted')).toBe(false);
    wait(1200);
    expect(document.querySelector('[data-hint]')).toHaveAttribute('data-hint', 'said');
    expect(document.querySelector('[data-hint]')).toHaveTextContent(/^Țup crede că e [A-D]\.Un prieten are dreptate de 4 ori din 5, nu de fiecare dată\.$/);
    const hinted = answers().filter((b) => b.dataset.state === 'hinted');
    expect(hinted).toHaveLength(1);
    // the friend stands on the answer it points to: a mark that is not a colour
    expect(hinted[0]!.querySelector('svg')).toBeInTheDocument();
    expect(answers().filter((b) => b.dataset.state !== 'hinted').every((b) => !b.querySelector('svg'))).toBe(true);
    expect(hinted[0]).not.toBeDisabled();
    expect(said()).toMatch(/^Țup crede că e [A-D]: .+\. Un prieten are dreptate de 4 ori din 5, nu de fiecare dată\.$/);
    // the arrows go from key to key (only those that can be pressed), and the key in focus is pressed as any button
    expect(document.querySelector('[data-board]')).not.toHaveAttribute('data-keys');
    press('ArrowDown');
    const open = answers().filter((b) => !b.disabled);
    expect(open).toHaveLength(2);
    expect(open[0]).toHaveFocus();
    // the app rings the focus only after Tab; moved by the arrows, the table rings its own key
    expect(document.querySelector('[data-board]')).toHaveAttribute('data-keys');
    expect(open[0]!.className).toContain('group-data-[keys]/table:focus:shadow-');
    press('ArrowDown');
    expect(open[1]).toHaveFocus();
    press('ArrowUp');
    expect(open[0]).toHaveFocus();
    // Enter on a key of the table is the key's own press: the game leaves it alone
    expect(fireEvent.keyDown(answers()[q.right]!, { key: 'Enter' })).toBe(true);
    // a finger or a mouse takes over: the ring goes
    fireEvent.pointerDown(answers()[q.right]!);
    expect(document.querySelector('[data-board]')).not.toHaveAttribute('data-keys');
    fireEvent.click(answers()[q.right]!);
    wait(200);
    expect(feedback()).toHaveAttribute('data-feedback', 'right');
    wait(AFTER);
    press(' ');
    wait(200);

    // the rest right: the row of sparks grows and lifts the points
    for (let i = 3; i < 7; i++) {
      q = qs[i]!;
      expect(heading()).toHaveTextContent(new RegExp(`^Întrebarea ${i + 1} din 7`));
      press(String(q.right + 1));
      wait(200);
      expect(feedback()).toHaveAttribute('data-feedback', 'right');
      expect(onward()).toHaveTextContent('Mai departe');
      expect(document.querySelector('[data-sparks]')).toHaveAttribute('data-sparks', String(i - 1));
      wait(AFTER);
      press('Enter');
      wait(200);
    }
    // 10, then nothing, then 10, 20, 30, 40, 50
    wait(1600);
    expect(boardLabel()).toBe('De ținut minte: lucrurile noi din rundă. 6 răspunsuri corecte. Scor 160.');
    // the fact that was new is read once more before the result
    expect(document.querySelector('[data-board]')).toHaveAttribute('data-board', 'review');
    expect(screen.getByRole('heading', { name: 'De ținut minte' })).toHaveFocus();
    expect(screen.getByText('Un lucru a fost nou. Iată-l încă o dată:')).toBeInTheDocument();
    const facts = document.querySelectorAll('[data-fact]');
    expect(facts).toHaveLength(1);
    expect(facts[0]).toHaveTextContent(qs[1]!.text);
    expect(facts[0]).toHaveTextContent(`Răspuns: ${qs[1]!.options[qs[1]!.right]}`);
    expect(facts[0]).toHaveTextContent(qs[1]!.why);
    expect(onFinish).not.toHaveBeenCalled();
    wait(AFTER);
    fireEvent.click(screen.getByRole('button', { name: t.toResult }));
    wait(300);
    expect(onFinish).toHaveBeenCalledTimes(1);
    // won; not all right, and helps were used: one star
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-4', won: true, stars: 1, score: 160, foodEaten: 6, powerUpsUsed: 2, maxCombo: 5, xp: 15 });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    expect(screen.getByText('6/7')).toBeInTheDocument();
    vi.useRealTimers();
  });

  test('a round not won is told kindly, lists the facts again and offers another try', async () => {
    const qs = await roundOf('u2-2', 'en', 9);
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<QuizGame mode="adventure" levelId="u2-2" locale="en" onExit={() => {}} onFinish={onFinish} hearts={3} seed={9} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    // by the mouse: four right, three not (and no four in a row, which would give a spark)
    const good = (i: number) => i !== 2 && i < 5;
    qs.forEach((q, i) => {
      const pick = good(i) ? q.right : (q.right + 2) % 4;
      expect(answers()[pick]).toHaveTextContent(q.options[pick]!);
      fireEvent.click(answers()[pick]!);
      wait(200);
      expect(document.querySelector('[data-feedback]')).toHaveAttribute('data-feedback', good(i) ? 'right' : 'almost');
      expect(onward()).toHaveTextContent('Next');
      wait(AFTER);
      fireEvent.click(onward());
      wait(200);
    });
    expect(screen.getByRole('heading', { name: 'Worth remembering' })).toBeInTheDocument();
    expect(screen.getByText('3 things were new. Here they are once more:')).toBeInTheDocument();
    expect(document.querySelectorAll('[data-fact]')).toHaveLength(3);
    expect(document.querySelectorAll('[data-dot="right"]')).toHaveLength(0);
    // a question about a picture has it there too, and only such a one; the key stands outside what scrolls
    const facts = [...document.querySelectorAll('[data-fact]')];
    expect(facts.map((f) => !!f.querySelector('svg[data-picture]'))).toEqual(qs.filter((_, i) => !good(i)).map((q) => !!q.picture));
    expect(document.querySelector('[data-facts]')).not.toContainElement(screen.getByRole('button', { name: 'Done' }));
    wait(AFTER);
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    wait(300);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: false, stars: 0, xp: 0, foodEaten: 4, cause: 'few' });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByText('Almost!')).toBeInTheDocument();
    expect(screen.getByText('You have 4 right answers; the round needs 5. Try again? Three questions come back, and now you know their answers. The others are new.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/wrong|failed|lost/i);
    // with nothing right the count is not rubbed in
    expect(`${STRINGS.en.lost.hint(0, 5)} ${STRINGS.en.lost.back}`).toBe('This round was a hard one; the round needs 5. Try again? Three questions come back, and now you know their answers. The others are new.');
    expect(`${STRINGS.ro.lost.hint(0, 5)} ${STRINGS.ro.lost.back}`).toBe('Runda asta a fost grea; pentru rundă îți trebuie 5. Mai încerci? Trei întrebări se întorc, iar acum le știi răspunsul. Celelalte sunt noi.');
    expect(STRINGS.ro.lost.hint(1, 5)).toMatch(/^Ai un răspuns corect; /);
    // another try starts a round again (the result takes no press in its first moments: kit/strayPress.ts)
    act(() => { vi.advanceTimersByTime(550); });
    fireEvent.click(screen.getByRole('button', { name: STRINGS.en.retry }));
    countDown();
    expect(heading()).toHaveTextContent(/^Question 1 of 7/);
    expect(document.querySelectorAll('[data-dot="now"]')).toHaveLength(1);
    vi.useRealTimers();
  });

  test('four in a row give a spark, which takes a slip away; the round won, one new fact is asked again for gold', async () => {
    const qs = await roundOf('u1-5', 'ro', 4);
    const t = STRINGS.ro;
    vi.useFakeTimers();
    const onFinish = vi.fn();
    render(<QuizGame mode="adventure" levelId="u1-5" locale="ro" onExit={() => {}} onFinish={onFinish} seed={4} />);
    expect(screen.getByRole('dialog')).toHaveTextContent('Patru răspunsuri corecte la rând îți dau o scânteie');
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    const pick = (at: number) => { fireEvent.click(answers()[at]!); wait(200); };
    const go = () => { wait(AFTER); fireEvent.click(onward()); wait(200); };
    for (const q of qs.slice(0, 4)) { pick(q.right); go(); }
    expect(document.querySelector('[data-spark]')).toHaveTextContent(t.spark.held);
    // the slip goes from the table and the question waits; the spark is spent
    const slip = (qs[4]!.right + 1) % 4;
    pick(slip);
    expect(answers()[slip]).toHaveAttribute('data-state', 'out');
    expect(document.querySelector('[data-feedback]')).toBeNull();
    expect(document.querySelector('[data-spark]')).toBeNull();
    expect(heading()).toHaveFocus();
    pick(qs[4]!.right); go();
    pick((qs[5]!.right + 1) % 4); go();
    pick(qs[6]!.right); go();
    expect(document.querySelector('[data-board]')).toHaveAttribute('data-board', 'review');
    expect(onward()).toHaveTextContent(t.onward);
    go();
    // the fact that was new, once more
    expect(document.querySelector('[data-golden]')).toHaveTextContent(t.golden.name);
    expect(heading()).toHaveTextContent(qs[5]!.text);
    expect(heading()).toHaveFocus();
    expect(document.querySelector('[data-help]')).toBeNull();
    const right = answers().findIndex((a) => a.textContent!.includes(qs[5]!.options[qs[5]!.right]!));
    pick(right);
    expect(document.querySelector('[data-feedback]')).toHaveTextContent(t.golden.known);
    expect(onFinish).not.toHaveBeenCalled();
    go();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ won: true, stars: 2, foodEaten: 6, powerUpsUsed: 1 });
    vi.useRealTimers();
  });

  test('a help pressed as a key of the table hands its focus to the question, and a used help says so', () => {
    vi.useFakeTimers();
    render(<QuizGame mode="adventure" levelId="u2-3" locale="en" onExit={() => {}} onFinish={() => {}} seed={6} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    const half = screen.getByRole('button', { name: /^Half/ });
    const friend = screen.getByRole('button', { name: /^A friend's hint/ });
    expect(half).toHaveAttribute('title', 'Takes away two wrong answers.');
    half.focus();
    fireEvent.click(half);
    wait(200);
    expect(half).toBeDisabled();
    expect(half).toHaveTextContent('used');
    expect(heading()).toHaveFocus();
    // while the friend thinks, no answer is pointed at; then one is
    fireEvent.click(friend);
    wait(200);
    expect(document.querySelector('[data-hint]')).toHaveTextContent('Oac is thinking…');
    expect(said()).toBe('Oac is thinking…');
    wait(1200);
    expect(friend).toBeDisabled();
    expect(answers().filter((b) => b.dataset.state === 'hinted')).toHaveLength(1);
    expect(answers().filter((b) => b.dataset.state === 'out')).toHaveLength(2);
    // the helps are gone once the answer is given
    fireEvent.click(answers().find((b) => !b.disabled)!);
    wait(200);
    expect(document.querySelector('button[data-help]')).not.toBeInTheDocument();
    expect(document.querySelector('[data-hint]')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  test('a question with a picture gives the picture its words, which do not say the answer', async () => {
    const qs = await roundOf('u1-1', 'en', 2);
    vi.useFakeTimers();
    render(<QuizGame mode="adventure" levelId="u1-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={2} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    const q = qs[0]!;
    expect(q.picture?.kind).toBe('things');
    const picture = document.querySelector('[data-board] svg[role="img"]')!;
    expect(picture).toHaveAttribute('aria-label', q.alt);
    expect(q.alt).not.toMatch(/\d/);
    // the first rounds show no helps
    expect(document.querySelector('button[data-help]')).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  test('a gamepad plays too: the cross moves among the keys, A presses, B takes a help or goes on', async () => {
    const qs = await roundOf('u3-5', 'en', 4);
    vi.useFakeTimers();
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    const tap = (i: number) => {
      pad.buttons[i] = { pressed: true, value: 1 };
      act(() => { vi.advanceTimersByTime(100); });
      pad.buttons[i] = { pressed: false, value: 0 };
      act(() => { vi.advanceTimersByTime(100); });
    };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    render(<QuizGame mode="adventure" levelId="u3-5" locale="en" onExit={() => {}} onFinish={() => {}} seed={4} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start' }));
    countDown();
    // B: „half”
    tap(1);
    expect(answers().filter((b) => b.dataset.state === 'out')).toHaveLength(2);
    // down: the first key that can be pressed; A presses it
    tap(13);
    const open = answers().filter((b) => !b.disabled);
    expect(open[0]).toHaveFocus();
    if (Number(open[0]!.dataset.answer) !== qs[0]!.right) { tap(13); expect(open[1]).toHaveFocus(); }
    tap(0);
    expect(document.querySelector('[data-feedback]')).toHaveAttribute('data-feedback', 'right');
    // B goes on once the answer is shown
    wait(AFTER);
    tap(1);
    expect(heading()).toHaveTextContent(/^Question 2 of 7/);
    // B again: the other help, the friend
    tap(1);
    expect(document.querySelector('[data-hint]')).toBeInTheDocument();
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: undefined });
    vi.useRealTimers();
  });
});
