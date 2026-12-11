import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { trayRect } from './geometry';
import { BasketArt } from './art';
import css from './Scene.module.css';

/** The wicker basket in the dock: 1,440 units wide on live levels, 1,252 next to „Cântărește” (doc 07 §5.1). */
export function Tray({ onRequest, dim }: { onRequest: boolean; dim: boolean }) {
  const r = trayRect(onRequest);
  const anchor = useAnchor('tray');
  return (
    <div ref={anchor} className={css.tray} data-el="tray" data-running={dim || undefined} style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
      <BasketArt width={r.w} />
    </div>
  );
}

/** Free items' places in the tray: one row in file order, centred, 24-unit gaps; a place never changes (doc 07 §5.4). */
export function trayHomes(ids: string[], sizes: Record<string, { w: number; h: number }>, onRequest: boolean): Record<string, { x: number; y: number }> {
  const r = trayRect(onRequest);
  const width = ids.reduce((a, id) => a + (sizes[id]?.w ?? 112), 0) + 24 * Math.max(0, ids.length - 1);
  let x = r.x + (r.w - width) / 2;
  const bottom = r.y + r.h - 22;
  const out: Record<string, { x: number; y: number }> = {};
  for (const id of ids) {
    const s = sizes[id] ?? { w: 112, h: 112 };
    out[id] = { x, y: bottom - s.h };
    x += s.w + 24;
  }
  return out;
}
