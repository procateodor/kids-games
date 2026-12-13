import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Stage } from '../../stage/Stage';
import { pointerPolicy } from '../pointer';
import { activeSlot, firstEmpty, rowRects, stepSlot } from '../slotPicker';
import { useSlotPicker } from '../useSlotPicker';
import { SlotRow } from '../SlotRow';
import { nextTile, Tray, type TrayTile } from '../Tray';

/** The slot row, the tray and tap-to-place with the keyboard (games plan §2, „Interaction”). jsdom lays nothing
 *  out: the stage is at the origin with scale 1 and every element's rect is a point at (0, 0). */
beforeEach(() => pointerPolicy.reset());

describe('slot picker logic', () => {
  it('the active slot is the chosen editable one, otherwise the first empty editable one', () => {
    expect(firstEmpty(['a', null, null])).toBe(1);
    expect(firstEmpty([null, null, 'b'], [false, true, true])).toBe(1);
    expect(firstEmpty(['a', 'b'])).toBeNull();
    expect(activeSlot(2, ['a', null, 'c'])).toBe(2);
    expect(activeSlot(0, [null, null], [false, true])).toBe(1);           // a given slot is never active
    expect(activeSlot(5, ['a', null])).toBe(1);
  });
  it('the arrow keys step over given slots and stop at the ends', () => {
    const editable = [true, false, true, true];
    expect(stepSlot(0, 1, 4, editable)).toBe(2);
    expect(stepSlot(2, -1, 4, editable)).toBe(0);
    expect(stepSlot(3, 1, 4, editable)).toBe(3);
    expect(stepSlot(null, 1, 4, editable)).toBe(0);
    expect(stepSlot(null, -1, 4, editable)).toBe(3);
  });
  it('rowRects centres one row in its area', () => {
    const r = rowRects(3, { x: 0, y: 400, w: 1000, h: 200 }, { w: 120, h: 120 }, 20);
    expect(r.map((x) => x.x)).toEqual([300, 440, 580]);
    expect(r[0]).toMatchObject({ y: 440, w: 120, h: 120 });
  });
});

const TILES = ['t4', 't5', 't7'];
function Harness({ initial = [null, null, null], editable, disabled, log }: {
  initial?: Array<string | null>; editable?: boolean[]; disabled?: boolean; log: string[];
}) {
  const [filled, setFilled] = useState(initial);
  const picker = useSlotPicker({
    filled, editable, disabled,
    onPlace: (tile, slot) => { log.push(`place ${tile}@${slot}`); setFilled((f) => f.map((x, i) => (i === slot ? tile : x === tile ? null : x))); },
    onClear: (slot) => { log.push(`clear ${slot}`); setFilled((f) => f.map((x, i) => (i === slot ? null : x))); },
  });
  const rects = rowRects(filled.length, { x: 0, y: 400, w: 1280, h: 160 }, { w: 120, h: 120 }, 24);
  const tiles: TrayTile[] = TILES.map((id, index) => ({ id, index, home: { x: 200 + index * 150, y: 600 }, label: `tile ${id}` }))
    .filter((t) => !filled.includes(t.id));
  return (
    <>
      <SlotRow picker={picker} rects={rects} label="stones" slotLabel={(i, t) => `slot ${i + 1}: ${t ?? 'empty'}`}
        renderTile={(id) => <span>{id}</span>} marks={[null, 'wrong']} />
      <Tray picker={picker} tiles={tiles} size={{ w: 120, h: 120 }} label="tray" renderTile={(id) => <span>{id}</span>} />
    </>
  );
}
const setup = (p: Omit<Parameters<typeof Harness>[0], 'log'> = {}) => {
  const log: string[] = [];
  render(<Stage label="test"><Harness {...p} log={log} /></Stage>);
  return log;
};
const tap = (el: Element) => {
  fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0 });
  fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0 });
};
const slot = (i: number) => screen.getByTestId(`slot-${i}`);
const tile = (id: string) => screen.getByRole('button', { name: `tile ${id}` });

describe('SlotRow and Tray with useSlotPicker', () => {
  it('every slot and tile is a named button; the first empty slot is active; marks are drawn', () => {
    setup();
    expect(screen.getByRole('group', { name: 'stones' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'tray' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'slot 1: empty' })).toBe(slot(0));
    expect(slot(0)).toHaveAttribute('data-active', 'true');
    expect(slot(0)).toHaveAttribute('aria-current', 'step');
    expect(slot(1)).toHaveAttribute('data-mark', 'wrong');
    expect(tile('t4')).toBeTruthy();
  });
  it('a tapped tile goes to the active slot, and the next empty slot becomes active', () => {
    const log = setup();
    tap(tile('t5'));
    expect(log).toEqual(['place t5@0']);
    expect(slot(0)).toHaveAccessibleName('slot 1: t5');
    expect(slot(1)).toHaveAttribute('data-active', 'true');
    expect(screen.queryByRole('button', { name: 'tile t5' })).toBeNull();
  });
  it('tapping an empty slot makes it active; tapping a full one sends its tile back and keeps it active', () => {
    const log = setup();
    tap(slot(2));
    expect(slot(2)).toHaveAttribute('data-active', 'true');
    tap(tile('t7'));
    expect(log).toEqual(['place t7@2']);
    tap(slot(2));
    expect(log).toEqual(['place t7@2', 'clear 2']);
    expect(slot(2)).toHaveAttribute('data-active', 'true');
    expect(tile('t7')).toBeTruthy();
  });
  it('keyboard: Enter on a tile places it; ←/→ move the active slot; Delete empties it; Esc lets go', () => {
    const log = setup();
    fireEvent.click(tile('t4'), { detail: 0 });                              // Enter or Space on the focused tile
    expect(log).toEqual(['place t4@0']);
    expect(slot(1)).toHaveAttribute('data-active', 'true');
    fireEvent.keyDown(tile('t5'), { key: 'ArrowLeft' });
    expect(slot(0)).toHaveAttribute('data-active', 'true');
    fireEvent.keyDown(slot(0), { key: 'Delete' });
    expect(log).toEqual(['place t4@0', 'clear 0']);
    fireEvent.keyDown(slot(0), { key: 'ArrowRight' });
    fireEvent.keyDown(slot(0), { key: 'ArrowRight' });
    expect(slot(2)).toHaveAttribute('data-active', 'true');
    const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    const outside = vi.fn();
    window.addEventListener('keydown', outside);
    act(() => { slot(2).dispatchEvent(esc); });
    window.removeEventListener('keydown', outside);
    expect(outside).not.toHaveBeenCalled();                                    // the first Esc is the picker's
    expect(slot(0)).toHaveAttribute('data-active', 'true');
    fireEvent.keyDown(slot(0), { key: 'Backspace' });                        // empty slot: nothing to clear
    expect(log).toEqual(['place t4@0', 'clear 0']);
  });
  it('given slots are skipped and never change', () => {
    const log = setup({ initial: [null, 'g', null], editable: [true, false, true] });
    tap(tile('t4'));
    expect(slot(2)).toHaveAttribute('data-active', 'true');
    tap(slot(1));
    fireEvent.keyDown(slot(2), { key: 'ArrowLeft' });
    expect(slot(0)).toHaveAttribute('data-active', 'true');
    expect(slot(1)).toHaveAttribute('data-state', 'given');
    expect(slot(1)).toHaveAttribute('aria-disabled', 'true');
    expect(log).toEqual(['place t4@0']);
  });
  it('nothing happens while disabled (a run plays, the level is won)', () => {
    const log = setup({ disabled: true });
    tap(tile('t4'));
    tap(slot(1));
    fireEvent.keyDown(slot(1), { key: 'ArrowRight' });
    expect(log).toEqual([]);
    expect(slot(0)).not.toHaveAttribute('data-active');
  });
  it('a tile dragged onto a slot is placed there', () => {
    const log = setup();
    const el = tile('t7');
    fireEvent.pointerDown(el, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 210, clientY: 610 });
    // slot 3 of the row is at x 724…844, y 420…540 (rowRects above)
    fireEvent.pointerMove(el, { pointerId: 1, pointerType: 'touch', clientX: 780, clientY: 470 });
    fireEvent.pointerUp(el, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 780, clientY: 470 });
    expect(log).toEqual(['place t7@2']);
  });
  it('keyboard focus never falls to the page: a placed tile hands it to the next tile, the last one to its slot', () => {
    setup();
    tile('t5').focus();
    fireEvent.click(tile('t5'), { detail: 0 });                              // Enter on the focused tile: t5 → slot 1
    expect(screen.queryByRole('button', { name: 'tile t5' })).toBeNull();
    expect(document.activeElement).toBe(tile('t7'));                         // the next one along
    fireEvent.click(tile('t7'), { detail: 0 });                              // t7 → slot 2
    expect(document.activeElement).toBe(tile('t4'));                         // none after it: the one before
    fireEvent.click(tile('t4'), { detail: 0 });                              // t4 → slot 3: the tray is empty
    expect(document.activeElement).toBe(slot(2));                            // the slot just filled
  });
  it('a tile that leaves while focus is elsewhere does not steal focus', () => {
    setup();
    tile('t4').focus();
    slot(1).focus();
    tap(tile('t4'));
    expect(document.activeElement).toBe(slot(1));
  });
  it('nextTile picks the next place along, else the one before', () => {
    const ts = [{ index: 0 }, { index: 2 }, { index: 5 }];
    expect(nextTile(ts, 1)).toEqual({ index: 2 });
    expect(nextTile(ts, 6)).toEqual({ index: 5 });
    expect(nextTile([], 1)).toBeUndefined();
  });
});
