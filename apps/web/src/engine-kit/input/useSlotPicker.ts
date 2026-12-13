import { useCallback, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { activeSlot, stepSlot, type Filled } from './slotPicker';

export interface SlotPickerOptions {
  /** What each slot holds, from the engine's state: a tile id, or null. Its length is the number of slots. */
  filled: Filled;
  /** `false` for a given slot the child never changes (default: every slot is editable). */
  editable?: ReadonlyArray<boolean>;
  /** While true (a run plays, the level is won) nothing places, clears or moves. */
  disabled?: boolean;
  /** Put a tile into a slot. Called for an empty slot, or for the active slot when the child moved it onto a full
   *  one with the arrow keys: the engine decides whether that replaces the tile (a decoy) or does nothing. */
  onPlace(tileId: string, slot: number): void;
  /** Send a slot's tile back to the tray. */
  onClear(slot: number): void;
}

export interface SlotPicker {
  /** The slot a tapped tile goes to: the one the child chose, otherwise the first empty one; it pulses. */
  active: number | null;
  /** Make a slot active (null: back to the first empty one). Ignored for a given slot. */
  choose(slot: number | null): void;
  /** A tile was tapped (or activated with Enter/Space): it goes to the active slot. */
  tapTile(tileId: string): void;
  /** A slot was tapped: a full one sends its tile back (and stays active), an empty one becomes active. */
  tapSlot(slot: number): void;
  /** A tile was dropped on a slot (drag, or tap-to-move): it goes there. False when nothing was placed (disabled, given). */
  placeAt(tileId: string, slot: number): boolean;
  /** Keys of the row and the tray, for the element that contains both (games plan §2): ←/→ move the active slot,
   *  Delete/Backspace empty it, Esc lets go of a chosen slot. Enter on a focused tile or slot is its button's click. */
  onKeyDown(e: KeyboardEvent<HTMLElement>): void;
  filled: Filled;
  editable?: ReadonlyArray<boolean>;
  disabled: boolean;
  /** `SlotRow` registers each slot's button, so focus can move to a slot (below). */
  registerSlot(slot: number, el: HTMLElement | null): void;
  /** Keyboard focus to the slot a tile went to last (else the active slot, else the first slot): `Tray` calls it when
   *  its last tile has left, so focus never falls back to the page. False when there is no slot to focus. */
  focusSlot(): boolean;
}

/**
 * Tap-to-place for a row of slots and a tray of tiles (games plan §2, „Interaction”): one tap on a tile gives one
 * result and dragging is never required. Headless: `SlotRow` and `Tray` draw it, or an engine binds it to its own art.
 */
export function useSlotPicker(o: SlotPickerOptions): SlotPicker {
  const [chosen, setChosen] = useState<number | null>(null);
  const chosenRef = useRef(chosen);
  chosenRef.current = chosen;
  const opts = useRef(o);
  opts.current = o;
  const active = o.disabled ? null : activeSlot(chosen, o.filled, o.editable);
  const activeRef = useRef(active);
  activeRef.current = active;
  const disabled = !!o.disabled;

  const choose = useCallback((slot: number | null) => {
    const { editable, filled } = opts.current;
    if (slot === null || (slot >= 0 && slot < filled.length && editable?.[slot] !== false)) setChosen(slot);
  }, []);
  const slots = useRef(new Map<number, HTMLElement>());
  const lastPlaced = useRef<number | null>(null);
  const registerSlot = useCallback((slot: number, el: HTMLElement | null) => {
    if (el) slots.current.set(slot, el); else slots.current.delete(slot);
  }, []);
  const focusSlot = useCallback(() => {
    const order = [lastPlaced.current, activeRef.current, ...[...slots.current.keys()].sort((a, b) => a - b)];
    for (const i of order) {
      const el = i === null ? undefined : slots.current.get(i);
      if (el?.isConnected) { el.focus(); return true; }
    }
    return false;
  }, []);
  const placeAt = useCallback((tileId: string, slot: number) => {
    const { disabled, editable, onPlace } = opts.current;
    if (disabled || editable?.[slot] === false) return false;
    lastPlaced.current = slot;
    setChosen(null);
    onPlace(tileId, slot);
    return true;
  }, []);
  const tapTile = useCallback((tileId: string) => {
    const slot = activeRef.current;
    if (slot !== null) placeAt(tileId, slot);
  }, [placeAt]);
  const tapSlot = useCallback((slot: number) => {
    const { disabled, editable, filled, onClear } = opts.current;
    if (disabled || editable?.[slot] === false) return;
    setChosen(slot);
    if (filled[slot] !== null) onClear(slot);
  }, []);
  const onKeyDown = useCallback((e: KeyboardEvent<HTMLElement>) => {
    const { disabled, editable, filled, onClear } = opts.current;
    if (disabled || e.ctrlKey || e.metaKey || e.altKey) return;
    const slot = activeRef.current;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setChosen(stepSlot(slot, e.key === 'ArrowLeft' ? -1 : 1, filled.length, editable));
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && slot !== null && filled[slot] !== null) {
      e.preventDefault();
      onClear(slot);
    } else if (e.key === 'Escape' && chosenRef.current !== null) {
      e.stopPropagation();     // the host's Esc (teacher bar) waits for the next press
      setChosen(null);
    }
  }, []);

  return useMemo(() => ({ active, choose, tapTile, tapSlot, placeAt, onKeyDown, filled: o.filled, editable: o.editable, disabled, registerSlot, focusSlot }),
    [active, choose, tapTile, tapSlot, placeAt, onKeyDown, o.filled, o.editable, disabled, registerSlot, focusSlot]);
}
