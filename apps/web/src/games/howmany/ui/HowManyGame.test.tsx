import { act, fireEvent, render, screen } from '@testing-library/react';
import { HOWMANY_LEVEL_COUNT } from '../count';
import { configFromLevel } from '../engine/config';
import { OUT_STEPS, STEP_MS, createGame, tellAt } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import { KINDS, THINGS, type Form, type Task } from '../engine/types';
import { HOWMANY_GAME_ID, HOWMANY_LAYOUT, HOWMANY_LEVELS, howManyModule } from '../index';
import { LOOKS } from '../looks';
import { STRINGS } from '../strings';
import { HOSTS, HowManyGame } from './HowManyGame';

// whole levels are played here, frame by frame: more than vitest's five seconds on a busy machine
vi.setConfig({ testTimeout: 120_000 });

// jsdom has no 2D canvas: the meadow behind the table stays blank and the table still works
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});
afterEach(() => { vi.useRealTimers(); });

/** Time passes a little at a time, as frames do: the countdown and the loop go on between renders. */
const wait = (ms: number) => { for (let at = 0; at < ms; at += 100) act(() => { vi.advanceTimersByTime(100); }); };
const said = () => document.querySelector('p.sr-only[aria-live="polite"][aria-atomic]')?.textContent ?? '';
const boardLabel = () => screen.getByRole('img', { name: /Scor \d+\.$|Score \d+\.$/ }).getAttribute('aria-label') ?? '';
const table = () => document.querySelector<HTMLElement>('[data-board]')!;
const line = () => document.querySelector<HTMLElement>('[data-line]')!.textContent ?? '';
const all = (sel: string) => Array.from(table().querySelectorAll<HTMLButtonElement>(sel));
const cards = () => all('button[data-card]');
const card = (n: number) => table().querySelector<HTMLButtonElement>(`button[data-card="${n}"]`)!;
const marks = () => all('[data-mark]').map((m) => Number(m.getAttribute('data-mark')));
const press = (key: string) => fireEvent.keyDown(window, { key });
/** The tasks a seed deals: the game deals the same. */
const dealt = (id: string, seed: number): Task[] => createGame(configFromLevel(levelById(id)!, seed)).queue;
/** Past the start panel and the 3-2-1, until the first task waits. */
function begin(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  wait(3400);
  until(() => table()?.dataset.phase === 'ask');
}
function until(done: () => boolean, ms = 6000): void {
  for (let at = 0; at < ms && !done(); at += 100) wait(100);
  expect(done()).toBe(true);
}
/** The cheer passes and the next task waits. */
function nextTask(): void {
  const step = table().dataset.step;
  until(() => table().dataset.step !== step && table().dataset.phase === 'ask', OUT_STEPS * STEP_MS + 4000);
}
/** A seed whose level starts with a task that suits the test. */
function seedFor(id: string, suits: (t: Task, all: Task[]) => boolean): number {
  for (let seed = 1; seed < 400; seed++) { const q = dealt(id, seed); if (suits(q[0]!, q)) return seed; }
  throw new Error(`no seed for ${id}`);
}

describe('HowManyGame', () => {
  test('shows the level, its goal, its tip and star rules before the start; counts down; pauses and resumes', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const onExit = vi.fn();
    const first = dealt('u2-5', 3)[0]!;
    render(<HowManyGame mode="adventure" levelId="u2-5" locale="ro" onExit={onExit} onFinish={onFinish} hearts={4} seed={3} />);
    expect(document.querySelector(`[data-game="${HOWMANY_GAME_ID}"]`)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Coșul cu trepte' })).toBeInTheDocument();
    expect(screen.getByText('5 pași cu numere de la 2 la 5.')).toBeInTheDocument();
    expect(screen.getByText('Fără ceas: numără în voie.')).toBeInTheDocument();
    // (the line's whole text: a little word tied on by a hyphen stands in a span of its own, kit/whole.tsx)
    expect(screen.getByText((_, e) => !!e?.matches('p > span') && e.textContent === levelById('u2-5')!.tip!.ro)).toBeInTheDocument();
    expect(screen.getByText('Termină nivelul')).toBeInTheDocument();
    expect(screen.getByText('Cel mult 3 încercări greșite')).toBeInTheDocument();
    expect(screen.getByText('4 din 5 pași, din prima încercare')).toBeInTheDocument();
    expect(screen.getByText('Săgețile sau Tab mută cercul, Enter sau Spațiu alege. Cifrele aleg cartonașul cu acel număr. P pune pauză.')).toBeInTheDocument();
    expect(boardLabel()).toBe(`Câte sunt? Pasul 1 din 5. ${STRINGS.ro.ask(first, false)} Scor 0.`);
    // nothing of the level is shown behind the start panel
    expect(document.querySelector('[data-board]')).not.toBeInTheDocument();
    const start = screen.getByRole('button', { name: 'Start' });
    expect(start).toHaveFocus();
    fireEvent.click(start);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // through the 3-2-1 the table is shown and takes no press
    expect(table()).toHaveAttribute('inert');
    wait(3400);
    until(() => table().dataset.phase === 'ask');
    expect(table()).not.toHaveAttribute('inert');
    expect(table().dataset.board).toBe('give');
    expect(line()).toBe(`Pasul 1 din 5. ${STRINGS.ro.ask(first, false)}`);
    // Space is a key of the table here: it does not pause
    press(' ');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    press('Escape');
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    expect(boardLabel()).toMatch(/^Câte sunt\? În pauză\. Pasul 1 din 5\./);
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
    // under the menu the table takes no press and no focus, and nothing on it moves
    expect(table()).toHaveAttribute('inert');
    expect(table().querySelector('.animate-nod, .animate-pop, .animate-shake')).toBeNull();
    press('Escape');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    wait(3400);
    press('p');
    expect(screen.getByRole('dialog', { name: 'Pauză' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ieși' }));
    expect(onExit).toHaveBeenCalled();
    expect(onFinish).not.toHaveBeenCalled();
  });

  test('says the same in English, with English quotation marks, and opens its meadows with stars', () => {
    render(<HowManyGame mode="adventure" levelId="u4-3" locale="en" onExit={() => {}} onFinish={() => {}} seed={5} />);
    expect(screen.getByRole('dialog', { name: 'What Comes Next?' })).toBeInTheDocument();
    expect(screen.getByText('5 steps with numbers from 1 to 7.')).toBeInTheDocument();
    expect(screen.getByText('No clock: take your time.')).toBeInTheDocument();
    expect(screen.getByText('Finish the level')).toBeInTheDocument();
    expect(screen.getByText('2 wrong tries at most')).toBeInTheDocument();
    expect(screen.getByText('4 of 5 steps at the first try')).toBeInTheDocument();
    expect(boardLabel()).toBe('How many? Step 1 of 5. Which number comes next? Score 0.');
    expect(screen.getByRole('radiogroup', { name: 'Where shall we count?' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'The Flower Meadow' })).toBeChecked();
    expect(screen.getByRole('radio', { name: /^The Lily Pond\. Opens at 24 stars/ })).toHaveAttribute('aria-disabled', 'true');
    expect(LOOKS.at(-1)!.stars).toBeLessThanOrEqual(HOWMANY_LEVELS.length * 3);
    for (const l of LEVELS) expect(`${l.title.en} ${l.tip?.en ?? ''}`, l.id).not.toMatch(/[„«»]/);
  });

  test('an unknown level falls back to the first', () => {
    render(<HowManyGame mode="adventure" levelId="nope" locale="ro" onExit={() => {}} onFinish={() => {}} />);
    expect(screen.getByRole('dialog', { name: LEVELS[0]!.title.ro })).toBeInTheDocument();
  });

  test('a wrong card costs nothing: it steps back, the game counts aloud, and the right card still earns', () => {
    vi.useFakeTimers();
    const seed = seedFor('u2-2', (t) => t.cards.length === 3 && t.answer >= 3);
    const [first, second] = dealt('u2-2', seed) as [Task, Task];
    const things = STRINGS.ro.things(first.what, first.n);
    render(<HowManyGame mode="adventure" levelId="u2-2" locale="ro" onExit={() => {}} onFinish={() => {}} seed={seed} />);
    begin();
    expect(table().dataset.form).toBe('howmany');
    // the cards: real keys, each a digit together with its dots, no two the same, the right one among them
    expect(cards().map((c) => Number(c.dataset.card))).toEqual(first.cards);
    expect(new Set(first.cards).size).toBe(3);
    expect(first.cards).toContain(first.answer);
    for (const c of cards()) {
      expect(c).toHaveAccessibleName(`Cartonașul ${c.dataset.card}`);
      expect(c.querySelector('[data-dots]')).not.toBeNull();
      expect(c.querySelector('[data-face]')!.textContent).toBe(c.dataset.card);
    }
    // the things are a picture, each one named
    expect(table().querySelectorAll('[data-seen]')).toHaveLength(first.n);
    expect(screen.getByRole('group', { name: `Pe masă: ${things}` })).toBeInTheDocument();
    expect(marks()).toEqual([]);

    const wrong = first.cards.find((c) => c !== first.answer)!;
    fireEvent.click(card(wrong));
    wait(100);
    // nothing is taken away; the card steps back and the host says how to go on
    expect(card(wrong)).toBeDisabled();
    expect(card(wrong).dataset.state).toBe('off');
    expect(table().dataset.phase).toBe('ask');
    expect(line()).toBe(`Pasul 1 din 5. Hai să numărăm împreună. Câte ${STRINGS.ro.things(first.what, 2).replace(/^\d+ (de )?/, '')} sunt?`);
    expect(boardLabel()).toMatch(/Scor 0\.$/);
    expect(screen.getByText('Mai încearcă')).toBeInTheDocument();
    // a second press on it does nothing
    fireEvent.click(card(wrong));
    // the game counts aloud: every thing gets its number, up to the answer
    wait(tellAt(first.answer, first.answer) * STEP_MS + 600);
    expect(marks()).toEqual(Array.from({ length: first.answer }, (_, i) => i + 1));
    expect(said()).toBe(String(first.answer));

    fireEvent.click(card(first.answer));
    wait(100);
    expect(table().dataset.phase).toBe('out');
    expect(card(first.answer).dataset.state).toBe('right');
    expect(line()).toBe(`Pasul 1 din 5. ${STRINGS.ro.yes(first)}`);
    expect(said()).toBe(`${STRINGS.ro.yes(first)}`);
    expect(screen.getByText('Ai reușit!')).toBeInTheDocument();
    // the next task comes by itself
    nextTask();
    wait(1600);
    expect(boardLabel()).toMatch(/Pasul 2 din 5\. .* Scor 10\.$/);
    expect(table().dataset.step).toBe('1');
    expect(line()).toMatch(/^Pasul 2 din 5\. /);
    expect(cards().map((c) => Number(c.dataset.card))).toEqual(second.cards);
    expect(cards().every((c) => !c.disabled)).toBe(true);
  });

  test('tap to count: each thing gets the next number, and the last one says how many', () => {
    vi.useFakeTimers();
    const seed = seedFor('u1-2', (t) => t.n === 3);
    const first = dealt('u1-2', seed)[0]!;
    render(<HowManyGame mode="adventure" levelId="u1-2" locale="en" onExit={() => {}} onFinish={() => {}} seed={seed} />);
    begin();
    const things = () => all('button[data-thing]');
    expect(things()).toHaveLength(3);
    expect(table().querySelector('[data-tally]')!.getAttribute('data-tally')).toBe('0');
    fireEvent.click(things()[2]!);
    wait(100);
    expect(things()[2]!).toHaveAccessibleName(`${STRINGS.en.thing(first.what)}, number 1`);
    expect(said()).toBe('1');
    // touched again it only wobbles: nothing is counted twice
    fireEvent.click(things()[2]!);
    wait(100);
    expect(marks()).toEqual([1]);
    expect(things()[2]!.className).toContain('animate-shake');
    fireEvent.click(things()[0]!);
    fireEvent.click(things()[1]!);
    wait(100);
    expect(things().map((b) => b.querySelector('[data-mark]')!.textContent)).toEqual(['2', '3', '1']);
    expect(table().dataset.phase).toBe('out');
    expect(table().querySelector('[data-tally]')!.getAttribute('data-tally')).toBe('3');
    expect(line()).toBe(`Step 1 of 4. ${STRINGS.en.yes(first)}`);
    wait(1700);
    expect(boardLabel()).toMatch(/Score 20\.$/);
  });

  test('the basket: a tap or a drag puts a thing in, a tap takes the last out; too many are paired with the dots', () => {
    vi.useFakeTimers();
    const seed = seedFor('u2-5', (t) => t.n === 3);
    const first = dealt('u2-5', seed)[0]!;
    render(<HowManyGame mode="adventure" levelId="u2-5" locale="ro" onExit={() => {}} onFinish={() => {}} seed={seed} />);
    begin();
    const pool = () => all('button[data-pool]:not(:disabled)');
    const basket = () => table().querySelector<HTMLButtonElement>('button[data-basket]')!;
    const doneKey = () => table().querySelector<HTMLButtonElement>('button[data-done]')!;
    const spare = first.groups[0]!.n;
    expect(pool()).toHaveLength(spare);
    expect(spare).toBeGreaterThan(3);
    expect(table().querySelector('[data-asked]')).toHaveAccessibleName('Cartonașul cere 3');
    expect(basket().dataset.basket).toBe('0');
    // the green key with an empty basket only wobbles
    fireEvent.click(doneKey());
    wait(100);
    expect(table().dataset.phase).toBe('ask');
    expect(doneKey().className).toContain('animate-shake');
    fireEvent.click(pool()[0]!);
    fireEvent.click(pool()[0]!);
    wait(100);
    expect(basket().dataset.basket).toBe('2');
    expect(basket()).toHaveAccessibleName(`Coșul: ${STRINGS.ro.things(first.what, 2)}. Apasă ca să scoți unul.`);
    expect(said()).toBe('2');
    // dragged: down on a thing, across the table, let go over the basket; the click that follows a drag is not a tap
    const dragged = pool()[0]!;
    fireEvent.pointerDown(dragged, { pointerId: 1, pointerType: 'touch', clientX: 200, clientY: 200 });
    fireEvent.pointerMove(dragged, { pointerId: 1, pointerType: 'touch', clientX: 60, clientY: 80 });
    expect(table().querySelector('[data-ghost]')).not.toBeNull();
    fireEvent.pointerMove(dragged, { pointerId: 1, pointerType: 'touch', clientX: 4, clientY: 4 });
    fireEvent.pointerUp(dragged, { pointerId: 1, pointerType: 'touch', clientX: 4, clientY: 4 });
    wait(100);
    expect(table().querySelector('[data-ghost]')).toBeNull();
    expect(basket().dataset.basket).toBe('3');
    // the basket's last thing dragged out and let go away from the basket comes back to the table; the click that ends a drag is not a tap
    fireEvent.pointerDown(basket(), { pointerId: 2, pointerType: 'touch', clientX: 4, clientY: 4 });
    fireEvent.pointerMove(basket(), { pointerId: 2, pointerType: 'touch', clientX: 150, clientY: 150 });
    fireEvent.pointerUp(basket(), { pointerId: 2, pointerType: 'touch', clientX: 150, clientY: 150 });
    fireEvent.click(basket(), { detail: 1 });
    wait(100);
    expect(basket().dataset.basket).toBe('2');
    // a press that wanders less than a finger's wobble is a tap
    fireEvent.pointerDown(pool()[0]!, { pointerId: 3, pointerType: 'touch', clientX: 200, clientY: 200 });
    fireEvent.pointerMove(pool()[0]!, { pointerId: 3, pointerType: 'touch', clientX: 203, clientY: 202 });
    fireEvent.pointerUp(pool()[0]!, { pointerId: 3, pointerType: 'touch', clientX: 203, clientY: 202 });
    fireEvent.click(pool()[0]!, { detail: 1 });
    wait(100);
    expect(basket().dataset.basket).toBe('3');
    // (and one that wanders further, over no basket, is one too, though no click follows it)
    fireEvent.pointerDown(basket(), { pointerId: 4, pointerType: 'touch', clientX: 200, clientY: 200 });
    fireEvent.pointerMove(basket(), { pointerId: 4, pointerType: 'touch', clientX: 216, clientY: 200 });
    fireEvent.pointerUp(basket(), { pointerId: 4, pointerType: 'touch', clientX: 216, clientY: 200 });
    wait(100);
    expect(basket().dataset.basket).toBe('2');
    fireEvent.pointerDown(pool()[0]!, { pointerId: 5, pointerType: 'touch', clientX: 200, clientY: 200 });
    fireEvent.pointerMove(pool()[0]!, { pointerId: 5, pointerType: 'touch', clientX: 216, clientY: 200 });
    fireEvent.pointerUp(pool()[0]!, { pointerId: 5, pointerType: 'touch', clientX: 216, clientY: 200 });
    wait(100);
    expect(basket().dataset.basket).toBe('3');
    // one too many, then "that is how many": nothing is lost, the things are paired with the card's dots
    fireEvent.click(pool()[0]!);
    fireEvent.click(doneKey());
    wait(100);
    expect(table().dataset.phase).toBe('ask');
    expect(line()).toBe(`Pasul 1 din 5. Sunt prea multe. Mai scoate. ${STRINGS.ro.ask(first, false)}`);
    expect(basket().querySelectorAll('[data-slot="in"]')).toHaveLength(3);
    expect(basket().querySelectorAll('[data-slot="extra"]')).toHaveLength(1);
    // a tap on the basket takes the last one out, and it lies on the table again
    fireEvent.click(basket());
    wait(100);
    expect(basket().dataset.basket).toBe('3');
    expect(pool()).toHaveLength(spare - 3);
    fireEvent.click(doneKey());
    wait(100);
    expect(table().dataset.phase).toBe('out');
    expect(line()).toBe(`Pasul 1 din 5. ${STRINGS.ro.yes(first)}`);
    wait(1700);
    expect(boardLabel()).toMatch(/Scor 10\.$/);
  });

  describe('what is let go is seen to go where it goes', () => {
    /** jsdom plays no animations and measures nothing: what is played is noted here and ended by hand, and the places on the table are given. */
    interface Played { el: Element; frames: Keyframe[]; onfinish: (() => void) | null; finished: Promise<void>; cancel(): void }
    let played: Played[] = [];
    const place = (el: Element): [x: number, y: number, w: number, h: number] => {
      const of = (name: string) => Number(el.getAttribute(name));
      if (el.matches('[data-board]')) return [0, 0, 390, 700];
      if (el.matches('[data-pool]')) return [40 + 60 * (of('data-pool') % 5), 200 + 60 * Math.floor(of('data-pool') / 5), 60, 60];
      if (el.matches('[data-basket]')) return [200, 500, 100, 80];
      if (el.matches('[data-basket] [data-slot]')) return [230, 510, 40, 40];
      if (el.matches('[data-card]')) return [20 + 60 * Number(el.getAttribute('data-card')), 580, 56, 90];
      if (el.matches('[data-row]') || el.querySelector(':scope > [data-row]')) return [150, 200, 50, 70];
      return [10, 10, 30, 30];
    };
    beforeEach(() => {
      vi.useFakeTimers();
      played = [];
      Element.prototype.animate = function animate(this: Element, frames: Keyframe[]) {
        const one: Played = { el: this, frames, onfinish: null, finished: new Promise(() => { /* never */ }), cancel: () => { /* nothing runs */ } };
        played.push(one);
        return one as unknown as Animation;
      } as unknown as typeof Element.prototype.animate;
      Element.prototype.getAnimations = () => [];
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function rect(this: Element) {
        const [x, y, width, height] = place(this);
        return { x, y, left: x, top: y, width, height, right: x + width, bottom: y + height, toJSON: () => '' };
      });
    });
    afterEach(() => { Reflect.deleteProperty(Element.prototype, 'animate'); Reflect.deleteProperty(Element.prototype, 'getAnimations'); vi.restoreAllMocks(); });
    const flying = () => Array.from(table().querySelectorAll<HTMLElement>('[data-flight]'));
    const land = () => act(() => { for (const p of played.splice(0)) p.onfinish?.(); });
    /** Where the one thing in the air comes from and goes to. */
    const way = () => {
      const [el] = flying();
      const at = (k: Keyframe | undefined) => /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(String(k?.transform))!.slice(1).map(Number) as [number, number];
      const from = [parseFloat(el!.style.left) + parseFloat(el!.style.width) / 2, parseFloat(el!.style.top) + parseFloat(el!.style.height) / 2] as const;
      const [dx, dy] = at(played.find((p) => p.el === el)!.frames.at(-1));
      return { from: from.map(Math.round), to: [Math.round(from[0] + dx), Math.round(from[1] + dy)] };
    };
    const touch = (el: Element, ...points: Array<[number, number]>) => {
      const [first, ...rest] = points;
      fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'touch', clientX: first![0], clientY: first![1] });
      for (const [clientX, clientY] of rest) { fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX, clientY }); wait(200); }
      return () => { const [clientX, clientY] = points.at(-1)!; fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'touch', clientX, clientY }); };
    };

    test('into the basket, which has counted it already, or home to its own place on the cloth', () => {
      render(<HowManyGame mode="adventure" levelId="u2-5" locale="ro" onExit={() => {}} onFinish={() => {}} seed={seedFor('u2-5', (t) => t.n === 3)} />);
      begin();
      const thing = table().querySelector<HTMLButtonElement>('[data-pool="0"]')!;
      const basket = table().querySelector<HTMLButtonElement>('button[data-basket]')!;
      const inside = () => basket.querySelectorAll('[data-slot] svg').length;
      // let go over nothing: it goes home from where it hung, and its place is pale until it is there
      let up = touch(thing, [70, 230], [90, 300], [120, 400]);
      expect(table().querySelector('[data-ghost]')).not.toBeNull();
      expect(basket).not.toHaveAttribute('data-under');
      up();
      expect(table().querySelector('[data-ghost]')).toBeNull();
      expect(flying()).toHaveLength(1);
      expect(way().to).toEqual([70, 230]);
      expect(way().from[0]).toBe(120);
      expect(way().from[1]).toBeLessThan(400);
      expect(thing.className).toContain('opacity-30');
      expect(basket.dataset.basket).toBe('0');
      land();
      expect(flying()).toHaveLength(0);
      expect(thing.className).not.toContain('opacity-30');
      // over the basket, which says so; let go there, it is counted at once and seen in it when it has fallen in
      up = touch(thing, [70, 230], [150, 400], [250, 560]);
      expect(basket).toHaveAttribute('data-under');
      up();
      expect(basket).not.toHaveAttribute('data-under');
      expect(basket.dataset.basket).toBe('1');
      expect(inside()).toBe(0);
      expect(way().to).toEqual([250, 530]);
      land();
      expect(inside()).toBe(1);
      // a tap takes it out: it flies from the basket to its place
      fireEvent.click(basket);
      expect(basket.dataset.basket).toBe('0');
      expect(way()).toEqual({ from: [250, 530], to: [70, 230] });
      land();
      expect(flying()).toHaveLength(0);
      // and a tap on it puts it in again
      fireEvent.click(thing);
      expect(way()).toEqual({ from: [70, 230], to: [250, 530] });
      // a pause leaves nothing hanging in the air
      press('Escape');
      wait(100);
      expect(basket.dataset.basket).toBe('1');
    });

    test('the number that was missing flies from its key to the empty peg on the line, and the row swings', () => {
      const seed = seedFor('u4-3', (t) => t.kind === 'next');
      const first = dealt('u4-3', seed)[0]!;
      render(<HowManyGame mode="adventure" levelId="u4-3" locale="ro" onExit={() => {}} onFinish={() => {}} seed={seed} />);
      begin();
      const row = Array.from(table().querySelectorAll('[data-row]'));
      expect(table().querySelector('[data-yard]')).toHaveAttribute('aria-hidden');
      expect(row).toHaveLength(first.row.length);
      expect(row.filter((c) => c.getAttribute('data-row') === 'hole')).toHaveLength(1);
      wait(1500);
      played = [];
      fireEvent.click(card(first.answer));
      wait(100);
      expect(table().dataset.phase).toBe('out');
      const hole = row[first.hole]!.parentElement!;
      const flight = played.find((p) => p.el === hole)!;
      const from = place(card(first.answer));
      expect(String(flight.frames[0]!.transform)).toContain(`translate(${from[0] + from[2] / 2 - 175}px, ${from[1] - 200}px)`);
      expect(String(flight.frames.at(-1)!.transform)).toContain('translate(0px, 0px)');
      expect(row.every((c) => played.some((p) => p.el === c.parentElement))).toBe(true);
    });
  });

  test('find the number: a card asks, and the group that has as many is the answer', () => {
    vi.useFakeTimers();
    const first = dealt('u4-2', 4)[0]!;
    render(<HowManyGame mode="adventure" levelId="u4-2" locale="ro" onExit={() => {}} onFinish={() => {}} seed={4} />);
    begin();
    const sides = () => all('button[data-side]');
    expect(sides()).toHaveLength(2);
    expect(document.querySelector('[data-answers="asked"]')!.textContent).toContain(String(first.n));
    expect(line()).toBe(`Pasul 1 din 5. ${STRINGS.ro.ask(first, false)}`);
    fireEvent.click(sides()[1 - first.answer]!);
    wait(100);
    expect(sides()[1 - first.answer]!).toBeDisabled();
    fireEvent.click(sides()[first.answer]!);
    wait(100);
    expect(line()).toBe(`Pasul 1 din 5. ${STRINGS.ro.yes(first)}`);
  });

  test('the empty places: after a wrong card it is they that are counted aloud, one by one', () => {
    vi.useFakeTimers();
    const seed = seedFor('u6-4', (t) => t.answer === 3);
    const first = dealt('u6-4', seed)[0]!;
    render(<HowManyGame mode="adventure" levelId="u6-4" locale="ro" onExit={() => {}} onFinish={() => {}} seed={seed} />);
    begin();
    fireEvent.click(card(first.cards.find((c) => c !== 3)!));
    wait(100);
    expect(line()).toBe('Pasul 1 din 6. Hai să numărăm locurile goale. Câte locuri goale sunt?');
    wait(tellAt(3, 3) * STEP_MS + 600);
    expect(marks()).toEqual([1, 2, 3]);
    fireEvent.click(card(3));
    wait(100);
    expect(line()).toBe('Pasul 1 din 6. Da! Trei locuri goale.');
  });

  test('more or fewer: the two groups are two large keys; the other one steps back and both are counted', () => {
    vi.useFakeTimers();
    const first = dealt('u3-1', 9)[0]!;
    render(<HowManyGame mode="adventure" levelId="u3-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={9} />);
    begin();
    const sides = () => all('button[data-side]');
    expect(sides()).toHaveLength(2);
    expect(sides()[0]!).toHaveAccessibleName(`Group 1: ${STRINGS.en.things(first.groups[0]!.what, first.groups[0]!.n)}`);
    // the first task of a new kind is shown: both groups are counted and the hand points at the one with more
    expect(first.guide).toBe(true);
    expect(sides().map((b) => b.querySelector('[data-count]')?.getAttribute('data-count'))).toEqual(first.groups.map((g) => String(g.n)));
    expect(sides()[first.answer]!.querySelector('[data-hand]')).not.toBeNull();
    fireEvent.click(sides()[1 - first.answer]!);
    wait(100);
    expect(sides()[1 - first.answer]!).toBeDisabled();
    expect(line()).toBe('Step 1 of 5. Let’s count them both. Which has more?');
    fireEvent.click(sides()[first.answer]!);
    wait(100);
    expect(sides()[first.answer]!.dataset.state).toBe('right');
    const [more, fewer] = [first.groups[first.answer]!.n, first.groups[1 - first.answer]!.n];
    expect(line()).toBe(`Step 1 of 5. Yes! ${more} is more than ${fewer}.`);
  });

  test('the keys alone play: the arrows walk a ring over the table\'s keys, Enter presses, a digit picks its card', () => {
    vi.useFakeTimers();
    const seed = seedFor('u2-2', (t, q) => t.cards.length === 3 && q[1]!.cards.length === 3);
    const [first, second] = dealt('u2-2', seed) as [Task, Task];
    render(<HowManyGame mode="adventure" levelId="u2-2" locale="ro" onExit={() => {}} onFinish={() => {}} seed={seed} />);
    begin();
    // no ring until the keys are used
    expect(table()).not.toHaveAttribute('data-keys');
    expect(cards().every((c) => c.hasAttribute('data-nav'))).toBe(true);
    press('ArrowRight');
    expect(table()).toHaveAttribute('data-keys');
    expect(cards()[0]!).toHaveFocus();
    press('ArrowRight');
    expect(cards()[1]!).toHaveFocus();
    press('ArrowLeft');
    expect(cards()[0]!).toHaveFocus();
    press('ArrowDown');
    press('ArrowDown');
    expect(cards()[2]!).toHaveFocus();
    // Enter and Space on a key are the key's own press: the game leaves them to it
    expect(fireEvent.keyDown(document.activeElement!, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(document.activeElement!, { key: ' ' })).toBe(true);
    // a wrong card by its digit, then the right one
    const wrong = first.cards.find((c) => c !== first.answer)!;
    press(String(wrong));
    wait(100);
    expect(card(wrong)).toBeDisabled();
    // a card that stepped back is no longer walked over
    expect(all('button[data-nav]')).toHaveLength(2);
    // a digit no card shows does nothing
    press('9');
    wait(100);
    expect(table().dataset.phase).toBe('ask');
    press(String(first.answer));
    wait(100);
    expect(table().dataset.phase).toBe('out');
    // with the keys in use, the focus is brought to the next task's first key
    nextTask();
    expect(cards()[0]!).toHaveFocus();
    press(String(second.answer));
    wait(1700);
    expect(boardLabel()).toMatch(/Scor 30\.$/);
    // a finger on the table takes over: the ring goes
    fireEvent.pointerDown(table());
    expect(table()).not.toHaveAttribute('data-keys');
  });

  test('two digits typed one after the other pick a card past nine', () => {
    vi.useFakeTimers();
    const seed = seedFor('u7-1', (t) => t.answer >= 11);
    const first = dealt('u7-1', seed)[0]!;
    render(<HowManyGame mode="adventure" levelId="u7-1" locale="en" onExit={() => {}} onFinish={() => {}} seed={seed} />);
    begin();
    expect(table().dataset.form).toBe('read');
    expect(table().querySelectorAll('[data-box]')).toHaveLength(2);
    expect(table().querySelectorAll('[data-cell="full"]')).toHaveLength(first.answer);
    press(String(first.answer)[0]!);
    wait(100);
    expect(table().dataset.phase).toBe('ask');
    press(String(first.answer)[1]!);
    wait(100);
    expect(table().dataset.phase).toBe('out');
    wait(1700);
    expect(boardLabel()).toMatch(/Score 20\.$/);
  });

  test('a gamepad plays: the cross walks the ring, A presses, B takes the last thing back', () => {
    vi.useFakeTimers();
    // (a fake pad: the cross is buttons 12 to 15, A is 0, B is 1)
    const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    const tap = (i: number) => {
      pad.buttons[i] = { pressed: true, value: 1 };
      act(() => { vi.advanceTimersByTime(100); });
      pad.buttons[i] = { pressed: false, value: 0 };
      act(() => { vi.advanceTimersByTime(100); });
    };
    const [UP, DOWN, LEFT, RIGHT, A, B] = [12, 13, 14, 15, 0, 1] as const;
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    try {
      const seed = seedFor('u2-5', (t) => t.n === 2);
      const first = dealt('u2-5', seed)[0]!;
      render(<HowManyGame mode="adventure" levelId="u2-5" locale="en" onExit={() => {}} onFinish={() => {}} seed={seed} />);
      // on the start panel A presses the key in focus
      tap(A);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      wait(3400);
      until(() => table().dataset.phase === 'ask');
      const pool = () => all('button[data-pool]:not(:disabled)');
      const basket = () => table().querySelector<HTMLButtonElement>('button[data-basket]')!;
      const spare = first.groups[0]!.n;
      // the cross takes the focus to the first key, then walks on
      tap(RIGHT);
      expect(table()).toHaveAttribute('data-keys');
      expect(pool()[0]!).toHaveFocus();
      tap(DOWN);
      expect(pool()[1]!).toHaveFocus();
      tap(UP);
      expect(pool()[0]!).toHaveFocus();
      tap(LEFT);
      expect(table().querySelector('button[data-done]')).toHaveFocus();
      tap(RIGHT);
      expect(pool()[0]!).toHaveFocus();
      // A puts the thing in focus into the basket; the focus goes on to a thing still on the table
      tap(A);
      expect(basket().dataset.basket).toBe('1');
      expect(pool()).toHaveLength(spare - 1);
      expect(pool()[0]!).toHaveFocus();
      tap(A);
      tap(A);
      expect(basket().dataset.basket).toBe('3');
      // B takes the last one back out
      tap(B);
      expect(basket().dataset.basket).toBe('2');
      // to the green key and A: that is how many
      for (let i = 0; i < 12 && document.activeElement !== table().querySelector('button[data-done]'); i++) tap(RIGHT);
      expect(table().querySelector('button[data-done]')).toHaveFocus();
      tap(A);
      wait(100);
      expect(table().dataset.phase).toBe('out');
      wait(1700);
      expect(boardLabel()).toMatch(/Score 20\.$/);
    } finally {
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: undefined });
    }
  });

  test('a whole level, played with care, ends won with three stars, and then nothing moves', () => {
    vi.useFakeTimers();
    const onFinish = vi.fn();
    const queue = dealt('u1-5', 11);
    render(<HowManyGame mode="adventure" levelId="u1-5" locale="ro" onExit={() => {}} onFinish={onFinish} seed={11} />);
    begin();
    for (const [i, t] of queue.entries()) {
      expect(table().dataset.step).toBe(String(i));
      expect(table().querySelectorAll('[data-seen]')).toHaveLength(t.n);
      fireEvent.click(card(t.answer));
      wait(100);
      expect(table().querySelector('[data-feast]')).toBeNull();
      if (i < queue.length - 1) nextTask();
    }
    // the friend who asked comes to the table, before the result covers it
    until(() => table().querySelector('[data-feast]') !== null);
    expect(screen.queryByText('Nivel terminat!')).not.toBeInTheDocument();
    until(() => onFinish.mock.calls.length > 0);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0]![0]).toMatchObject({ mode: 'adventure', levelId: 'u1-5', won: true, stars: 3, score: 100, foodEaten: 5 });
    // (and stays there till it does: the table stood empty for a moment before the card)
    expect(table().querySelector('[data-feast]')).not.toBeNull();
    wait(3200);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Nivel terminat!')).toBeInTheDocument();
    expect(screen.getByText('5/5')).toBeInTheDocument();
    // behind the result the table takes nothing and nothing on it goes on moving
    expect(table()).toHaveAttribute('inert');
    expect(table().querySelector('.animate-nod, .animate-pop, .animate-shake, .animate-settle')).toBeNull();
    expect(boardLabel()).toMatch(/Pasul 5 din 5\./);
  });
});

describe('How Many?’s words', () => {
  const { ro, en } = STRINGS;
  const task = (form: Form, over: Partial<Task> = {}): Task => ({ ...dealt('u1-2', 1)[0]!, form, ...over });

  test('count in both languages', () => {
    expect([ro.things(0, 1), ro.things(0, 2), ro.things(0, 20)]).toEqual(['1 măr', '2 mere', '20 de mere']);
    expect([en.things(0, 1), en.things(0, 2), en.things(5, 3)]).toEqual(['1 apple', '2 apples', '3 leaves']);
    for (let what = 0; what < THINGS.length; what++) {
      for (const t of [ro, en]) {
        expect(t.thing(what).length).toBeGreaterThan(2);
        expect(t.things(what, 1)).not.toBe(t.things(what, 2));
      }
    }
    expect(ro.goal(5, 1, 3)).toBe('5 pași cu numere de la 1 la 3.');
    expect(en.goal(1, 1, 3)).toBe('1 step with numbers from 1 to 3.');
    expect([ro.starMisses(1), en.starMisses(1)]).toEqual(['Cel mult o încercare greșită', 'One wrong try at most']);
  });

  test('ask, help and praise for every kind of task', () => {
    const forms: Form[] = ['count', 'countAsk', 'howmany', 'give', 'more', 'fewer', 'moreNum', 'fewerNum', 'find', 'onemore', 'oneless', 'next', 'between', 'read', 'fill', 'empty', 'join', 'sum'];
    const two = dealt('u3-1', 1)[0]!;
    for (const form of forms) {
      const t = task(form, { groups: two.groups, answer: form === 'more' || form === 'fewer' || form === 'moreNum' || form === 'fewerNum' || form === 'find' ? 0 : 2, n: 2, cards: [3, 5], hole: 1 });
      for (const s of [ro, en]) {
        for (const text of [s.ask(t, false), s.ask(t, true), s.yes(t), s.help(t, 1), s.help(t, -1)]) {
          expect(text.length, form).toBeGreaterThan(5);
          expect(text, form).toMatch(/[.?!]$/);
          expect(text, form).not.toMatch(/undefined|NaN/);
        }
      }
    }
    expect(ro.help(task('give'), 1)).toBe('Sunt prea multe. Mai scoate.');
    expect(en.help(task('fill'), -1)).toBe('Not enough yet. Put some more in.');
    expect(en.yes(task('between', { n: 4, hole: 0 }))).toBe('Yes! 4 comes before 5.');
    expect(ro.yes(task('between', { n: 4, hole: 1 }))).toBe('Da! Între 3 și 5 este 4.');
    expect(ro.yes(task('count', { n: 1, what: 0 }))).toBe('Este un măr.');
  });

  test('the number of things in a line is a word that agrees with them, so a voice says „două mere”, never „doi mere”', () => {
    for (let what = 0; what < THINGS.length; what++) for (let n = 1; n <= 20; n++) {
      for (const form of ['count', 'howmany', 'give', 'read', 'fill'] as const) {
        const t = task(form, { n, answer: n, what });
        for (const s of [ro, en]) expect(`${s.ask(t, false)} ${s.yes(t)}`, `${form} ${n}`).not.toMatch(/\d|undefined/);
      }
    }
    expect(ro.ask(task('give', { n: 2, what: 0 }), false)).toBe('Pune două mere în coș.');
    expect(ro.ask(task('fill', { n: 12, what: 7 }), false)).toBe('Pune douăsprezece flori în cutie.');
    expect(ro.yes(task('read', { n: 20, what: 5 }))).toBe('Da! Douăzeci de frunze în cutie.');
    expect(ro.yes(task('howmany', { n: 1, what: 4 }))).toBe('Da! O rățușcă.');
    expect(en.yes(task('count', { n: 1, what: 1 }))).toBe('There is one acorn.');
    expect(ro.ask(task('find', { n: 20, what: 0 }), false)).toBe('Unde sunt douăzeci?');
    expect(ro.yes(task('find', { n: 2, what: 0 }))).toBe('Da! Aici sunt două mere.');
    expect(ro.yes(task('empty', { n: 2 }))).toBe('Da! Două locuri goale.');
    expect(en.yes(task('empty', { n: 1 }))).toBe('Yes! One empty place.');
    expect(ro.ask(task('give', { n: 4, what: 3, echo: true }), false)).toBe('Acum pune tot atâtea ciuperci în coș.');
    expect(en.ask(task('fill', { n: 4, what: 3, echo: true }), false)).toBe('Now put just as many mushrooms in the box.');
    expect(ro.label.heap(3)).toBe('Grămada: mai pune o ciupercă în cutie');
  });

  test('shout a word or two beside the bar, and describe the table for a screen reader', () => {
    // what is shouted beside the bar is a word or two: a phone held sideways has room for no more
    for (const t of [ro, en]) {
      for (const text of Object.values(t.short)) {
        expect(text.split(' ').length).toBeLessThanOrEqual(3);
        expect(text.replace(/[^\p{L}]/gu, '').length).toBeLessThanOrEqual(12);
      }
    }
    expect(ro.boardLabel({ step: 2, steps: 5, line: 'Câte mere sunt?', score: 20, paused: false })).toBe('Câte sunt? Pasul 2 din 5. Câte mere sunt? Scor 20.');
    expect(en.boardLabel({ step: 1, steps: 4, line: 'How many apples?', score: 0, paused: true })).toBe('How many? Paused. Step 1 of 4. How many apples? Score 0.');
    // nothing in the game's words speaks of losing, of hurry or of coming back
    const words = JSON.stringify([ro, en].map((t) => [t.short, t.never, t.noClock, t.controlsKeys, t.controlsTouch, t.looks.title, t.goalShort]));
    expect(words).not.toMatch(/ai pierdut|greșit!|grăbește-te|mai repede|hurry up|faster|you lost|wrong!|streak|daily/i);
  });
});

describe('How Many? for the registry', () => {
  test('lists 64 levels in eight units of eight, each with its goal in both languages', () => {
    expect(HOWMANY_GAME_ID).toBe('catesunt');
    expect(HOWMANY_LEVEL_COUNT).toBe(64);
    expect(HOWMANY_LEVELS).toHaveLength(HOWMANY_LEVEL_COUNT);
    expect(HOWMANY_LAYOUT.map((u) => u.levels.length)).toEqual([8, 8, 8, 8, 8, 8, 8, 8]);
    expect(HOWMANY_LAYOUT.map((u) => u.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `unit-${n}`));
    expect(HOWMANY_LAYOUT.flatMap((u) => u.levels)).toEqual(HOWMANY_LEVELS.map((l) => l.id));
    expect(HOWMANY_LEVELS[0]!.id).toBe('u1-1');
    expect(HOWMANY_LEVELS[63]!.id).toBe('u8-8');
    expect(HOWMANY_LEVELS[0]!.goal).toEqual({ ro: '4 pași cu numere de la 1 la 2.', en: '4 steps with numbers from 1 to 2.' });
    expect(HOWMANY_LEVELS.filter((l) => l.boss).map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8].map((n) => `u${n}-8`));
    for (const l of HOWMANY_LEVELS) for (const text of [l.title.ro, l.title.en, l.goal.ro, l.goal.en]) expect(text.length).toBeGreaterThan(3);
  });

  test('is a game of levels only, and a gentle one', () => {
    expect(howManyModule.endless).toBeUndefined();
    expect(howManyModule.gentle).toBe(true);
    expect(howManyModule.Game).toBe(HowManyGame);
    expect(howManyModule.units).toHaveLength(8);
    const tones = howManyModule.units.map((u) => u.tone);
    for (const tone of tones) expect(['brand', 'green', 'blue', 'gold', 'purple', 'streak']).toContain(tone);
    for (let i = 1; i < tones.length; i++) expect(tones[i]).not.toBe(tones[i - 1]);
    howManyModule.units.forEach((u, i) => {
      expect(u.title.ro.length).toBeGreaterThan(3);
      expect(u.about.en.length).toBeGreaterThan(10);
      expect(u.friends).toHaveLength(2);
      // the friend who asks in the unit's levels stands first by it on the path
      expect(u.friends[0]!.who).toBe(HOSTS[i]);
      expect(u.friends[1]!.who).not.toBe(u.friends[0]!.who);
    });
    // every friend of the seven asks in a unit, and every kind of task has a unit that brings it in
    expect(new Set(HOSTS).size).toBe(7);
    expect(new Set(LEVELS.map((l) => l.intro).filter(Boolean))).toEqual(new Set(KINDS));
  });
});
