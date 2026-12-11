import { useLayoutEffect, useRef } from 'react';
import { useDragContext, type DropZone } from './DragContext';
import css from './DropZones.module.css';

/**
 * Declares where items may be dropped and draws the candidate look (doc 08 §5.3). While an item is selected
 * (tap-to-move), accepting zones are buttons named by their label (WCAG 2.2 SC 2.5.7).
 */
export function DropZones({ zones, z = 1 }: { zones: DropZone[]; z?: number }) {
  const ctx = useDragContext();
  const owner = useRef(Symbol('zones')).current;
  useLayoutEffect(() => { ctx.setZones(owner, zones); });
  useLayoutEffect(() => () => ctx.setZones(owner, []), []); // eslint-disable-line react-hooks/exhaustive-deps
  const sel = ctx.selected;
  return (
    <>
      {zones.map((zone) => {
        const accepting = sel ? zone.accepts(sel.id) : false;
        const style = { left: zone.rect.x, top: zone.rect.y, width: zone.rect.w, height: zone.rect.h, zIndex: z };
        return (
          <div key={zone.id} className={css.zone} data-look={zone.look} style={style} data-testid={`zone-${zone.id}`}
            data-candidate={ctx.candidate === zone.id || undefined} data-selecting={accepting || undefined}>
            {accepting && (
              <button type="button" className={css.target} aria-label={zone.label}
                onClick={(e) => { e.stopPropagation(); sel!.onDrop(zone.id); }} />
            )}
          </div>
        );
      })}
    </>
  );
}
