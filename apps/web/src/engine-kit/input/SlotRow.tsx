import { useCallback, type ReactNode } from 'react';
import { useAnchor } from '../anchors/AnchorRegistry';
import { DropZones } from './DropZones';
import { useTap } from './useTap';
import type { SlotPicker } from './useSlotPicker';
import css from './SlotPicker.module.css';

/** Drop-zone ids of the row's slots (`slot:3`); `Tray` tiles dropped on one are placed there. */
export const SLOT_ZONE = 'slot:';
export type SlotMark = 'wrong' | null | undefined;
export interface SlotRect { x: number; y: number; w: number; h: number }

export interface SlotRowProps {
  picker: SlotPicker;
  /** Each slot's box in stage units (`rowRects` gives one centred row). Tiles are at least 112 units (games plan §2). */
  rects: ReadonlyArray<SlotRect>;
  /** The row's accessible name (a `role="group"`). */
  label: string;
  /** Each slot's accessible name, from what it holds (`Piatra 4: gol`, `Stone 4: five`). */
  slotLabel(slot: number, tileId: string | null): string;
  /** The art of the tile in a slot (and of a given slot's fixed tile). */
  renderTile(tileId: string, slot: number): ReactNode;
  /** The art of an empty slot (default: nothing, the active ring shows where it is). */
  renderEmpty?(slot: number): ReactNode;
  /** Marks after a check, e.g. the first wrong slot (games plan §2, „Checking”). Never colour alone: engines add a sign. */
  marks?: ReadonlyArray<SlotMark>;
  /** Anchor ids are `<anchorPrefix>:<slot>` (default `slot`; the number path uses `stone`). */
  anchorPrefix?: string;
  z?: number;
}

/**
 * A row of slots (games plan §2): each slot is a button. Tapping a full slot sends its tile back; tapping an empty
 * one makes it active; the active slot pulses. Tiles can also be dragged onto a slot (`DropZones`, look `slot`).
 */
export function SlotRow({ picker, rects, label, slotLabel, renderTile, renderEmpty, marks, anchorPrefix = 'slot', z = 20 }: SlotRowProps) {
  const zones = rects.flatMap((r, i) => (picker.editable?.[i] === false ? [] : [{
    id: `${SLOT_ZONE}${i}`, rect: r, magnet: 24, accepts: () => !picker.disabled, look: 'slot' as const, label: slotLabel(i, picker.filled[i] ?? null),
  }]));
  return (
    <>
      <DropZones zones={zones} z={z - 1} />
      {/* The keys of games plan §2 work while focus is on any slot: they bubble here. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div role="group" aria-label={label} className={css.group} style={{ zIndex: z }} onKeyDown={picker.onKeyDown}>
        {rects.map((r, i) => (
          <Slot key={i} index={i} rect={r} picker={picker} anchor={`${anchorPrefix}:${i}`} mark={marks?.[i]}
            label={slotLabel(i, picker.filled[i] ?? null)}>
            {picker.filled[i] != null ? renderTile(picker.filled[i]!, i) : renderEmpty?.(i)}
          </Slot>
        ))}
      </div>
    </>
  );
}

function Slot({ index, rect, picker, anchor, mark, label, children }: {
  index: number; rect: SlotRect; picker: SlotPicker; anchor: string; mark: SlotMark; label: string; children: ReactNode;
}) {
  const given = picker.editable?.[index] === false;
  const tap = useTap(() => picker.tapSlot(index), { disabled: given || picker.disabled });
  const anchorRef = useAnchor(anchor);
  const { registerSlot } = picker;
  const ref = useCallback((el: HTMLButtonElement | null) => { anchorRef(el); registerSlot(index, el); }, [anchorRef, registerSlot, index]);
  const active = picker.active === index;
  return (
    <button type="button" ref={ref} className={css.slot} {...tap} aria-label={label} aria-disabled={given || picker.disabled || undefined}
      aria-current={active ? 'step' : undefined} data-testid={`slot-${index}`} data-state={given ? 'given' : picker.filled[index] != null ? 'filled' : 'empty'}
      data-active={active || undefined} data-mark={mark ?? undefined}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
      <span className={css.art}>{children}</span>
    </button>
  );
}
