import { useEffect, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { Play } from 'lucide-react';
import { Button, GoalBar } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { GamificationData } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { MedalArt } from './MedalArt';
import { nearest, share, type MedalView } from './steps';
import { tellBefore, useMedals } from './store';
import { useBig } from './useBig';
import { wayTo } from './way';
import { MEDAL_WORDS, askFor, nameOf } from './words';

/** A plank under every row, as wide as the wall whether the row is full or not; its front edge is laid over the medals' feet, so they stand in it. */
const plank = (from: string, tones: string): CSSProperties => ({ backgroundImage: `linear-gradient(to bottom, transparent ${from}, ${tones})`, backgroundSize: '100% var(--row)' });
const TOP = plank('calc(100% - 22px)', '#d9a066 calc(100% - 22px), #c68a4e calc(100% - 13px), transparent calc(100% - 13px)');
const FRONT = plank('calc(100% - 13px)', '#a5682f calc(100% - 13px), #a5682f calc(100% - 5px), #7d4a1e calc(100% - 5px)');

/**
 * „Medaliile tale”: planks with a place for each medal, always the same one, so the shelf fills up where the child knows
 * to look. An empty place shows the medal in pale, waiting for its colours. Over the planks stands the one nearest to its
 * next step, with a single key to the run that brings it.
 */
export function Shelf({ data, locale, still }: { data: GamificationData; locale: Locale; still: boolean }) {
  const w = MEDAL_WORDS[locale];
  const { all } = useMedals(data);
  const played = useHub((h) => h.played);
  const [open, view] = useBig(all, data, locale, still);
  // (who sees the shelf needs no card about it)
  useEffect(tellBefore, []);
  const next = nearest(all, played);
  const way = next && wayTo(next, data, played);
  return (
    <section id="medalii" aria-labelledby="medals-title" data-shelf="" className="grid scroll-mt-4 grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="medals-title" tabIndex={-1} className="text-h2 font-black text-heading outline-none">{w.title}</h2>
      <div className="slab-border grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-3xl bg-card">
        {next?.next && way && (
          <div data-next-medal={next.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b-2 border-border bg-info-soft p-3 sm:p-4">
            <button type="button" aria-label={nameOf(next, locale)} onClick={() => open(next.id)} className="cursor-pointer rounded-full transition-[scale] duration-100 active:scale-95">
              <MedalArt id={next.id} made={next.made} size={72} on="var(--info-soft)" />
            </button>
            <div className="grid min-w-0 flex-1 basis-40 grid-cols-[minmax(0,1fr)] gap-1">
              <p className="text-body leading-tight font-black text-heading">{nameOf(next, locale)}</p>
              <p className="text-small leading-snug font-bold text-foreground">{askFor(next, next.next.made, locale)}</p>
              <GoalBar value={next.next.have} max={next.next.of} label={askFor(next, next.next.made, locale)} end={<MedalArt id={next.id} made={next.next.made} risen={share(next.next)} size={48} on="var(--info-soft)" className="relative -ml-2" />} />
            </div>
            <Button asChild className="h-auto min-h-12 min-w-0 py-2 whitespace-normal max-sm:w-full"><Link to={way.to} data-go={next.id}><Play aria-hidden className="fill-current" />{way.game ? w.play(way.game.title[locale]) : w.album}</Link></Button>
          </div>
        )}
        {/* (pictures keep their size when the text is made larger; one wall for both kinds: 36 places are nine full rows of four, or four of nine) */}
        <div className="relative [--row:92px] lg:[--row:120px]">
          <div className="grid auto-rows-(--row) grid-cols-4 px-2 sm:grid-cols-9" style={TOP}>
            <Places label={w.games} medals={all.filter((m) => m.game)} locale={locale} onOpen={open} />
            <Places label={w.feats} medals={all.filter((m) => m.feat)} locale={locale} onOpen={open} />
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-0" style={FRONT} />
        </div>
      </div>
      {view}
    </section>
  );
}

function Places({ label, medals, locale, onOpen }: { label: string; medals: readonly MedalView[]; locale: Locale; onOpen(id: string): void }) {
  const w = MEDAL_WORDS[locale];
  return (
    <ul role="list" aria-label={label} className="contents">
      {medals.map((m) => {
        const name = nameOf(m, locale);
        return (
          <li key={m.id} className="grid">
            <button type="button" data-medal-place={m.id} data-made={m.made ?? 'none'} title={name} onClick={() => onOpen(m.id)}
              aria-label={m.made ? w.here(name, w.made[m.made]) : w.empty(name, askFor(m, m.next!.made, locale))}
              className="group grid cursor-pointer items-end justify-items-center rounded-xl px-0.5 pb-[9px]">
              <MedalArt id={m.id} made={m.made} size={88} fluid className="aspect-square w-full max-w-[72px] origin-bottom transition-[scale] duration-150 group-hover:scale-105 group-active:scale-95 lg:max-w-[88px]" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
