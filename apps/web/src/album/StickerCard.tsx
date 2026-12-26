import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Locale } from '@poiana/shared';
import { QUESTS_PATH, type GameMeta } from '@/games/registry';
import type { GamificationData } from '@/platform/gamification';
import { StickerPage, useOwed } from './StickerPage';
import { pageOf } from './stickers';
import { ALBUM_WORDS } from './words';

/** A game's own stickers on its page, those won and those left, and the way to the album. */
export default function StickerCard({ game, data, locale }: { game: GameMeta; data: GamificationData; locale: Locale }): ReactNode {
  useOwed(data);
  const w = ALBUM_WORDS[locale];
  const page = pageOf(game.id);
  return (
    <section aria-labelledby="stickers-title" data-stickers="" className="slab-border grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl bg-card p-4 max-[19rem]:p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="stickers-title" className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">
          {w.inGame} <span className="text-heading tabular-nums">{page.filter((s) => data.stickers.includes(s.id)).length}/{page.length}</span>
        </h2>
        <Link to={`${QUESTS_PATH}#album`} className="inline-flex min-h-11 items-center text-small font-extrabold text-link underline-offset-4 hover:underline">{w.look}</Link>
      </div>
      <StickerPage game={game} data={data} locale={locale} />
    </section>
  );
}
