import { readFileSync } from 'node:fs';
import { createRef } from 'react';
import { act, render } from '@testing-library/react';
import { GameStage } from './GameStage';
import { Art } from '../splash/ui/Art';
import { BACK_MS, useBoard } from './run';

const see = (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
  document.dispatchEvent(new Event('visibilitychange'));
};

describe('a board on an iPhone', () => {
  afterEach(() => { Reflect.deleteProperty(document, 'hidden'); vi.useRealTimers(); });

  test('paints its pictures anew once the app is seen again: Safari may have given every canvas back empty', () => {
    vi.useFakeTimers();
    const retheme = vi.fn();
    const [wrap, canvas] = [createRef<HTMLDivElement>(), createRef<HTMLCanvasElement>()];
    function Game() { useBoard(wrap, canvas, () => ({ resize: () => {}, retheme })); return <div ref={wrap}><canvas ref={canvas} /></div>; }
    const { unmount } = render(<Game />);
    see(true);
    vi.advanceTimersByTime(BACK_MS * 2);
    expect(retheme).not.toHaveBeenCalled();
    see(false);
    vi.advanceTimersByTime(BACK_MS);
    expect(retheme).toHaveBeenCalledTimes(1);
    see(true); see(false);
    unmount();
    vi.advanceTimersByTime(BACK_MS);
    expect(retheme).toHaveBeenCalledTimes(1);
  });

  test('paints the small pictures of its cards anew too, which nothing else would draw again', () => {
    vi.useFakeTimers();
    const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
    const got = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
    const draw = vi.fn();
    render(<Art size={40} draw={draw} />);
    expect(draw).toHaveBeenCalledTimes(1);
    see(true);
    see(false);
    act(() => { vi.advanceTimersByTime(BACK_MS); });
    expect(draw).toHaveBeenCalledTimes(2);
    got.mockRestore();
  });

  test('is not pulled about by its bar: no touch pans the page, and the root itself says not to bounce', () => {
    const { container } = render(<GameStage gameId="test" hud={<div>bara</div>} wrapRef={createRef()} canvasRef={createRef()} boardLabel="Tabla" said="">{null}</GameStage>);
    expect(container.querySelector('[data-game]')).toHaveClass('touch-none');
    // (Safari does not take `overscroll-behavior` from the body, as the others do)
    const css = readFileSync('src/design/global.css', 'utf8');
    expect(/\n {2}html \{([^}]*)\}/.exec(css)![1]).toMatch(/overscroll-behavior: none/);
  });
});
