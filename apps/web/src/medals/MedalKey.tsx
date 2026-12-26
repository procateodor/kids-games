import type { Locale } from '@poiana/shared';
import type { GameMeta } from '@/games/registry';
import type { GamificationData } from '@/platform/gamification';
import { MedalArt } from './MedalArt';
import { share } from './steps';
import { useMedals } from './store';
import { useBig } from './useBig';
import { MEDAL_WORDS, askFor } from './words';

/** A game's medal beside its name, a small bar under it for the way to its next step; pressed, it opens large. */
export function MedalKey({ game, data, locale, still }: { game: GameMeta; data: GamificationData; locale: Locale; still: boolean }) {
  const w = MEDAL_WORDS[locale];
  const { all } = useMedals(data);
  const [open, view] = useBig(all, data, locale, still);
  const m = all.find((x) => x.id === game.id)!;
  const title = game.title[locale];
  return (
    <>
      <button type="button" data-medal-place={m.id} data-made={m.made ?? 'none'} onClick={() => open(m.id)} aria-label={m.made ? w.here(title, w.made[m.made]) : w.empty(title, askFor(m, m.next!.made, locale))}
        className="grid shrink-0 cursor-pointer justify-items-center gap-1.5 rounded-2xl transition-[scale] duration-100 active:scale-95">
        <MedalArt id={m.id} made={m.made} size={72} fluid on="var(--background)" className="aspect-square w-16 sm:w-18" />
        {m.next && <span className="h-1.5 w-14 overflow-hidden rounded-full bg-track"><span className="block h-full rounded-full bg-gold-500" style={{ width: `${share(m.next) * 100}%` }} /></span>}
      </button>
      {view}
    </>
  );
}
