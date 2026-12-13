import { useLayoutEffect, useRef, type FocusEvent, type ReactNode } from 'react';
import { Draggable } from './Draggable';
import { SLOT_ZONE } from './SlotRow';
import type { SlotPicker } from './useSlotPicker';
import css from './SlotPicker.module.css';

export interface TrayTile {
  /** The tile's id, unique in the scene (what `onPlace` receives). */
  id: string;
  /** Its place in the level's tray: the anchor is `<anchorPrefix>:<index>`, stable while other tiles come and go. */
  index: number;
  /** Top-left in stage units (`rowRects` gives one centred row; keep the tray at y ≥ 380, games plan §2). */
  home: { x: number; y: number };
  /** Accessible name, e.g. „Piatra cu cinci”. */
  label: string;
}

export interface TrayProps {
  picker: SlotPicker;
  /** The tiles still in the tray (placed tiles are drawn by the row). */
  tiles: ReadonlyArray<TrayTile>;
  /** Tile size in stage units: at least 112 (the hit area adds 12 on every side: 136). */
  size: { w: number; h: number };
  /** The tray's accessible name (a `role="group"`). */
  label: string;
  renderTile(tileId: string): ReactNode;
  /** Anchor ids are `<anchorPrefix>:<index>` (default `tile`). */
  anchorPrefix?: string;
  z?: number;
}

/**
 * The tray of tiles (games plan §2): each tile is a button. A tap (or Enter/Space) sends it to the active slot of
 * the `SlotRow` sharing the picker; dragging it onto a slot places it there; anything else springs it home.
 */
export function Tray({ picker, tiles, size, label, renderTile, anchorPrefix = 'tile', z = 30 }: TrayProps) {
  const group = useRef<HTMLDivElement>(null);
  // The tile that had keyboard focus (with its tray place). When it leaves the tray its button unmounts and the browser
  // drops focus to the page; focus moves on instead (games plan §2, keyboard).
  const focused = useRef<{ id: string; index: number } | null>(null);
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const id = (e.target as HTMLElement).dataset.testid?.replace(/^item-/, '');
    const tile = id === undefined ? undefined : tiles.find((t) => t.id === id);
    focused.current = tile ? { id: tile.id, index: tile.index } : null;
  };
  // Focus that moves to another element ends the watch; a blur with no new target (the button unmounting, the window
  // losing focus) keeps it.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => { if (e.relatedTarget && !group.current?.contains(e.relatedTarget as Node)) focused.current = null; };
  useLayoutEffect(() => {
    const f = focused.current;
    if (!f || tiles.some((t) => t.id === f.id)) return;
    focused.current = null;
    const lost = !document.activeElement || document.activeElement === document.body || !document.activeElement.isConnected;
    if (!lost) return;
    const next = nextTile(tiles, f.index);
    const button = next && [...(group.current?.querySelectorAll<HTMLElement>('[data-testid]') ?? [])].find((b) => b.dataset.testid === `item-${next.id}`);
    if (button) button.focus();
    else picker.focusSlot();
  }, [tiles, picker]);
  return (
    // The keys of games plan §2 work while focus is on any tile: they bubble here.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div ref={group} role="group" aria-label={label} className={css.group} style={{ zIndex: z }} onKeyDown={picker.onKeyDown}
      onFocus={onFocus} onBlur={onBlur}>
      {tiles.map((t) => (
        <Draggable key={t.id} id={t.id} home={t.home} width={size.w} height={size.h} label={t.label} anchor={`${anchorPrefix}:${t.index}`}
          disabled={picker.disabled} onTap={() => picker.tapTile(t.id)}
          onDrop={(zone) => !!zone?.startsWith(SLOT_ZONE) && picker.placeAt(t.id, Number(zone.slice(SLOT_ZONE.length)))}>
          {renderTile(t.id)}
        </Draggable>
      ))}
    </div>
  );
}

/** The tile that takes focus after the one at tray place `index` left: the next one along, else the one before. */
export function nextTile<T extends { index: number }>(tiles: ReadonlyArray<T>, index: number): T | undefined {
  const after = tiles.filter((t) => t.index > index).sort((a, b) => a.index - b.index)[0];
  return after ?? tiles.filter((t) => t.index < index).sort((a, b) => b.index - a.index)[0];
}
