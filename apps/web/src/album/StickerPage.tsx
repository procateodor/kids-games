import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Check, Play } from 'lucide-react';
import type { Locale } from '@poiana/shared';
import { GoalBar, buttonVariants, cn } from '@poiana/ui';
import type { GameMeta } from '@/games/registry';
import { gameRecord, gamificationActions, type GamificationData } from '@/platform/gamification';
import { Speaker } from '@/screens/Games/Speaker';
import { sentPace } from '@/screens/Games/progress';
import { Sign, Sticker } from './Sticker';
import { owed, pageOf, wayTo } from './stickers';
import { goTo } from './way';
import { ALBUM_WORDS } from './words';

/** What the record had earned before there was an album takes its place as the album is first opened, without a word (D-255). */
export function useOwed(data: GamificationData): void {
  const due = owed(data).join();
  useEffect(() => { if (due) gamificationActions().addStickers(due.split(',')); }, [due]);
}

/**
 * A game's page of the album: its four places, a sticker in each one won and its shape in the others, with the sign of
 * what it asks. Under them the place pressed (at first the nearest empty one): what it asks, aloud too, how far it is
 * when the record knows, and a key straight to the run that can win it.
 */
export function StickerPage({ game, data, locale }: { game: GameMeta; data: GamificationData; locale: Locale }) {
  const w = ALBUM_WORDS[locale];
  const page = pageOf(game.id);
  const has = (id: string) => data.stickers.includes(id);
  const [asked, setAsked] = useState<string | null>(null);
  const at = page.find((s) => s.id === asked) ?? page.find((s) => !has(s.id)) ?? page[page.length - 1];
  if (!at) return null;
  const record = gameRecord(data, game.id);
  const played = (pace: string) => (record.endlessBest[pace] ?? 0) > 0;
  const mine = has(at.id);
  const way = mine ? null : wayTo(at.rule, record);
  const line = mine ? at.name[locale] : at.ask[locale];
  // the place under the four is as high as the highest of them needs: one press to the next moved all that stands below by
  // up to 45 px (a sticker won has no key, a longer line takes two)
  const ways = page.map((s) => (has(s.id) ? null : wayTo(s.rule, record)));
  const bar = ways.some((x) => x && x.of > 1 && x.have > 0);
  const key = page.some((s) => !has(s.id));
  const area = 'col-start-1 row-start-1 grid grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-3 gap-y-3 max-[19rem]:grid-cols-[minmax(0,1fr)]';
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <ul className="grid grid-cols-4 gap-2 max-[359px]:grid-cols-2 max-[19rem]:grid-cols-2 sm:gap-3">
        {page.map((s) => {
          const won = has(s.id);
          const on = s.id === at.id;
          return (
            <li key={s.id}>
              <button type="button" aria-pressed={on} data-sticker={s.id} data-won={won || undefined} title={s.name[locale]}
                aria-label={won ? w.here(s.name[locale]) : w.empty(s.name[locale], s.ask[locale])} onClick={() => setAsked(s.id)}
                className={cn('grid h-full w-full cursor-pointer content-start justify-items-center gap-1 rounded-2xl border-2 px-1 pt-2 pb-1.5 hover:bg-track transition-[background-color,scale] duration-150 active:scale-95',
                  won ? 'border-transparent bg-info-soft' : 'border-dashed bg-muted', on ? 'border-blue-300' : !won && 'border-border-strong')}>
                <Sticker id={s.id} empty={!won} className="h-auto w-full max-w-24" />
                {won ? <span aria-hidden className="grid size-6 place-items-center rounded-full bg-green-500 text-white [&_svg]:size-4"><Check strokeWidth={4} /></span> : <Sign sticker={s} played={played} locale={locale} />}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-[minmax(0,1fr)]">
      <div aria-hidden className={cn(area, 'invisible')}>
        <span className="size-14" />
        <span className="grid grid-cols-[minmax(0,1fr)]">
          {page.map((s) => <span key={s.id} data-name={s.name[locale]} data-ask={s.ask[locale]} className="col-start-1 row-start-1 grid min-w-0 content-start gap-0.5 text-small leading-snug before:text-body before:leading-snug before:font-extrabold before:content-[attr(data-name)] after:content-[attr(data-ask)]" />)}
        </span>
        {bar && <span className="col-span-full h-8" />}
        {key && <span className="col-span-full h-(--control-md)" />}
      </div>
      <div data-asks={at.id} className={area}>
        <Speaker line={line} label={`${w.say}: ${line}`} locale={locale}><span className="grid size-14 place-items-center rounded-full bg-muted"><Sticker id={at.id} empty={!mine} className="size-10" /></span></Speaker>
        <div className="grid min-w-0 gap-0.5" aria-live="polite">
          <p className="text-body leading-snug font-extrabold text-heading">{at.name[locale]}</p>
          <p className="text-small leading-snug text-muted-foreground">{at.ask[locale]}</p>
        </div>
        {way && way.of > 1 && way.have > 0 && <GoalBar size="sm" value={way.have} max={way.of} label={at.ask[locale]} className="col-span-full" end={<Sticker id={at.id} empty className="relative -ml-1.5 size-8" />} />}
        {!mine && (
          <Link to={goTo(at, game, record, sentPace(data, game.id))} data-go={at.id} data-slot="button" className={cn(buttonVariants({ variant: 'secondary' }), 'col-span-full')}>
            <Play aria-hidden className="fill-current" />{w.go}
          </Link>
        )}
      </div>
      </div>
    </div>
  );
}
