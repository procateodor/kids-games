import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { trayRect } from './geometry';
import { BasketArt } from './art';
import css from './Scene.module.css';

type Rect = { x: number; y: number; w: number; h: number };

/** The wicker basket in the dock: 1,440 units wide on live levels, 1,252 next to „Cântărește” (doc 07 §5.1). */
export function Tray({ onRequest, dim, wells }: { onRequest: boolean; dim: boolean; wells?: Rect[] }) {
  const r = trayRect(onRequest);
  const anchor = useAnchor('tray');
  return (
    <div ref={anchor} className={css.tray} data-el="tray" data-running={dim || undefined} data-frame={wells ? 'ten' : undefined}
      style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
      <BasketArt width={r.w} wells={wells?.map((w) => ({ ...w, x: w.x - r.x, y: w.y - r.y }))} />
    </div>
  );
}

/** The ten-frame's two fives: 112-unit apples with 24-unit gaps; a 24-unit margin each side and at least that between. */
const FIVE = 5 * 112 + 4 * 24;
const frameFits = (onRequest: boolean) => trayRect(onRequest).w - 2 * FIVE - 2 * 24 >= 24;

/**
 * Ten free apples and nothing else: the basket is a ten-frame (bal-07, games design „Onboarding, progression”). Only
 * in the wide basket of a live level: next to „Cântărește” (1,252 units) the two fives do not fit, so the apples keep
 * the plain row.
 */
export const isTenFrame = (free: Array<{ kind: string }>, onRequest = false) =>
  free.length === 10 && free.every((i) => i.kind === 'unit') && frameFits(onRequest);

/**
 * Free items' places in the tray: one row in file order, centred, 24-unit gaps; a place never changes (doc 07 §5.4).
 * As a ten-frame (`frame`), the ten apples stand in two frames of five with a wider gap between the fives: the row
 * keeps the 112-unit apples and the 24-unit gaps of a primary control (doc 05 §7), which two rows could not fit under
 * the swinging pans, and the fives read at a glance.
 */
export function trayHomes(ids: string[], sizes: Record<string, { w: number; h: number }>, onRequest: boolean, frame = false): Record<string, { x: number; y: number }> {
  const r = trayRect(onRequest);
  const out: Record<string, { x: number; y: number }> = {};
  const bottom = r.y + r.h - 22;
  if (frame && ids.length === 10 && frameFits(onRequest)) {
    const five = FIVE;
    const margin = 24;
    const between = r.w - 2 * five - 2 * margin;
    ids.forEach((id, i) => {
      const x = r.x + margin + (i < 5 ? i * 136 : five + between + (i - 5) * 136);
      out[id] = { x, y: bottom - 112 - 6 };
    });
    return out;
  }
  const width = ids.reduce((a, id) => a + (sizes[id]?.w ?? 112), 0) + 24 * Math.max(0, ids.length - 1);
  let x = r.x + (r.w - width) / 2;
  for (const id of ids) {
    const s = sizes[id] ?? { w: 112, h: 112 };
    out[id] = { x, y: bottom - s.h };
    x += s.w + 24;
  }
  return out;
}

/** The ten-frame's places (one well per apple), around the apples' homes. */
export const tenFrameWells = (homes: Record<string, { x: number; y: number }>, ids: string[]): Rect[] =>
  ids.map((id) => ({ x: homes[id]!.x - 4, y: homes[id]!.y - 4, w: 120, h: 120 }));
