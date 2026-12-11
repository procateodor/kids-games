import { useEffect } from 'react';
import { useAnchorRect } from '../anchors/AnchorRegistry';
import type { HintSpec } from '../types';
import css from './HintBubble.module.css';

/** The hint's sentence next to the thing it is about, and a ring on that thing for 4.2 s (doc 12 §C.6). */
export function HintBubble({ hint, text, onDone }: { hint: HintSpec | null; text: string; onDone(): void }) {
  const rect = useAnchorRect(hint?.highlight ?? null);
  useEffect(() => {
    if (!hint) return;
    const id = setTimeout(onDone, 4200);
    return () => clearTimeout(id);
  }, [hint, onDone]);
  if (!hint) return null;
  const ring = rect && { x: rect.x - 12, y: rect.y - 12, w: rect.width + 24, h: rect.height + 24 };
  const plateW = Math.min(560, 56 + text.length * 17);
  let px = ring ? ring.x + ring.w / 2 - plateW / 2 : 800 - plateW / 2;
  px = Math.max(80, Math.min(1520 - plateW, px));
  let py = ring ? (ring.y < 300 ? ring.y + ring.h + 20 : ring.y - 20 - 88) : 300 - 44;
  py = Math.max(196, py);
  return (
    <div className={css.layer} aria-hidden="true" data-testid="hint-bubble" data-anchor={hint.highlight}>
      {ring && <div className={css.ring} style={{ left: ring.x, top: ring.y, width: ring.w, height: ring.h, borderRadius: Math.min(28, Math.min(ring.w, ring.h) / 2) }} />}
      <div className={css.plate} style={{ left: px, top: py, width: plateW }}>{text}</div>
    </div>
  );
}
