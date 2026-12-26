import { useEffect, useState } from 'react';
import type { Locale } from '@poiana/shared';
import { useGamification, useNow } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { Buddy } from './Buddy';
import { allStars, useCompany } from './MyMeadow';
import { Scene, Thing } from './Scene';
import { growthOf, skyAt } from './growth';
import { GAMES_STRINGS } from './strings';

/**
 * The end of the day in the child's own meadow: the friends of the games played last cheer in it, and what has come to it
 * today springs up and is named. Told here, it is not told again on the hub.
 */
export function DayMeadow({ locale, still, className }: { locale: Locale; still: boolean; className?: string }) {
  const now = useNow(60_000);
  const growth = growthOf(useGamification(allStars));
  const company = useCompany(2);
  const [seen] = useState(() => useHub.getState().grown);
  useEffect(() => { useHub.getState().remember({ grown: growth.have.length }); }, [growth.have.length]);
  const came = growth.have.slice(seen ?? growth.have.length);
  const last = came.at(-1);
  return (
    <Scene sky={skyAt(now)} growth={growth} still={still} fresh={new Set(came.map((t) => t.id))} ghost={!last} className={className}>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center">
        {(company.length ? company : (['tup'] as const)).map((who, i) => <Buddy key={who} who={who} pose={i ? 'cheer' : 'celebrate'} size={i ? 60 : 88} still={still} />)}
      </div>
      {last && (
        <p data-grew={last.id} className="absolute inset-x-2 top-2 mx-auto flex w-fit max-w-[calc(100%-1rem)] items-center gap-2 rounded-2xl bg-card px-3 py-1.5 text-left text-small leading-snug font-extrabold text-heading">
          <Thing id={last.id} className="size-7 shrink-0" /><span className="min-w-0">{GAMES_STRINGS[locale].meadow.grew(came.map((t) => t.name[locale]))}</span>
        </p>
      )}
    </Scene>
  );
}
