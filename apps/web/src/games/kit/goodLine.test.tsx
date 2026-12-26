import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { BackToPath, HeartWon, RivalPassed } from './help';
import { bestLine, type ResultWonProps } from './Overlays';
import { Endless, Lost, Won } from './Results';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const won = (over: Partial<ResultWonProps> = {}, rival: ReactNode = null, leave: (() => void) | null = null) => (
  <BackToPath.Provider value={leave}><RivalPassed.Provider value={rival}>
    <Won t={t} title="Gardul" stars={3} score={10} xp={25} still hasNext onNext={() => {}} onRetry={() => {}} {...over} />
  </RivalPassed.Provider></BackToPath.Provider>
);

describe('the way from a level won back to the path', () => {
  beforeEach(() => { vi.spyOn(performance, 'now').mockReturnValue(1e6); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('is a key of the card, last in its order, while the focus stays with the next level', () => {
    const leave = vi.fn();
    render(won({}, null, leave));
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual([t.next, t.playAgain, t.backToMap]);
    expect(screen.getByRole('button', { name: t.next })).toHaveFocus();
    vi.spyOn(performance, 'now').mockReturnValue(1e6 + 5000);
    fireEvent.click(screen.getByRole('button', { name: t.backToMap }));
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it('is the main key alone where no level is left', () => {
    render(won({ hasNext: false }, null, () => {}));
    expect(screen.getAllByRole('button', { name: t.backToMap })).toHaveLength(1);
  });
});

describe('one good line on a result, at most', () => {
  it('a level won tells of a rival passed, unless the game has news of its own', () => {
    const { rerender } = render(won({}, 'Ai trecut de Vulpița!'));
    expect(screen.getByText('Ai trecut de Vulpița!')).toBeInTheDocument();
    rerender(won({ news: 'Pilot nou!' }, 'Ai trecut de Vulpița!'));
    expect(screen.queryByText('Ai trecut de Vulpița!')).toBeNull();
    expect(screen.getByText('Pilot nou!')).toBeInTheDocument();
  });

  it('what the child has won to keep comes before the game’s own news: on a unit’s last level the sticker was never named', () => {
    render(won({ news: 'Provocarea e trecută!' }, <span key="won">Abțibild nou: Cometa</span>));
    expect(screen.getByText('Abțibild nou: Cometa')).toBeInTheDocument();
    expect(document.querySelector('[data-rival-passed]')).not.toBeNull();
    expect(screen.queryByText('Provocarea e trecută!')).toBeNull();
  });

  it('an endless run too, unless it won a heart', () => {
    const run = (heart: boolean) => (
      <HeartWon.Provider value={heart}><RivalPassed.Provider value="Ai trecut de Vulpița!">
        <Endless t={t} stars={1} score={60} xp={9} newBest={false} best={90} still onRetry={() => {}} onExit={() => {}} />
      </RivalPassed.Provider></HeartWon.Provider>
    );
    const { rerender } = render(run(false));
    expect(screen.getByText('Ai trecut de Vulpița!')).toBeInTheDocument();
    rerender(run(true));
    expect(screen.queryByText('Ai trecut de Vulpița!')).toBeNull();
    expect(screen.getByText(t.heartWon)).toBeInTheDocument();
  });
});

it('a friend cheers over a level won, as one is sad over a level lost (the card had only stars)', () => {
  const { container } = render(won());
  const friend = container.querySelector('[data-slot="level-complete"] > svg, [data-slot="level-complete"] > [data-character]') ?? container.querySelector('[data-slot="level-complete"]')!.firstElementChild!;
  expect(friend.getAttribute('role')).not.toBe('img');
  expect(friend.querySelector('svg') ?? friend).toBeInstanceOf(SVGElement);
});

it('the friend of a result has room over their ears for the hop: the card scrolls, and what goes past its top is cut', () => {
  const { unmount } = render(won());
  const over = () => document.querySelector('[role="dialog"] [data-slot="character"], [role="dialog"] svg')!.getAttribute('class') ?? '';
  expect(over()).toMatch(/max-sm:mt-1/);
  expect(over()).not.toMatch(/(^|[\s:])-mt-/);
  unmount();
  render(<Endless t={t} stars={3} score={10} xp={5} newBest best={4} still onRetry={() => {}} onExit={() => {}} />);
  expect(over()).toMatch(/max-sm:mt-1/);
  expect(over()).not.toMatch(/(^|[\s:])-mt-/);
});

test('a goal is written „3/8”, and a number of four digits has its point (D-268)', () => {
  render(<Lost t={t} title="Gardul" heading="Gata" icon={null} hint="Mai încearcă." score={2334} goal={{ value: 3, max: 8, label: 'Mere' }} still onRetry={() => {}} onExit={() => {}} />);
  expect(screen.getByText('3/8')).toBeInTheDocument();
  expect(screen.getByText('2.334')).toBeInTheDocument();
  expect(bestLine(t, 2334)).toBe('Record: 2.334');
});
