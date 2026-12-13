import { useId, type CSSProperties } from 'react';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { GameDefinition } from '@/platform/catalog/catalog';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { useLocale } from '@/platform/i18n/useLocale';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { ProgressBar } from '@/ui/Progress';
import { GameScene, edgeOf, fillOf, hasScene } from './gameArt';
import { SlabTile, slabCover } from '@/ui/SlabTile';
import { Tag, TagList } from '@/ui/Tag';
import { ButtonLink } from '@/ui/Button';
import tile from '@/ui/SlabTile.module.css';
import css from './GameTile.module.css';

export interface GameTileProps {
  game: GameDefinition;
  target: LevelIndexEntry;
  levels: number;
  progress: { completed: number; total: number } | { matching: number };
  index: number;
  /** No level of the game played yet on this device: a small „Nou” label above the title. */
  fresh?: boolean;
  /** Every level solved: a crown by the title. */
  complete?: boolean;
  onLaunch(levelId: string): void;
}

/** The crown on a game whose every level is solved (palette colours inline; 28 × 20 box). */
function Crown() {
  return (
    <svg className={css.crown} viewBox="0 0 28 20" aria-hidden="true" focusable="false">
      <path d="M2 6 L8 11 L14 2 L20 11 L26 6 L24 18 H4 Z" fill="var(--sun-400)" stroke="var(--carrot-700)" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="14" cy="13" r="2" fill="var(--apple-500)" />
    </svg>
  );
}

/**
 * A game in the library (D-102, app plan §2 Library): the landing's tile (SlabTile), the same picture, colours, edge,
 * glass plate, round play disc and tilt. The whole tile launches the suggested level at once (a child's one tap, R5:
 * product owner); under the title row the plate adds a row of facts and the progress. Two focus stops: the tile's play action, and „Detalii”
 * for the grown-ups (the game's page), a separate glass chip on the picture's top right, above the tile's action, not
 * inside it. A game not yet played on this device has a small „Nou” label above its title (D-109); one with every level solved, a crown by
 * its title.
 */
export function GameTile({ game, target, levels, progress, index, fresh = false, complete = false, onLaunch }: GameTileProps) {
  const { t } = useTranslation(['library', 'common']);
  const { p } = useLocale();
  const taglineId = useId();
  const title = p(game.title);
  const ages = [...new Set(game.bands.map((b) => b.ageBand))].map((a) => t(`common:age.${a}`));
  const meta = 'matching' in progress
    ? [...ages, t('card.matching', { count: progress.matching })]
    : [...ages, t('common:count.level', { count: levels })];
  return (
    <SlabTile face={game.cover.background} edge={edgeOf(game.cover.background)} index={index} tilt={6} className={css.tile} plateClassName={css.plate}
      testId={`game-card-${game.id}`}
      scene={hasScene(game.engine) ? <GameScene engine={game.engine} /> : <span className={css.friend}><CharacterRenderer character={game.mascot as CharacterId} size={170} /></span>}
      action={<button type="button" className={slabCover} data-testid={`quick-launch-${game.id}`} aria-label={t('card.startLabel', { title, order: target.order })}
        aria-describedby={taglineId} onClick={() => onLaunch(target.id)} />}
      flag={fresh ? <Tag tone="new" variant="solid" size="sm" className={css.fresh}>{t('card.fresh')}</Tag> : undefined}
      extras={<>
        <ButtonLink to={`/jocuri/${game.id}/`} variant="glass" size="sm" className={css.details} aria-label={t('card.details', { title })}>{t('card.detailsShort')}</ButtonLink>
      </>}
      rows={<>
        <TagList variant="plain" items={meta} className={css.small} />
        {'completed' in progress && (
          <span className={css.progress} style={{ '--_fill': `var(${fillOf(game.cover.background)})` } as CSSProperties}>
            <ProgressBar value={progress.completed} max={progress.total} showValue
              label={t('card.progress', { done: progress.completed, total: progress.total })} />
          </span>
        )}
      </>}>
      <h2 className={clsx(tile.title, css.title)}>
        {title}
        {complete && <><Crown /><span className="visually-hidden">{t('card.allDone')}</span></>}
      </h2>
      <p id={taglineId} className={clsx(tile.tagline, css.small)}>{p(game.tagline)}</p>
    </SlabTile>
  );
}
