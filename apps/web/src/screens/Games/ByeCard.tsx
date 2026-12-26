import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { Locale } from '@poiana/shared';
import type { CharacterId } from '@poiana/ui';
import { dayKey, type GamificationData } from '@/platform/gamification';
import { AWAY_MS } from '@/platform/storage/turn';
import { DayMedals } from '@/medals/News';
import { Buddy } from './Buddy';
import { Scene } from './Scene';
import { growthOf, skyAt } from './growth';
import { allStars } from './MyMeadow';
import { GAMES_STRINGS } from './strings';

/**
 * Whether to say goodbye: the page was opened by „Gata pe azi” (its mark comes with the way here, Play.tsx). Said once: the
 * mark is taken off the history at once, so neither a reload, the way back from another page nor another child's turn meets
 * it again. It ends when „Jocuri” is pressed, and by itself after a while: a tablet put to sleep on it wakes to a new day.
 */
export function useBye(now: number): boolean {
  const { state, key, pathname, search } = useLocation() as { state: { bye?: string } | null; key: string; pathname: string; search: string };
  const navigate = useNavigate();
  const [since, setSince] = useState(() => (state?.bye === dayKey(now) ? now : null));
  const at = useRef<{ key: string; search: string } | null>(null);
  useEffect(() => {
    if (state?.bye) { void navigate({ pathname, search }, { replace: true, state: null }); return; }
    // (the same page asked for once more; the filters write themselves into its address, and that is not it)
    if (at.current && at.current.key !== key && at.current.search === search) setSince(null);
    at.current = { key, search };
  }, [state, key, pathname, search, navigate]);
  return since !== null && now - since < AWAY_MS;
}

/**
 * The first card of the games after „Gata pe azi” (Play/DayDone.tsx): the child's meadow, a friend who waves and a
 * goodbye, with no key in it. A child who had just said they were done was met by the day's big green key, or on the first
 * day of a week by the picture of the last one; that picture waits for the next visit.
 */
export function ByeCard({ data, who, now, locale, still }: { data: GamificationData; who: CharacterId; now: number; locale: Locale; still: boolean }) {
  const s = GAMES_STRINGS[locale].bye;
  return (
    <section aria-labelledby="bye-title" data-bye="" className="slab-border rounded-2xl bg-success-soft">
      <Scene sky={skyAt(now)} growth={growthOf(allStars(data))} ghost={false} still={still} className="h-[clamp(6rem,34dvh-6rem,13rem)] rounded-t-[calc(1rem-2px)]">
        <div className="absolute inset-x-0 bottom-0 flex justify-center"><Buddy who={who} pose="wave" size={104} still={still} className="[@media(max-height:700px)]:size-20" /></div>
      </Scene>
      <div className="grid gap-1 p-4 text-center sm:px-5">
        <h2 id="bye-title" className="text-h2 leading-tight font-black text-balance text-heading">{s.title}</h2>
        <DayMedals data={data} locale={locale} className="py-1" />
        <p className="text-body font-bold text-foreground">{s.lead}</p>
      </div>
    </section>
  );
}
