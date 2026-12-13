import { useId, type CSSProperties } from 'react';
import { Link } from 'react-router';
import clsx from 'clsx';
import { useTranslation } from 'react-i18next';
import type { GameDefinition } from '@/platform/catalog/catalog';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { useLocale } from '@/platform/i18n/useLocale';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { IconButton } from '@/ui/Button';
import { ProgressBar } from '@/ui/Progress';
import { useInView, useTilt } from '@/ui/scenery/motion';
import { GameScene, edgeOf, hasScene } from './gameArt';
import tile from '@/screens/Welcome/GameTile.module.css';
import css from './GameTile.module.css';

export interface GameTileProps {
  game: GameDefinition;
  target: LevelIndexEntry;
  levels: number;
  progress: { completed: number; total: number } | { matching: number };
  index: number;
  /** No level of the game played yet on this device: a small „Nou” ribbon. */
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
 * A game in the library (D-102, app plan §2 Library): the landing's slab tile. The game's board as a diorama on its
 * painted face (live while on screen), a frosted plate under the moving art with the title, the tagline, a meta line
 * and the progress, and a 64 px round sun play button (88 in classroom mode). Two focus stops: the title link,
 * stretched over the tile, opens the details; the play button launches the suggested level at once. A game not yet
 * played on this device wears a small „Nou” ribbon; one with every level solved, a crown by its title.
 */
export function GameTile({ game, target, levels, progress, index, fresh = false, complete = false, onLaunch }: GameTileProps) {
  const { t } = useTranslation(['library', 'common']);
  const { p } = useLocale();
  const tilt = useTilt<HTMLElement>(6);
  const [live, inView] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  const taglineId = useId();
  const title = p(game.title);
  const ages = [...new Set(game.bands.map((b) => b.ageBand))].map((a) => t(`common:age.${a}`));
  const meta = 'matching' in progress
    ? [...ages, t('card.matching', { count: progress.matching })]
    : [...ages, t('common:count.level', { count: levels })];
  const style = { '--_tile': `var(${game.cover.background})`, '--_tile-edge': `var(${edgeOf(game.cover.background)})`, '--_i': index } as CSSProperties;
  return (
    <article ref={tilt} className={clsx(tile.tile, css.tile)} style={style} data-live={inView || undefined} data-testid={`game-card-${game.id}`}>
      <div ref={live} className={tile.stage} aria-hidden="true">
        <span className={tile.pattern} />
        <div className={tile.lift}>
          {hasScene(game.engine) ? <GameScene engine={game.engine} /> : <span className={css.friend}><CharacterRenderer character={game.mascot as CharacterId} size={170} /></span>}
        </div>
      </div>
      {/* a child of the tile, not of the plate: the plate's backdrop-filter makes it the containing block of anything
          absolutely placed inside it, so in light and dark the ribbon sat on the title, in contrast (no filter) on the art */}
      {fresh && <span className={css.ribbon}>{t('card.fresh')}</span>}
      <div className={clsx(tile.plate, css.plate)}>
        <h2 className={clsx(tile.title, css.title)}>
          <Link to={`/jocuri/${game.id}/`} className={tile.link} aria-label={t('card.details', { title })} aria-describedby={taglineId}>{title}</Link>
          {complete && <><Crown /><span className="visually-hidden">{t('card.allDone')}</span></>}
        </h2>
        <p id={taglineId} className={clsx(tile.tagline, css.small)}>{p(game.tagline)}</p>
        <ul className={clsx(tile.chips, css.small)}>{meta.map((m) => <li key={m}>{m}</li>)}</ul>
        {'completed' in progress && (
          <span className={css.progress}>
            <ProgressBar value={progress.completed} max={progress.total} showValue
              label={t('card.progress', { done: progress.completed, total: progress.total })} />
          </span>
        )}
        <IconButton variant="sun" size="xl" icon="play" className={css.go} data-testid={`quick-launch-${game.id}`}
          aria-label={t('card.startLabel', { title, order: target.order })} onClick={() => onLaunch(target.id)} />
      </div>
      <span className={tile.shine} aria-hidden="true" />
    </article>
  );
}
