import { act, fireEvent, render, screen } from '@testing-library/react';
import { Stage } from '../../stage/Stage';
import { DropZones } from '../DropZones';
import { Draggable } from '../Draggable';
import { useTap, TAP_SLOP } from '../useTap';
import { DRAG_THRESHOLD } from '../useDrag';
import { pointerPolicy } from '../pointer';
import type { DropZone } from '../DragContext';

/**
 * The input kit of doc 05 §8 with synthetic pointer events (doc 14 §2). jsdom lays nothing out: the stage's rect is
 * at the origin with scale 1, so client pixels equal stage units, and every element's rect is a point at (0, 0).
 */
const down = (el: Element, x: number, y: number, o: Partial<PointerEventInit> = {}) => fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'touch', button: 0, clientX: x, clientY: y, ...o });
const move = (el: Element, x: number, y: number, o: Partial<PointerEventInit> = {}) => fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX: x, clientY: y, ...o });
const up = (el: Element, x: number, y: number, o: Partial<PointerEventInit> = {}) => fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'touch', button: 0, clientX: x, clientY: y, ...o });

beforeEach(() => pointerPolicy.reset());

function TapButton({ onTap, disabled }: { onTap(): void; disabled?: boolean }) {
  const tap = useTap(onTap, { disabled });
  return <button type="button" data-testid="tap" {...tap}>tap</button>;
}
const inStage = (ui: React.ReactNode) => render(<Stage label="test">{ui}</Stage>);

describe('useTap (doc 05 §8.2)', () => {
  it('fires on release within the slop and the hit area, with no time limit', () => {
    const onTap = vi.fn();
    inStage(<TapButton onTap={onTap} />);
    const el = screen.getByTestId('tap');
    down(el, 2, 2);
    expect(el).toHaveAttribute('data-pressed', 'true');
    up(el, 10, 2);                                                         // moved 8 < 24, inside the art grown by 12
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(el).not.toHaveAttribute('data-pressed');
  });
  it('does not fire after moving 24 units or more, outside the hit area, disabled, or with a secondary mouse button', () => {
    const onTap = vi.fn();
    const { rerender } = inStage(<TapButton onTap={onTap} />);
    const el = screen.getByTestId('tap');
    down(el, 0, 0); up(el, TAP_SLOP, 0);                                    // slop
    down(el, 0, 0); move(el, 10, 0); up(el, 0, 20);                         // outside the art grown by 12
    down(el, 0, 0, { pointerType: 'mouse', button: 2 }); up(el, 0, 0, { pointerType: 'mouse', button: 2 });
    rerender(<Stage label="test"><TapButton onTap={onTap} disabled /></Stage>);
    down(el, 0, 0); up(el, 0, 0);
    expect(onTap).not.toHaveBeenCalled();
  });
  it('a cancel ends the press; keyboard activation (click with detail 0) taps', () => {
    const onTap = vi.fn();
    inStage(<TapButton onTap={onTap} />);
    const el = screen.getByTestId('tap');
    down(el, 0, 0);
    fireEvent.pointerCancel(el, { pointerId: 1 });
    up(el, 0, 0);
    expect(onTap).not.toHaveBeenCalled();
    fireEvent.click(el, { detail: 0 });
    expect(onTap).toHaveBeenCalledTimes(1);
    fireEvent.click(el, { detail: 1 });                                     // a pointer click is not a second tap
    expect(onTap).toHaveBeenCalledTimes(1);
  });
});

const zone = (id: string, x: number, accepts = true, magnet = 40): DropZone => ({
  id, rect: { x, y: 0, w: 100, h: 100 }, magnet, accepts: () => accepts, look: 'slot', label: `zone ${id}`,
});
function Scene({ onDrop, onTap, zones, locked, onPoke }: { onDrop(z: string | null): boolean | void; onTap?(): void; zones: DropZone[]; locked?: boolean; onPoke?(): void }) {
  return (
    <>
      <DropZones zones={zones} />
      <Draggable id="a" home={{ x: 0, y: 0 }} width={100} height={100} label="item a" onDrop={onDrop} onTap={onTap} locked={locked} onPoke={onPoke}><span /></Draggable>
    </>
  );
}

describe('useDrag and drop zones (doc 05 §8.3)', () => {
  it('starts a drag only past the 12-unit threshold and drops on the nearest accepting zone, magnet included', () => {
    const onDrop = vi.fn(() => true);
    inStage(<Scene onDrop={onDrop} zones={[zone('near', 300), zone('far', 600)]} />);
    const el = screen.getByTestId('item-a');
    down(el, 10, 10);
    move(el, 10 + DRAG_THRESHOLD - 1, 10);
    expect(el).toHaveAttribute('data-state', 'held');
    move(el, 280, 50);                                                      // inside the near zone's magnet (300 − 40)
    expect(el).toHaveAttribute('data-state', 'dragging');
    expect(screen.getByTestId('zone-near')).toHaveAttribute('data-candidate', 'true');
    up(el, 280, 50);
    expect(onDrop).toHaveBeenCalledWith('near');
    expect(el).toHaveAttribute('data-state', 'idle');
  });
  it('reports a refusing zone under the pointer, and nothing outside every zone', () => {
    const onDrop = vi.fn(() => false);
    inStage(<Scene onDrop={onDrop} zones={[zone('no', 300, false)]} />);
    const el = screen.getByTestId('item-a');
    down(el, 10, 10); move(el, 350, 50); up(el, 350, 50);
    expect(onDrop).toHaveBeenLastCalledWith('no');
    down(el, 10, 10); move(el, 900, 600); up(el, 900, 600);
    expect(onDrop).toHaveBeenLastCalledWith(null);
  });
  it('ignores a second pointer while dragging; a cancel returns the item (drop on null)', () => {
    const onDrop = vi.fn();
    inStage(<Scene onDrop={onDrop} zones={[zone('z', 300)]} />);
    const el = screen.getByTestId('item-a');
    down(el, 10, 10); move(el, 200, 50);
    expect(pointerPolicy.claim(2, Symbol('other'))).toBe(false);           // a second touch elsewhere
    down(el, 320, 50, { pointerId: 2 });
    up(el, 320, 50, { pointerId: 2 });
    expect(onDrop).not.toHaveBeenCalled();
    expect(el).toHaveAttribute('data-state', 'dragging');
    fireEvent.pointerCancel(el, { pointerId: 1 });
    expect(onDrop).toHaveBeenCalledWith(null);
    expect(el).toHaveAttribute('data-state', 'idle');
  });
  it('a resting pointer is replaced by a new press', () => {
    const rest = Symbol('rest');
    expect(pointerPolicy.claim(7, rest)).toBe(true);
    expect(pointerPolicy.claim(8, Symbol('new'))).toBe(true);
    expect(pointerPolicy.wasReplaced(7)).toBe(true);
    expect(pointerPolicy.isActive(7, rest)).toBe(false);
  });
  it('tap-to-move: a tap selects, the accepting zone becomes a named button, choosing it drops there', () => {
    const onDrop = vi.fn(() => true);
    inStage(<Scene onDrop={onDrop} zones={[zone('z', 300), zone('no', 600, false)]} />);
    const el = screen.getByTestId('item-a');
    down(el, 10, 10); up(el, 12, 10);
    expect(el).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: 'zone no' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'zone z' }));
    expect(onDrop).toHaveBeenCalledWith('z');
    expect(el).toHaveAttribute('aria-pressed', 'false');
  });
  it('keyboard: Enter selects (click with detail 0), Escape deselects; tap-to-move equals drag', () => {
    const onDrop = vi.fn(() => true);
    inStage(<Scene onDrop={onDrop} zones={[zone('z', 300)]} />);
    const el = screen.getByTestId('item-a');
    fireEvent.click(el, { detail: 0 });
    expect(el).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(el, { key: 'Escape' });
    expect(el).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(el, { detail: 0 });
    act(() => { screen.getByRole('button', { name: 'zone z' }).click(); });
    expect(onDrop).toHaveBeenCalledWith('z');
  });
  it('an item with onTap taps instead of selecting; a locked item only pokes', () => {
    const onTap = vi.fn();
    const onPoke = vi.fn();
    const onDrop = vi.fn();
    const { rerender } = inStage(<Scene onDrop={onDrop} onTap={onTap} zones={[zone('z', 300)]} />);
    const el = screen.getByTestId('item-a');
    down(el, 10, 10); up(el, 10, 10);
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(el).toHaveAttribute('aria-pressed', 'false');
    rerender(<Stage label="test"><Scene onDrop={onDrop} zones={[zone('z', 300)]} locked onPoke={onPoke} /></Stage>);
    const locked = screen.getByTestId('item-a');
    expect(locked).toHaveAttribute('data-state', 'locked');
    down(locked, 2, 2); move(locked, 200, 2); up(locked, 2, 2);
    expect(onPoke).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
  });
});
