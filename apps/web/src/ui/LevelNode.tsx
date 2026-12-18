import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { Icon } from './icons/Icon';
import { LockBadge } from './LockBadge';
import { Sticker } from './Sticker';
import { Callout } from './Callout';
import { ChildHand } from './scenery/ChildHand';
import pressable from './pressable.module.css';
import css from './LevelNode.module.css';

export type LevelNodeState = 'new' | 'started' | 'completed';
/** `sm` 56 px (the report's strip), `md` 72 px (the game's trail), `lg` 96 px; classroom mode adds 16 px to each. */
export type LevelNodeSize = 'sm' | 'md' | 'lg';

export interface LevelNodeProps {
  levelId: string; order: number; title: string; state: LevelNodeState;
  suggested?: boolean; current?: boolean; locked?: boolean;
  /** Not reached yet (D-124): an area further along the adventure map; disabled, a tap only says why. */
  closed?: boolean;
  /** The level's sticker id: a completed node shows it in place of the numeral (doc 04 §4.1). */
  sticker?: string;
  /** The scale (`sm`, `md`, `lg`, grown together by classroom mode), or a diameter in px for a caller that sizes its
   *  own strip (the teacher bar follows its chrome size). Default `lg`. */
  size?: LevelNodeSize | number;
  /**
   * `slab` (default): a stone a child presses to play, with its edge. `paper`: flat, a hairline and no edge, for a node
   * that only points at something on the same page (the report's strip, which scrolls to the level's row). `glass`: the
   * same flat node in frost, over scenery (the teacher bar's level strip, navigation over the stage).
   */
  material?: 'slab' | 'paper' | 'glass';
  /** How the suggested node says „this one”: a pulsing ring and the „Următorul” tag (default), or a child's hand
   *  tapping it (the game's trail; the hand moves only inside a `[data-live]` ancestor, i.e. while on screen). */
  cue?: 'ring' | 'hand';
  showTitle?: boolean;
  info?: { newConcept: string; difficulty: number };
  onSelect(levelId: string): void;
  /** A tap on a locked level: the node shows its one sentence for 4 s; the caller speaks it (doc 10 §4.1). */
  onLockedSelect?(levelId: string): void;
  onKeyDown?(e: KeyboardEvent<HTMLButtonElement>): void;
}

/**
 * One level: a stone on the game's trail, in the teacher bar's strip or in the report's strip (doc 12 §B.7, D-102). Disabled
 * only when `closed` (an area of the adventure map not reached yet, D-124). Its name is visually hidden text inside the button, not an aria-label, and the picture (numeral or
 * sticker, badges) is hidden from assistive tech: an aria-label that did not contain the visible numeral failed
 * label-content-name-mismatch. A solved node shows its sticker and a check; a started one a small dot; a locked one the
 * garden gate (LockBadge), and a tap on it shows its one sentence (a Callout) for 4 s.
 */
export function LevelNode({ levelId, order, title, state, sticker, suggested, current, locked, closed = false, size = 'lg', material = 'slab', cue = 'ring', showTitle, info,
  onSelect, onLockedSelect, onKeyDown }: LevelNodeProps) {
  const { t } = useTranslation('details');
  const key = locked ? 'locked' : closed ? 'closed' : suggested ? 'suggested' : state;
  const [plate, setPlate] = useState(0);
  useEffect(() => {
    if (!plate) return;
    const id = setTimeout(() => setPlate(0), 4000);
    return () => clearTimeout(id);
  }, [plate]);
  const scale = typeof size === 'number' ? undefined : size;
  const style = typeof size === 'number' ? ({ '--_node': `${size}px` } as CSSProperties) : undefined;
  const slab = material === 'slab';
  const hand = suggested && !locked && !closed && cue === 'hand';
  return (
    <div className={clsx(css.wrap, scale && css[scale], showTitle && css.titled)} style={style}>
      <button type="button" className={clsx(pressable.pressable, slab ? css.slab : material === 'glass' ? [pressable.glassFace, css.glass] : [pressable.neutral, css.paper], css.node, suggested && !locked && cue === 'ring' && css.ring)}
        data-state={locked ? 'locked' : suggested ? 'suggested' : state} data-testid={`level-node-${levelId}`}
        aria-current={current ? 'true' : undefined} aria-disabled={closed || undefined}
        onKeyDown={onKeyDown} onClick={() => { if (closed) setPlate((n) => n + 1); else if (locked) { setPlate((n) => n + 1); onLockedSelect?.(levelId); } else onSelect(levelId); }}>
        <span className="visually-hidden">{t(`node.${key}`, { order, title })}</span>
        {state === 'completed' && sticker && !suggested
          ? <span className={css.sticker} aria-hidden="true"><Sticker id={sticker} size="fill" /></span>
          : <span className={css.numeral} aria-hidden="true">{order}</span>}
        {state === 'completed' && <span className={css.badge} aria-hidden="true"><Icon name="check" /></span>}
        {state === 'started' && !locked && <span className={css.dot} aria-hidden="true" />}
        {locked && <LockBadge nudge={plate} />}
      </button>
      {hand && (
        <span className={css.hand} aria-hidden="true">
          <svg viewBox="-24 -6 60 60" focusable="false"><ChildHand /></svg>
        </span>
      )}
      {locked && plate > 0 && <Callout as="span" className={css.plate} data-testid="locked-plate">{t('lockedPlate')}</Callout>}
      {closed && !locked && plate > 0 && <Callout as="span" className={css.plate} data-testid="closed-plate">{t('closedPlate')}</Callout>}
      {suggested && !locked && cue === 'ring' && <span className={css.tag}>{t('next')}</span>}
      {showTitle && <span className={css.title} data-truncate="">{title}</span>}
      {info && (
        <span className={css.info} role="tooltip">
          <strong>{title}</strong><span>{info.newConcept}</span>
          <span aria-label={t('node.difficulty', { n: info.difficulty })} className={css.diff}>
            {'●'.repeat(info.difficulty)}<span className={css.diffRest}>{'●'.repeat(5 - info.difficulty)}</span>
          </span>
        </span>
      )}
    </div>
  );
}
