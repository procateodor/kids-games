import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import type { GameDefinition } from '@/platform/catalog/catalog';
import { useLocale } from '@/platform/i18n/useLocale';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import type { LevelIndexEntry } from '@/platform/catalog/types';
import { useSettings } from '@/platform/settings/settingsStore';
import { Button } from './Button';
import { Chip } from './Chip';
import { ProgressBar } from './Progress';
import css from './GameCard.module.css';

export interface GameCardProps {
  game: GameDefinition;
  target: LevelIndexEntry;
  progress: { completed: number; total: number } | { matching: number };
  onLaunch(levelId: string): void;
}

/** Show a game and launch it with one tap (doc 12 §B.4). Two focus stops: the title link and the button. */
export function GameCard({ game, target, progress, onLaunch }: GameCardProps) {
  const { t } = useTranslation(['library', 'common']);
  const { p } = useLocale();
  const classroom = useSettings((s) => s.classroomMode);
  const title = p(game.title);
  return (
    <article className={css.card} data-testid={`game-card-${game.id}`}>
      <div className={css.cover} style={{ background: `var(${game.cover.background})` }} aria-hidden="true">
        <CharacterRenderer character={game.mascot as CharacterId} size={150} />
      </div>
      <div className={css.body}>
        <h2 className={css.title}>
          <Link to={`/jocuri/${game.id}`} className={css.link} aria-label={t('card.details', { title })}>{title}</Link>
        </h2>
        <p className={css.tagline}>{p(game.tagline)}</p>
        <div className={css.chips}>
          {[...new Set(game.bands.map((b) => b.ageBand))].map((a) => <Chip key={a}>{t(`common:age.${a}`)}</Chip>)}
          {game.subjects.map((s) => <Chip key={s} tone="brand">{t(`common:subject.${s}`)}</Chip>)}
        </div>
        {'matching' in progress ? (
          <p className={css.meta}>{t('card.matching', { count: progress.matching })}</p>
        ) : (
          <div className={css.meta}>
            <span>{t('card.progress', { done: progress.completed, total: progress.total })}</span>
            <ProgressBar value={progress.completed} max={progress.total} label={t('card.progress', { done: progress.completed, total: progress.total })} />
          </div>
        )}
        <Button size={classroom ? 'lg' : 'md'} icon="play" fullWidth className={css.start}
          aria-label={t('card.startLabel', { title, order: target.order })} data-testid={`quick-launch-${game.id}`}
          onClick={() => onLaunch(target.id)}>
          {t('card.start')}
        </Button>
        <p className={css.target}>{t('common:level.named', { order: target.order, title: p(target.title) })}</p>
      </div>
    </article>
  );
}

export function ContinueCard({ game, target, onLaunch }: { game: GameDefinition; target: LevelIndexEntry; onLaunch(levelId: string): void }) {
  const { t } = useTranslation(['library', 'common']);
  const { p } = useLocale();
  return (
    <section className={css.continue} data-testid="continue-card">
      <CharacterRenderer character={game.mascot as CharacterId} size={88} />
      <div className={css.continueText}>
        <p className={css.eyebrow}>{t('continue.eyebrow')}</p>
        <p className={css.continueTitle}>{p(game.title)} · {t('common:level.named', { order: target.order, title: p(target.title) })}</p>
      </div>
      <Button icon="play" onClick={() => onLaunch(target.id)}>{t('continue.button')}</Button>
    </section>
  );
}
