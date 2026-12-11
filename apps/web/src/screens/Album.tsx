import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { games, levelsOf } from '@/platform/catalog/catalog';
import { useProgress } from '@/platform/progress/progressStore';
import { useLocale } from '@/platform/i18n/useLocale';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { StickerSlot } from '@/ui/StickerSlot';
import { EmptyState } from '@/ui/EmptyState';
import { Button } from '@/ui/Button';
import { Banner } from '@/ui/Banner';
import { storageStatus } from '@/platform/storage/safeStorage';
import css from './Album.module.css';

/**
 * When the album was last left, in memory only (doc 12 §B.9): stickers completed after it drop in on the next visit.
 * It starts at the app's start, so a reload does not replay old stickers.
 */
let albumSeenAt = new Date(performance.timeOrigin).toISOString();

/** The children's sticker album (doc 04 §8.1): one page per game, one slot per level, no counters. */
export function Album() {
  const { t } = useTranslation(['album', 'shell']);
  const { p } = useLocale();
  const navigate = useNavigate();
  const levels = useProgress((s) => s.levels);
  const reduced = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const [open, setOpen] = useState<string | null>(null);
  const [seenAt] = useState(albumSeenAt);
  useEffect(() => () => { albumSeenAt = new Date().toISOString(); }, []);

  const pages = useMemo(() => {
    let drop = 0;
    return games.map((game) => ({
      game,
      slots: levelsOf(game.id).map((l) => {
        const lp = levels[l.id];
        const earned = (lp?.completions ?? 0) > 0;
        const isNew = earned && !!lp?.firstCompletedAt && lp.firstCompletedAt > seenAt;
        return { level: l, earned, dropIndex: isNew ? drop++ : null };
      }),
    }));
  }, [levels, seenAt]);
  const none = pages.every((pg) => pg.slots.every((s) => !s.earned));

  return (
    <div className={css.page}>
      <h1 className={css.title}>{t('title')}</h1>
      {!storageStatus.available && <div className={css.banner}><Banner>{t('shell:storage.unavailable')}</Banner></div>}
      {none && (
        <div className={css.emptyStrip}>
          <EmptyState art={<CharacterRenderer character="tup" size={140} />} text={t('empty')}
            action={<Button size="md" onClick={() => navigate('/jocuri')}>{t('emptyAction')}</Button>} />
        </div>
      )}
      {pages.map(({ game, slots }) => (
        <section key={game.id} className={css.album} aria-labelledby={`album-${game.id}`} data-testid={`album-${game.id}`}>
          <h2 id={`album-${game.id}`} className={css.heading}>
            <span className={css.mascot} aria-hidden="true"><CharacterRenderer character={game.mascot as CharacterId} size={64} /></span>
            {p(game.title)}
          </h2>
          <ol className={css.grid}>
            {slots.map(({ level: l, earned, dropIndex }) => (
              <li key={l.id}>
                <StickerSlot levelId={l.id} order={l.order} title={p(l.title)} sticker={l.sticker} earned={earned} dropIndex={dropIndex}
                  open={open === l.id} reduced={reduced} onToggle={(id) => setOpen((o) => (o === id ? null : id))}
                  onPlay={(id) => navigate(`/joaca/${game.id}/${id}`)} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
