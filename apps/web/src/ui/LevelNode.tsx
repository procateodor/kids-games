import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { Icon } from './icons/Icon';
import { LockBadge } from './LockBadge';
import { Sticker } from './Sticker';
import pressable from './pressable.module.css';
import css from './LevelNode.module.css';

export type LevelNodeState = 'new' | 'started' | 'completed';

export interface LevelNodeProps {
  levelId: string; order: number; title: string; state: LevelNodeState;
  suggested?: boolean; current?: boolean; locked?: boolean;
  /** The level's sticker id: a completed node shows it in place of the numeral (doc 04 §4.1). */
  sticker?: string;
  size?: number;
  showTitle?: boolean;
  info?: { newConcept: string; difficulty: number };
  onSelect(levelId: string): void;
  /** A tap on a locked level: the node shows its one sentence for 4 s; the caller speaks it (doc 10 §4.1). */
  onLockedSelect?(levelId: string): void;
  onKeyDown?(e: React.KeyboardEvent<HTMLButtonElement>): void;
}

/**
 * One level on the path, in the teacher bar's strip or the report strip (doc 12 §B.7). Never disabled. Its name is
 * visually hidden text inside the button, not an aria-label, and the picture (numeral or sticker, badges) is hidden from
 * assistive tech: an aria-label that did not contain the visible numeral failed label-content-name-mismatch.
 */
export function LevelNode({ levelId, order, title, state, sticker, suggested, current, locked, size = 96, showTitle, info, onSelect, onLockedSelect, onKeyDown }: LevelNodeProps) {
  const { t } = useTranslation('details');
  const key = locked ? 'locked' : suggested ? 'suggested' : state;
  const [plate, setPlate] = useState(0);
  useEffect(() => {
    if (!plate) return;
    const id = setTimeout(() => setPlate(0), 4000);
    return () => clearTimeout(id);
  }, [plate]);
  return (
    <div className={css.wrap} style={{ width: Math.max(size, showTitle ? 120 : 0) }}>
      <button type="button" className={clsx(pressable.pressable, css.node, suggested && css.suggested)} data-state={state} data-testid={`level-node-${levelId}`}
        aria-current={current ? 'true' : undefined}
        style={{ width: size, height: size, fontSize: size * 0.375 }}
        onKeyDown={onKeyDown} onClick={() => { if (locked) { setPlate((n) => n + 1); onLockedSelect?.(levelId); } else onSelect(levelId); }}>
        <span className="visually-hidden">{t(`node.${key}`, { order, title })}</span>
        {state === 'completed' && sticker && !suggested
          ? <span className={css.sticker} aria-hidden="true"><Sticker id={sticker} size="fill" /></span>
          : <span className={css.numeral} aria-hidden="true">{order}</span>}
        {state === 'completed' && <span className={css.badge} aria-hidden="true"><Icon name="check" size={Math.round(size * 0.2)} /></span>}
        {state === 'started' && <span className={css.dot} aria-hidden="true" />}
        {locked && <LockBadge size={Math.round(size * 0.2)} nudge={plate} />}
      </button>
      {locked && plate > 0 && <span className={css.plate} role="status" data-testid="locked-plate">{t('lockedPlate')}</span>}
      {suggested && <span className={css.tag}>{t('next')}</span>}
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
