import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { games, levelsOf } from '@/platform/catalog/catalog';
import { useProgress } from '@/platform/progress/progressStore';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { useLocale } from '@/platform/i18n/useLocale';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { Page } from '@/ui/page/Page';
import { MascotDisc } from '@/ui/MascotDisc';
import { EmptyState } from '@/ui/EmptyState';
import { Button } from '@/ui/Button';
import { Banner } from '@/ui/Banner';
import { storageStatus } from '@/platform/storage/safeStorage';
import { Band } from './Album/Band';
import { Pin } from './Album/Peg';
import css from './Album.module.css';
import { useProfileProgression } from '@/platform/progression/progressionStore';

/**
 * When the album was last left, in memory only (doc 12 §B.9): stickers completed after it drop in on the next visit.
 * It starts at the app's start, so a reload does not replay old stickers.
 */
let albumSeenAt = new Date(performance.timeOrigin).toISOString();

/**
 * When the album was last opened on this device, kept (`poiana.album.v1`: one timestamp, nothing about the child): a
 * sticker earned after it wears a „nou!” badge on this visit. None stored yet: every earned sticker is new to the album.
 */
export const ALBUM_KEY = 'poiana.album.v1';
function readAlbumSeen(): string {
  try {
    const v = JSON.parse(localStorage.getItem(ALBUM_KEY) ?? 'null') as { seenAt?: unknown } | null;
    return typeof v?.seenAt === 'string' ? v.seenAt : '';
  } catch { return ''; }
}
function writeAlbumSeen(at: string) {
  try { localStorage.setItem(ALBUM_KEY, JSON.stringify({ seenAt: at })); } catch { /* storage full or off: the badges come back next time */ }
}

/** The friend's head at the band's heading: the heading disc (MascotDisc md, as on the report's cards), frosted (the band is a scene). */
const head = (mascot: string) => (
  <MascotDisc who={mascot} size="md" tint="--pill-bg" fallback={<CharacterRenderer character={mascot as CharacterId} size={44} />} />
);

/**
 * The children's sticker album (doc 04 §8.1; D-102): a dusk cap with the friends peeking over the hedge, then one
 * washing line per game across a violet band, one pin per level, each band's heading with its count („6/15”). The
 * waiting places show their level numbers on paper tags; a sticker earned since the album was last opened wears a
 * „nou!” badge. An empty album opens with Țup holding an empty pin and one way to play.
 */
export function Album() {
  const { t } = useTranslation(['album', 'shell']);
  const { p } = useLocale();
  useDocumentTitle(t('shell:seo.album'));
  const navigate = useNavigate();
  const levels = useProgress((s) => s.levels);
  const golden = useProfileProgression(useProgress((s) => s.profile.id)).golden;
  const reduced = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const [open, setOpen] = useState<string | null>(null);
  const [seenAt] = useState(albumSeenAt);
  const [badgeSince] = useState(readAlbumSeen);
  useEffect(() => { writeAlbumSeen(new Date().toISOString()); return () => { albumSeenAt = new Date().toISOString(); }; }, []);

  const pages = useMemo(() => {
    let drop = 0;
    return games.map((game) => ({
      game,
      slots: levelsOf(game.id).map((l) => {
        const lp = levels[l.id];
        const earned = (lp?.completions ?? 0) > 0;
        const isNew = earned && !!lp?.firstCompletedAt && lp.firstCompletedAt > seenAt;
        const fresh = earned && !!lp?.firstCompletedAt && lp.firstCompletedAt > badgeSince;
        return { level: l, earned, fresh, golden: golden.includes(l.id), dropIndex: isNew ? drop++ : null };
      }),
    }));
  }, [levels, seenAt, badgeSince, golden]);
  const none = pages.every((pg) => pg.slots.every((s) => !s.earned));

  return (
    <Page scene="album" overline={t('overline')} title={t('title')} lead={t('lead')}
      decor={(
        <span className={css.peek}>
          <CharacterRenderer character="tup" size={112} gaze={{ x: 2, y: -1 }} />
          <CharacterRenderer character="martinel" size={104} facing="left" />
        </span>
      )}>
      {!storageStatus.available && <Banner>{t('shell:storage.unavailable')}</Banner>}
      {none && (
        <EmptyState text={t('empty')}
          art={<span className={css.holding}><CharacterRenderer character="tup" size={140} /><Pin className={css.heldPin} /></span>}
          action={<Button variant="sun" size="lg" icon="play" onClick={() => navigate('/jocuri/')}>{t('emptyAction')}</Button>} />
      )}
      <div className={css.bands} data-empty={none || undefined}>
        {pages.map(({ game, slots }) => (
          <Band key={game.id} gameId={game.id} title={p(game.title)} head={head(game.mascot)} slots={slots} open={open} reduced={reduced}
            onToggle={setOpen} onPlay={(id) => navigate(`/joaca/${game.id}/${id}`)} />
        ))}
      </div>
    </Page>
  );
}
