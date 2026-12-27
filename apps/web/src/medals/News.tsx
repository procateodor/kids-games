import { Suspense, lazy, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Button, cn } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { PROFILE_PATH } from '@/games/paths';
import type { GamificationData } from '@/platform/gamification';
import type { Won } from './Moment';
import { MedalArt } from './MedalArt';
import { byWorth, type MedalView } from './steps';
import { afterLoss, meetMedals, tellBefore, tellWon, useMedalStore, useMedals } from './store';
import { MEDAL_WORDS, nameOf } from './words';

const Moment = lazy(() => import('./Moment').catch(() => ({ default: () => null })));

const saidOf = ([best, ...others]: readonly MedalView[], locale: Locale): string => {
  const w = MEDAL_WORDS[locale];
  const made = w.made[best!.made!];
  return others.length ? w.wonMore(nameOf(best!, locale), made, others.length) : w.won(nameOf(best!, locale), made);
};

/** A joy of the page's own: a chest open, its gems on their way (fly.ts puts them in a layer over the page), what came to the meadow, a league gone up. */
const OTHERS = '[role=dialog], body > div[style*="--sticker-border"]', ARRIVES = '[data-grew], [data-league-news=up]';
const ARRIVAL = 1600, AGAIN = 250;

/** Calls back once the page's own joys are over: one after another, never two at once. */
function afterOthers(then: () => void): () => void {
  let t = 0;
  // (between a chest's dialog and its gems' flight there is a moment with neither: twice free is free)
  let free = 1;
  const look = () => {
    free = document.querySelector(OTHERS) ? 0 : free + 1;
    if (free >= 2) then(); else t = window.setTimeout(look, free ? AGAIN * 2 : AGAIN);
  };
  if (document.querySelector(ARRIVES)) t = window.setTimeout(look, ARRIVAL); else look();
  return () => window.clearTimeout(t);
}

/**
 * What the last runs have won, told by the first page of the games after them, never over a game: all together, once.
 * `quiet` where the page tells it in its own way (the goodbye card). Right after a loss it waits, as the day's goal does.
 */
export function MedalNews({ data, locale, still, quiet = false }: { data: GamificationData; locale: Locale; still: boolean; quiet?: boolean }) {
  useEffect(() => { meetMedals(data); }, [data]);
  const { news } = useMedals(data);
  const [won, setWon] = useState<Won[] | null>(null);
  useEffect(() => {
    if (quiet || won || !news.length || afterLoss.on) return;
    return afterOthers(() => {
      const { told } = useMedalStore.getState();
      setWon(news.map((m) => ({ m, from: m.steps[(told[m.id] ?? 0) - 1] ?? null })));
    });
  }, [quiet, won, news]);
  return (
    <>
      <p role="status" className="sr-only">{won && saidOf(won.map((x) => x.m), locale)}</p>
      {won && <Suspense fallback={null}><Moment won={won} locale={locale} still={still} onGone={() => setWon(null)} /></Suspense>}
    </>
  );
}

/** How many medals a card shows. */
const SHOWN = 5;

/** „Ai deja 23 de medalii!”: once, for who played before there were medals. What they had won stands on the shelf already. */
export function MedalsBefore({ data, locale }: { data: GamificationData; locale: Locale }) {
  const w = MEDAL_WORDS[locale];
  const { all, before } = useMedals(data);
  const won = all.filter((m) => m.made).sort(byWorth);
  if (!before || !won.length) return null;
  return (
    <section aria-labelledby="medals-before" data-medals-before={won.length} className="slab-border grid grid-cols-[minmax(0,1fr)] gap-3 rounded-2xl bg-card p-4 sm:px-5">
      <ul aria-hidden className="flex items-center justify-center gap-2 sm:justify-start sm:gap-3">
        {won.slice(0, SHOWN).map((m) => <li key={m.id} className="min-w-0 flex-1 max-w-[52px]"><MedalArt id={m.id} made={m.made} size={52} fluid className="aspect-square" /></li>)}
      </ul>
      <div className="grid gap-1 max-sm:text-center">
        <h2 id="medals-before" className="text-h3 leading-tight font-black text-balance text-heading">{w.before(won.length)}</h2>
        <p className="text-small font-bold text-foreground">{w.beforeLead(won.length)}</p>
      </div>
      <div className="flex flex-wrap gap-3 max-sm:[&>*]:flex-auto">
        <Button asChild className="h-auto min-h-12 min-w-0 py-2 whitespace-normal"><Link to={`${PROFILE_PATH}#medalii`} onClick={tellBefore}>{w.see}</Link></Button>
        <Button variant="quiet" className="h-auto min-h-12 min-w-0 py-2 whitespace-normal" onClick={tellBefore}>{w.ok}</Button>
      </div>
    </section>
  );
}

/** The medals of the day that is over, on the goodbye card: told there, and so not told again. */
export function DayMedals({ data, locale, className }: { data: GamificationData; locale: Locale; className?: string }) {
  const { news } = useMedals(data);
  const [mine] = useState(news);
  useEffect(() => { tellWon(mine); }, [mine]);
  if (!mine.length) return null;
  return (
    <div data-day-medals={mine.length} className={cn('flex flex-wrap items-center justify-center gap-2', className)}>
      <p className="sr-only">{`${MEDAL_WORDS[locale].today}: ${mine.map((m) => `${nameOf(m, locale)}, ${MEDAL_WORDS[locale].made[m.made!]}`).join('; ')}`}</p>
      {mine.slice(0, SHOWN).map((m) => <MedalArt key={m.id} id={m.id} made={m.made} size={52} />)}
      {mine.length > SHOWN && <span aria-hidden className="text-body font-black text-heading">+{mine.length - SHOWN}</span>}
    </div>
  );
}
