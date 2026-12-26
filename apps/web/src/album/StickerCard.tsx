import type { ReactNode } from 'react';
import type { Locale } from '@poiana/shared';
import { QUESTS_PATH, type GameMeta } from '@/games/registry';
import { SeeLink } from '@/screens/Games/Side';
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
        <h2 id="stickers-title" className="text-h3 font-black text-heading">
          {w.inGame} <span className="text-small font-extrabold text-muted-foreground tabular-nums">{page.filter((s) => data.stickers.includes(s.id)).length}/{page.length}</span>
        </h2>
        <SeeLink to={`${QUESTS_PATH}#album`}>{w.look}</SeeLink>
      </div>
      <StickerPage game={game} data={data} locale={locale} />
    </section>
  );
}
