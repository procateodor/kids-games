import type { Locale } from '@poiana/shared';
import { GoalBar } from '@poiana/ui';
import { GAMES } from '@/games/registry';
import type { GamificationData } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { Buddy } from './Buddy';
import { Scene, Thing } from './Scene';
import { growthOf, skyAt } from './growth';
import { hubProgress } from './progress';
import { GAMES_STRINGS } from './strings';

/** The stars of all the games: what the meadow grows from. */
export const allStars = (data: GamificationData): number => GAMES.reduce((n, g) => n + hubProgress(data, g).stars, 0);

/** The friends of the games played last, the latest first, each once. */
export function useCompany(most: number) {
  const played = useHub((h) => h.played);
  const who = GAMES.filter((g) => played[g.id]).sort((a, b) => played[b.id]! - played[a.id]!).map((g) => g.landing.host.who);
  return [...new Set(who)].slice(0, most);
}

/**
 * The meadow large, on the quests' page over the child's collection: with everyone they have played with, all that has
 * come to it so far, one by one, and how near the next thing is.
 */
export function MyMeadow({ data, now, locale, still }: { data: GamificationData; now: number; locale: Locale; still: boolean }) {
  const s = GAMES_STRINGS[locale].meadow;
  const stars = allStars(data);
  const growth = growthOf(stars);
  const company = useCompany(3);
  const { next } = growth;
  const line = next ? s.next(next.left, next.thing.name[locale]) : s.full;
  return (
    <section id="poiana" aria-labelledby="meadow-title" data-my-meadow="" className="grid scroll-mt-4 grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="meadow-title" tabIndex={-1} className="text-h2 font-black text-heading outline-none">{s.title}</h2>
      <div className="slab-border overflow-hidden rounded-2xl bg-card">
        {/* (how many stars it still takes stands under the picture: its sign in it was half behind a friend) */}
        <Scene sky={skyAt(now)} growth={growth} still={still} className="h-56 sm:h-72 short:h-40 [&_[data-left]]:hidden">
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-1">
            {(company.length ? company : (['tup'] as const)).map((who, i) => <Buddy key={who} who={who} pose={i ? 'idle' : 'wave'} size={i ? 72 : 100} still={still} />)}
          </div>
        </Scene>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-4 sm:px-5">
          <p className="text-small font-bold text-muted-foreground">{s.lead}</p>
          <div className="grid gap-2">
            <p className="text-body leading-snug font-extrabold text-heading">{line}</p>
            {next && <span aria-hidden><GoalBar size="sm" tone="green" value={stars - next.from} max={next.thing.stars - next.from} label={line} end={<Thing id={next.thing.id} className="relative -ml-1.5 size-9 shrink-0" />} /></span>}
          </div>
          {growth.have.length > 0 && (
            <ul aria-label={s.here} className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
              {growth.have.map((t) => (
                <li key={t.id} data-came={t.id} title={t.name[locale]} className="grid h-14 place-items-center rounded-xl bg-success-soft"><Thing id={t.id} className="size-11" /><span className="sr-only">{t.name[locale]}</span></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
