import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FlipRegistry } from './play';
import { StageContext, STAGE_H, STAGE_W, type StageApi } from './StageContext';
import { AnchorRegistryProvider } from '../anchors/AnchorRegistry';
import { DragProvider } from '../input/DragContext';
import css from './Stage.module.css';

/**
 * The 1600 × 900 logical canvas, scaled to fit its parent (doc 05 §7). No `will-change` on the stage element,
 * so text and SVG are re-rasterised at the final scale and stay sharp.
 */
/**
 * D-124: on a screen driven by a mouse or a trackpad (no touch at all) and outside classroom mode, the stage scales to at
 * most 0.68: the stage-unit sizes of doc 05 §7 are sized for fingers on tablets and whiteboards, and filling a large
 * laptop screen drew them at 110–130 px. The scenes' scenery runs on well past the stage, so the room around it shows
 * more of the meadow. Touch screens and classroom boards keep the stage as large as the screen allows.
 */
export const MOUSE_SCALE_CAP = 0.68;
function scaleCap(): number {
  if (typeof matchMedia !== 'function') return Infinity;
  const mouseOnly = matchMedia('(pointer: fine)').matches && !matchMedia('(any-pointer: coarse)').matches;
  return mouseOnly && document.documentElement.dataset.classroom !== 'true' ? MOUSE_SCALE_CAP : Infinity;
}

export function Stage({ children, label }: { children: ReactNode; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const scaleRef = useRef(1);
  const rect = useRef<DOMRect | null>(null);

  useLayoutEffect(() => {
    const el = host.current!;
    const measure = () => {
      const s = Math.min(el.clientWidth / STAGE_W, el.clientHeight / STAGE_H, scaleCap()) || 1;
      scaleRef.current = s;
      setScale(s);
      rect.current = null;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // classroom mode switched on or off: the cap comes or goes
    const mo = new MutationObserver(measure);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-classroom'] });
    const invalidate = () => { rect.current = null; };
    window.addEventListener('scroll', invalidate, true);
    window.addEventListener('resize', invalidate);
    return () => { ro.disconnect(); mo.disconnect(); window.removeEventListener('scroll', invalidate, true); window.removeEventListener('resize', invalidate); };
  }, []);

  const api = useMemo<StageApi>(() => {
    const r = () => (rect.current ??= stage.current!.getBoundingClientRect());
    return {
      scale,
      toStage: (cx, cy) => { const b = r(); return { x: (cx - b.left) / scaleRef.current, y: (cy - b.top) / scaleRef.current }; },
      toClient: (x, y) => { const b = r(); return { x: b.left + x * scaleRef.current, y: b.top + y * scaleRef.current }; },
      flip: new FlipRegistry(() => scaleRef.current),
      element: () => stage.current,
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const value = useMemo(() => ({ ...api, scale }), [api, scale]);
  // Doc 05 §8.1: no text selection starts on the stage (React has no selectstart prop).
  useEffect(() => {
    const el = stage.current;
    const stop = (e: Event) => e.preventDefault();
    el?.addEventListener('selectstart', stop);
    return () => el?.removeEventListener('selectstart', stop);
  }, []);

  return (
    <div ref={host} className={css.host} data-stage-host="">
      <div ref={stage} className={css.stage} role="application" aria-label={label} data-testid="stage"
        style={{ '--stage-scale': scale } as React.CSSProperties}
        onContextMenu={(e) => e.preventDefault()} onDragStart={(e) => e.preventDefault()}>
        <StageContext.Provider value={value}>
          <AnchorRegistryProvider>
            <DragProvider>{children}</DragProvider>
          </AnchorRegistryProvider>
        </StageContext.Provider>
      </div>
    </div>
  );
}
