import { useContext, useEffect, useMemo } from 'react';
import clsx from 'clsx';
import { ChildHand } from '@/ui/scenery/ChildHand';
import glass from '@/ui/scenery/glass.module.css';
import { useAnchorRect } from '../anchors/AnchorRegistry';
import { AnchorLookup } from '../anchors/AnchorLookup';
import { useStage } from '../stage/StageContext';
import { bestSpot, sceneObstacles, type Box } from '../host/placement';
import type { HintSpec } from '../types';
import css from './HintBubble.module.css';

const GAP = 28;
type Side = 'top' | 'bottom' | 'left' | 'right';
/** The tail: a little triangle on the plate's side that faces the target, `at` units along that side. */
const TAIL: Record<Side, (at: number) => React.CSSProperties> = {
  bottom: (at) => ({ top: '100%', left: at - 18, width: 36, height: 22, clipPath: 'polygon(0 0, 100% 0, 50% 100%)' }),
  top: (at) => ({ bottom: '100%', left: at - 18, width: 36, height: 22, clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' }),
  left: (at) => ({ right: '100%', top: at - 18, width: 22, height: 36, clipPath: 'polygon(0 50%, 100% 0, 100% 100%)' }),
  right: (at) => ({ left: '100%', top: at - 18, width: 22, height: 36, clipPath: 'polygon(0 0, 100% 50%, 0 100%)' }),
};
/** The hand, in stage units: the fingertip at (0, 0), drawn 2.4× ChildHand's 30 × 46. */
const HAND = { w: 76, h: 112 };
/** The stage's height: a hand that would hang past it (a check control at the bottom) comes from above instead. */
const BOTTOM = 900 - 8;

/**
 * The hint's sentence in a speech bubble next to the thing it is about, a warm ring on that thing and the landing's
 * child hand tapping it, for 4.2 s (doc 12 §C.6, D-102), or until the child touches anything. The bubble goes above or
 * below the target, never beside it in the same row (that row is where the child acts), clamped to the scene, where it
 * covers neither the mascot, the controls nor the target (games design P1 #4); its tail points at the target. The layer
 * is drawn over every stage control. The hand taps from below; near the bottom of the stage (a check control there) it
 * comes from above, pointing down, so the finger and the hand stay in sight.
 */
export function HintBubble({ hint, text, onDone }: { hint: HintSpec | null; text: string; onDone(): void }) {
  const rect = useAnchorRect(hint?.highlight ?? null);
  const stage = useStage();
  const lookup = useContext(AnchorLookup);
  useEffect(() => {
    if (!hint) return;
    const id = setTimeout(onDone, 4200);
    window.addEventListener('pointerdown', onDone, { capture: true });
    return () => { clearTimeout(id); window.removeEventListener('pointerdown', onDone, { capture: true }); };
  }, [hint, onDone]);
  const ring = rect && { x: rect.x - 12, y: rect.y - 12, w: rect.width + 24, h: rect.height + 24 };
  const ringKey = ring ? `${Math.round(ring.x / 8)},${Math.round(ring.y / 8)},${Math.round(ring.w / 8)},${Math.round(ring.h / 8)}` : '';
  const w = Math.min(560, 72 + text.length * 17);
  const h = text.length * 17 + 72 > 560 ? 132 : 92;
  const layout = useMemo(() => {
    if (!hint) return null;
    if (!ring) return { plate: { x: 800 - w / 2, y: 300 - h / 2, w, h }, hand: null, down: false, tail: null };
    const cx = ring.x + ring.w / 2;
    const cy = ring.y + ring.h / 2;
    // the fingertip rests on the target's lower right, so the target stays readable; from above, on its upper left
    const below0 = { x: cx + Math.min(ring.w * 0.22, 40), y: cy + Math.min(ring.h * 0.18, 28) };
    const down = below0.y + HAND.h > BOTTOM;
    const tip = down ? { x: cx - Math.min(ring.w * 0.22, 40), y: cy - Math.min(ring.h * 0.18, 28) } : below0;
    const hand: Box = down ? { x: tip.x - HAND.w + 18, y: tip.y - HAND.h, w: HAND.w, h: HAND.h } : { x: tip.x - 18, y: tip.y, w: HAND.w, h: HAND.h };
    // above, then below (past the hand), then higher up in the sky over the scene; each centred, then to either side
    const xs = [cx - w / 2, ring.x + ring.w - w, ring.x];
    const cands: Box[] = [ring.y - GAP - h, ring.y + ring.h + GAP + 72, ring.y - GAP - h - 140, 216]
      .flatMap((y) => xs.map((x) => ({ x, y, w, h })));
    // the target's row, edge to edge: the other things the child acts on are there
    const row: Box = { x: 0, y: ring.y, w: 1600, h: ring.h };
    // the target itself weighs most: the plate never sits on what it is about while any other place is left
    const obstacles = [...sceneObstacles(stage, lookup), { box: ring, weight: 40 }, { box: hand, weight: 6 }, { box: row, weight: 1 }];
    const plate = bestSpot(cands, obstacles);
    // the tail: on the plate's side that faces the target, aimed at it along that side
    const below = plate.y >= ring.y + ring.h - 4;
    const above = plate.y + plate.h <= ring.y + 4;
    const side: Side = above ? 'bottom' : below ? 'top' : plate.x > cx ? 'left' : 'right';
    const along = side === 'top' || side === 'bottom'
      ? Math.max(40, Math.min(plate.w - 40, cx - plate.x)) : Math.max(28, Math.min(plate.h - 28, cy - plate.y));
    return { plate, hand: tip, down, tail: { side, along } };
  }, [hint, ringKey, w, h]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!hint || !layout) return null;
  const { plate, hand, down, tail } = layout;
  return (
    <div className={css.layer} aria-hidden="true" data-testid="hint-bubble" data-anchor={hint.highlight}>
      {ring && <div className={css.ring} style={{ left: ring.x, top: ring.y, width: ring.w, height: ring.h, borderRadius: Math.min(32, Math.min(ring.w, ring.h) / 2) }} />}
      {hand && (
        <svg className={css.hand} viewBox="-12 -4 34 50" width={HAND.w} height={HAND.h} data-down={down || undefined} data-testid="hint-hand"
          style={{ left: hand.x - 12 * 2.4 + 2, top: hand.y - 4 * 2.4 }}>
          {/* turned about the fingertip (0, 0): the hand above the target, the finger pointing down */}
          <g transform={down ? 'rotate(180)' : undefined}><ChildHand /></g>
        </svg>
      )}
      <div className={clsx(css.plate, glass.glass, glass.plate)} data-tail={tail?.side} style={{ left: plate.x, top: plate.y, width: plate.w, minHeight: plate.h }}>
        {text}
        {tail && <span className={css.tail} style={TAIL[tail.side](tail.along)} />}
      </div>
    </div>
  );
}
