import { useContext, useMemo } from 'react';
import clsx from 'clsx';
import { Icon } from '@/ui/icons/Icon';
import glass from '@/ui/scenery/glass.module.css';
import { useAnchorRect } from '../anchors/AnchorRegistry';
import { AnchorLookup } from '../anchors/AnchorLookup';
import { useStage } from '../stage/StageContext';
import { bestSpot, sceneObstacles, type Box } from '../host/placement';
import css from './RetryNudge.module.css';

const W = 108;
const H = 88;

/**
 * „Not yet” without words, without red, without blocking (doc 12 §C.10): a small retry-tinted glass bubble beside the
 * mascot's head, never over it, since the friend's reaction is the feedback (games design P1 #3). Its tail points at
 * the friend.
 */
export function RetryNudge({ visible }: { visible: boolean }) {
  const r = useAnchorRect(visible ? 'mascot' : null);
  const stage = useStage();
  const lookup = useContext(AnchorLookup);
  const key = r ? `${Math.round(r.x / 8)},${Math.round(r.y / 8)},${Math.round(r.width / 8)}` : '';
  const at = useMemo(() => {
    if (!visible) return null;
    if (!r) return { box: { x: 800 - W / 2, y: 300, w: W, h: H }, side: 'none' as const };
    const head = r.y + Math.min(r.height * 0.3, 90);
    const right: Box = { x: r.x + r.width + 20, y: head - H, w: W, h: H };
    const left: Box = { x: r.x - 20 - W, y: head - H, w: W, h: H };
    const box = bestSpot([right, left, { ...right, y: r.y - H - 12 }], sceneObstacles(stage, lookup));
    return { box, side: box.x + W / 2 < r.x + r.width / 2 ? 'left' as const : 'right' as const };
  }, [visible, key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!visible || !at) return null;
  return (
    <div className={clsx(css.bubble, glass.glass)} data-side={at.side} style={{ left: at.box.x, top: at.box.y }} aria-hidden="true" data-testid="retry-nudge">
      <Icon name="restart" size={44} />
    </div>
  );
}
