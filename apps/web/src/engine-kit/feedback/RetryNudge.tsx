import { Icon } from '@/ui/icons/Icon';
import { useAnchorRect } from '../anchors/AnchorRegistry';
import css from './RetryNudge.module.css';

/** „Not yet” without words, without red, without blocking: a bubble at the mascot (doc 12 §C.10). */
export function RetryNudge({ visible }: { visible: boolean }) {
  const r = useAnchorRect(visible ? 'mascot' : null);
  if (!visible) return null;
  const cx = r ? r.x + r.width / 2 : 800;
  const top = r ? r.y - 16 - 120 : 300;
  const x = Math.max(80, Math.min(1520 - 220, cx - 110));
  return (
    <div className={css.bubble} style={{ left: x, top: Math.max(196, top) }} aria-hidden="true" data-testid="retry-nudge">
      <span className={css.disc}><Icon name="restart" size={48} /></span>
    </div>
  );
}
