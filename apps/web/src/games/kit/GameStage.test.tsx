import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { GameStage } from './GameStage';
import './guards';
import { PauseMenu, Countdown } from './Overlays';
import { OVER_REST_MS, TouchPad, type PadDir } from './TouchPad';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const labels = { label: 'Săgeți', up: 'Sus', down: 'Jos', left: 'Stânga', right: 'Dreapta' };

function Stage({ onPress = () => {}, axes = 'both' as const, over = null as React.ReactNode }: { onPress?: (d: PadDir) => void; axes?: 'both' | 'horizontal'; over?: React.ReactNode }) {
  return (
    <GameStage gameId="test" hud={<div>bara</div>} wrapRef={createRef()} canvasRef={createRef()} boardLabel="Tabla" said=""
      controlsAt="split" controls={<TouchPad axes={axes} labels={labels} onPress={onPress} />}>
      {over}
    </GameStage>
  );
}

test('the stage is clipped, not merely hidden: what stands past its edge cannot scroll the whole game up', () => {
  render(<Stage />);
  expect(document.querySelector('[data-game]')).toHaveClass('supports-[overflow:clip]:overflow-clip');
});

describe('GameStage and the on-screen keys (D-169)', () => {
  test('the four arrows stand in one row split between the thumbs: across under the left, up and down under the right', () => {
    const onPress = vi.fn();
    render(<Stage onPress={onPress} />);
    const pad = screen.getByRole('group', { name: 'Săgeți' });
    expect(pad.closest('[data-controls]')).toHaveAttribute('data-controls', 'split');
    const [left, right] = Array.from(pad.children);
    expect(within(left as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Stânga', 'Dreapta']);
    expect(within(right as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Sus', 'Jos']);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Sus' }));
    expect(onPress).toHaveBeenLastCalledWith('up');
  });

  test('two keys: one under each thumb', () => {
    render(<Stage axes="horizontal" />);
    const pad = screen.getByRole('group', { name: 'Săgeți' });
    expect(Array.from(pad.children).map((h) => within(h as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label')))).toEqual([['Stânga'], ['Dreapta']]);
  });

  test('under a panel the keys keep their place and take nothing', () => {
    render(<GameStage gameId="test" hud={null} wrapRef={createRef()} canvasRef={createRef()} boardLabel="Tabla" said=""
      controlsAt="split" controlsIdle controls={<TouchPad labels={labels} onPress={() => {}} />}>{null}</GameStage>);
    expect(screen.getByLabelText('Săgeți').closest('[data-controls]')).toHaveAttribute('inert');
  });

  test('no keys, no room kept for them', () => {
    const { container } = render(
      <GameStage gameId="test" hud={null} wrapRef={createRef()} canvasRef={createRef()} boardLabel="Tabla" said="" controlsAt="split" controls={false}>{null}</GameStage>,
    );
    expect(container.querySelector('[data-controls]')).toBeNull();
  });

  test('the panels and the countdown are fixed to the whole screen, over the bar, not to the board', () => {
    render(<Stage over={<><PauseMenu t={t} onResume={() => {}} onRestart={() => {}} onExit={() => {}} /><Countdown n={3} t={t} still /></>} />);
    const dialog = screen.getByRole('dialog', { name: 'Pauză' });
    expect(dialog.parentElement).toHaveClass('fixed', 'inset-0');
    expect(screen.getByText('3').closest('[aria-hidden]')).toHaveClass('fixed', 'inset-0');
    // the screen contains its layout, so `fixed` is the screen the game fills, whatever page it lies in
    expect(dialog.closest('[data-game]')!.className).toContain('[contain:layout]');
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
  });
});

describe('a tap on a key beside a hand that rests on the board', () => {
  const touch = (pointerId: number, x: number) => ({ pointerId, pointerType: 'touch', isPrimary: pointerId === 1, clientX: x, clientY: 9 });
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const setup = () => {
    const onClick = vi.fn();
    render(<Stage over={<button type="button" onClick={onClick}>4</button>} />);
    const key = screen.getByRole('button', { name: '4' });
    const tap = (id: number, to = 50) => { fireEvent.pointerDown(key, touch(id, 50)); fireEvent.pointerUp(key, touch(id, to)); };
    const rest = () => fireEvent.pointerDown(screen.getByRole('img', { name: 'Tabla' }), touch(1, 5));
    const wait = () => act(() => { vi.advanceTimersByTime(100); });
    return { onClick, key, tap, rest, wait };
  };

  test('presses the key once, as a pointer’s click, though the browser sends none', () => {
    const { onClick, key, tap, rest, wait } = setup();
    rest();
    tap(2);
    wait();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]![0].detail).toBe(1);
    // a browser that does send one is not answered twice
    tap(3);
    fireEvent.click(key, { detail: 1 });
    wait();
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  test('a finger alone is left to the browser, and a finger that slid is no tap', () => {
    const { onClick, tap, rest, wait } = setup();
    tap(1);
    wait();
    rest();
    tap(2, 90);
    wait();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('a pinch on a laptop’s trackpad', () => {
  test('does not zoom the page over the board in play; over a panel it does, and a plain wheel is let through', () => {
    render(<Stage over={<PauseMenu t={t} onResume={() => {}} onRestart={() => {}} onExit={() => {}} />} />);
    // (`fireEvent` says whether the event may do what the browser does of itself)
    expect(fireEvent.wheel(screen.getByRole('img', { name: 'Tabla' }), { ctrlKey: true, deltaY: -10 })).toBe(false);
    expect(fireEvent.wheel(screen.getByRole('img', { name: 'Tabla' }), { deltaY: -10 })).toBe(true);
    expect(fireEvent.wheel(screen.getByRole('dialog'), { ctrlKey: true, deltaY: -10 })).toBe(true);
  });
});

describe('keys laid over the board (D-195)', () => {
  function Over({ onPress = () => {}, axes = 'both' as const, keys = true }: { onPress?: (d: PadDir) => void; axes?: 'both' | 'horizontal'; keys?: boolean }) {
    return (
      <GameStage gameId="test" hud={<div>bara</div>} wrapRef={createRef()} canvasRef={createRef()} boardLabel="Tabla" said="" bleed
        controlsAt="over" controls={keys && <TouchPad over axes={axes} labels={labels} onPress={onPress} />}>
        {null}
      </GameStage>
    );
  }
  afterEach(() => { vi.useRealTimers(); });

  test('the keys take no row and no column: their box lies over the whole stage and lets touches through', () => {
    const { container } = render(<Over />);
    const box = container.querySelector('[data-controls]')!;
    expect(box).toHaveAttribute('data-controls', 'over');
    expect(box).toHaveClass('absolute', 'inset-0', 'pointer-events-none');
    // clear of the home bar and of a notch
    expect(box.className).toContain('pb-[max(8px,env(safe-area-inset-bottom))]');
    expect(box.className).toContain('pl-[max(8px,env(safe-area-inset-left))]');
    // the stage keeps no track for them (the split placement's three columns, the row placement's second one)
    expect(box.parentElement!.className).not.toContain('landscape:grid-cols');
    // the board's box is the stage's first child, as in every placement
    expect(box.parentElement!.firstElementChild).toHaveClass('touch-none');
  });

  test('each thumb has its keys in a column in its corner: real buttons with their names, see-through, pressed on pointer down', () => {
    const onPress = vi.fn();
    render(<Over onPress={onPress} />);
    const pad = screen.getByRole('group', { name: 'Săgeți' });
    expect(pad).toHaveAttribute('data-touch-pad', 'both');
    const [left, right] = Array.from(pad.children) as HTMLElement[];
    expect(within(left!).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Stânga', 'Dreapta']);
    expect(within(right!).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Sus', 'Jos']);
    for (const half of [left!, right!]) expect(half).toHaveClass('flex-col', 'pointer-events-auto');
    for (const key of screen.getAllByRole('button')) {
      // the kit's key size (64 px, 72 on a tablet) and its see-through face
      expect(key).toHaveClass('size-[64px]', 'md:size-[72px]');
      expect(key.className).toContain('var(--neutral-face)_62%');
    }
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Jos' }));
    expect(onPress).toHaveBeenLastCalledWith('down');
    // a keyboard's press on a focused key comes as a click with no pointer
    fireEvent.click(screen.getByRole('button', { name: 'Stânga' }), { detail: 0 });
    expect(onPress).toHaveBeenLastCalledWith('left');
  });

  test('the keys rest pale and come up while they are used', () => {
    vi.useFakeTimers();
    render(<Over axes="horizontal" />);
    const pad = screen.getByRole('group', { name: 'Săgeți' });
    expect(pad).toHaveAttribute('data-over', 'rest');
    expect(pad).toHaveClass('opacity-70');
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Stânga' }));
    expect(pad).toHaveAttribute('data-over', 'used');
    expect(pad).not.toHaveClass('opacity-70');
    act(() => { vi.advanceTimersByTime(OVER_REST_MS - 100); });
    // another press keeps them up
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Dreapta' }));
    act(() => { vi.advanceTimersByTime(OVER_REST_MS - 100); });
    expect(pad).toHaveAttribute('data-over', 'used');
    act(() => { vi.advanceTimersByTime(200); });
    expect(pad).toHaveAttribute('data-over', 'rest');
  });

  test('no keys (a mouse and a keyboard, or before the start): nothing over the board', () => {
    const { container } = render(<Over keys={false} />);
    expect(container.querySelector('[data-controls]')).toBeNull();
  });

  test('a pad that is not over the board is as it was: solid keys, a row that turns into columns on a screen held sideways', () => {
    render(<Stage />);
    const pad = screen.getByRole('group', { name: 'Săgeți' });
    expect(pad).not.toHaveAttribute('data-over');
    expect(pad.className).not.toContain('opacity');
    expect(pad.firstElementChild).toHaveClass('landscape:flex-col');
    expect(pad.firstElementChild).not.toHaveClass('flex-col');
    expect(screen.getByRole('button', { name: 'Sus' }).className).not.toContain('var(--neutral-face)_62%');
  });
});

describe('thumbs on the on-screen keys (D-272)', () => {
  const at = (x: number) => ({ left: x, right: x + 64, top: 0, bottom: 64, width: 64, height: 64, x, y: 0, toJSON() { /* unused */ } });
  const touch = (pointerId: number, clientX = 0, isPrimary = pointerId === 1) => ({ pointerId, pointerType: 'touch', isPrimary, clientX, clientY: 30 });

  test('a thumb that slides from one key onto another presses that one too, and back again', () => {
    const onPress = vi.fn();
    render(<TouchPad labels={labels} onPress={onPress} />);
    const [left, right] = [screen.getByRole('button', { name: 'Stânga' }), screen.getByRole('button', { name: 'Dreapta' })];
    left.getBoundingClientRect = () => at(0); right.getBoundingClientRect = () => at(72);
    fireEvent.pointerDown(left, touch(1, 30));
    for (const x of [40, 60, 68, 80, 100, 50]) fireEvent.pointerMove(left, touch(1, x));
    expect(onPress.mock.calls.flat()).toEqual(['left', 'right', 'left']);
    fireEvent.pointerMove(left, touch(1, 100));
    expect(right).toHaveAttribute('data-pressed', 'true');
    expect(left).not.toHaveAttribute('data-pressed');
    fireEvent.pointerUp(left, touch(1, 100));
    expect(right).not.toHaveAttribute('data-pressed');
    fireEvent.pointerMove(left, touch(1, 50));
    expect(onPress).toHaveBeenCalledTimes(4);
  });

  test('a finger that lands beside the keys is handed on; one on a key is not', () => {
    const onMiss = vi.fn();
    render(<TouchPad labels={labels} onPress={() => {}} onMiss={onMiss} />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Sus' }), touch(1));
    expect(onMiss).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole('group', { name: 'Săgeți' }), touch(2));
    expect(onMiss).toHaveBeenCalledTimes(1);
  });
});
