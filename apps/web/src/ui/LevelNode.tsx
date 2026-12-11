import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { Icon } from './icons/Icon';
import { Sticker } from './Sticker';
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
  onLockedSelect?(levelId: string): void;
  onKeyDown?(e: React.KeyboardEvent<HTMLButtonElement>): void;
}

/** One level on the path, in the teacher bar's strip or the report strip (doc 12 §B.7). Never disabled. */
export function LevelNode({ levelId, order, title, state, sticker, suggested, current, locked, size = 96, showTitle, info, onSelect, onLockedSelect, onKeyDown }: LevelNodeProps) {
  const { t } = useTranslation('details');
  const key = locked ? 'locked' : suggested ? 'suggested' : state;
  return (
    <div className={css.wrap} style={{ width: Math.max(size, showTitle ? 120 : 0) }}>
      <button type="button" className={clsx(css.node, suggested && css.suggested)} data-state={state} data-testid={`level-node-${levelId}`}
        aria-current={current ? 'true' : undefined} aria-label={t(`node.${key}`, { order, title })}
        style={{ width: size, height: size, fontSize: size * 0.375 }}
        onKeyDown={onKeyDown} onClick={() => (locked ? onLockedSelect?.(levelId) : onSelect(levelId))}>
        {state === 'completed' && sticker && !suggested
          ? <span className={css.sticker}><Sticker id={sticker} size="fill" /></span>
          : <span className={css.numeral}>{order}</span>}
        {state === 'completed' && <span className={css.badge}><Icon name="check" size={Math.round(size * 0.2)} /></span>}
        {state === 'started' && <span className={css.dot} />}
        {locked && <span className={css.lock}><Icon name="lock" size={Math.round(size * 0.2)} /></span>}
      </button>
      {suggested && <span className={css.tag}>{t('next')}</span>}
      {showTitle && <span className={css.title}>{title}</span>}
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
