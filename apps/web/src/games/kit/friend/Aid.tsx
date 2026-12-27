import { useContext, useEffect, useId, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowRight, CirclePlay, RotateCcw } from 'lucide-react';
import { Button, Card, cn } from '@poiana/ui';
import { useSpeech } from '@/platform/audio/useSpeech';
import { CARD, KEY, KEY_ROW, Panel, TITLE, useFocusOnMount } from '../Overlays';
import { readPad } from '../gamepad';
import { LostAid } from '../help';
import type { Locale } from '../types';
import { useCoarsePointer } from '../useCoarsePointer';
import { whole } from '../whole';
import { askDrawn, drawnNow } from './drawn';
import { Film, Pressed, usePressed } from './Film';
import { hearShot, shotNow, tipNow, type Shot } from './now';
import { FRIEND_WORDS } from './words';

/** From this many losses at a level on, its card shows the place; before that the words alone, as for anyone who loses once. */
export const SHOWS_FROM = 2;

const ROUNDS = { mini: 3, large: 5 };

export interface AidParts {
  /** Under the advice: the place in a small film that is a key, or the tip's own picture. */
  picture: ReactNode;
  /** Between „Mai încearcă” and the way back: the way round, and another game. */
  keys: ReactNode;
  /** In the card's place, while the friend shows it large. */
  showing: ReactNode;
}

/**
 * The help on the card of a level lost (D-274): what it was that went wrong is told by the card itself; this shows how it is
 * done and, when a level will not be won yet, the ways on. It is free, it asks nothing, and at the first loss it is not there.
 */
export function useAid({ advice, told, locale, still, full = false, onRetry }: { advice: string; told: string; locale: Locale; still: boolean; /** The card has a key of the game's own: of the ways on, only the way round is there. */ full?: boolean; onRetry(): void }): AidParts {
  const aid = useContext(LostAid);
  const shot = useSyncExternalStore(hearShot, shotNow, shotNow);
  const [tip] = useState(tipNow);
  const [drawings, setDrawings] = useState(drawnNow);
  const [large, setLarge] = useState(false);
  const w = FRIEND_WORDS[locale];
  const helps = !!aid && aid.tries >= SHOWS_FROM;
  useEffect(() => {
    if (!helps || !tip || drawings) return undefined;
    let on = true;
    void askDrawn().then((d) => { if (on) setDrawings(d); });
    return () => { on = false; };
  }, [helps, tip, drawings]);
  const Drawn = tip && drawings?.[tip];
  // read out for a child who cannot read yet, from the first loss on, where the device has a voice and the sound is on
  const { can, say } = useSpeech(locale);
  useEffect(() => { if (can) say(told, true); }, [can, say, told]);
  if (!aid || !helps) return { picture: null, keys: null, showing: null };
  const other = full && aid.skip ? undefined : aid.other;
  return {
    picture: shot ? (
      <button type="button" data-show-me="" onClick={() => setLarge(true)}
        className="pressable flex w-full items-center gap-3 rounded-2xl border-2 border-border bg-card p-2 text-left text-heading [--depth:3px]">
        <Film shot={shot} still={still} rounds={still ? 0 : ROUNDS.mini} mini className="aspect-[280/190] w-28 shrink-0 rounded-xl max-[359px]:w-24 short:w-20" />
        <span className="min-w-0 flex-1 text-body font-extrabold [overflow-wrap:anywhere] short:text-small">{w.show}</span>
        <CirclePlay aria-hidden className="mr-1 size-8 shrink-0 text-blue-500 max-[359px]:hidden" />
      </button>
    ) : tip && (Drawn || !drawings) && (
      // 132 by 88, and not at all where the card has no room for it (a phone of 320, a low screen); its place is kept while it is fetched, or the keys would go from under a finger
      <div data-tip-picture="" aria-hidden className="h-23 w-34 overflow-hidden rounded-2xl border-2 border-border bg-card [@media(max-height:600px)]:hidden max-[359px]:hidden short:hidden [&_svg]:block [&_svg]:h-auto [&_svg]:w-full">
        {Drawn && <Drawn still={still} />}
      </div>
    ),
    keys: (aid.skip || other) && (
      <>
        {aid.skip && (
          <Button size="lg" variant="secondary" data-way-round="" className={KEY} trailing={<ArrowRight aria-hidden />} onClick={aid.skip}>
            <span className="grid leading-tight"><span>{w.skip[0]}</span><span className="text-caption font-bold normal-case opacity-90">{w.skip[1]}</span></span>
          </Button>
        )}
        {other && <Button size="lg" variant="quiet" data-other-game="" className={KEY} leading={other.icon} onClick={other.go}>{w.other(other.title)}</Button>}
      </>
    ),
    showing: large && shot && <Large shot={shot} advice={advice} locale={locale} still={still} onBack={() => setLarge(false)} onRetry={onRetry} />,
  };
}

/** The place, large, with the keys the friend presses under it; then it is the child's turn. */
function Large({ shot, advice, locale, still, onBack, onRetry }: { shot: Shot; advice: string; locale: Locale; still: boolean; onBack(): void; onRetry(): void }) {
  const id = useId();
  const w = FRIEND_WORDS[locale];
  const turn = useFocusOnMount<HTMLButtonElement>();
  const coarse = useCoarsePointer();
  const [down, press] = usePressed();
  const { film } = shot;
  // (what is pressed on a gamepad has no picture here: the board shows what comes of it)
  const keys = !readPad() && !(coarse && film.touch === 'board');
  return (
    <Panel labelledBy={id} describedBy={`${id}how`} sudden="result">
      <Card padding="lg" className={cn('grid justify-items-center gap-3 text-center short:gap-2', CARD)}>
        <h2 id={id} className={TITLE}>{w.watch}</h2>
        <Film shot={shot} still={still} rounds={ROUNDS.large} onPress={press} className={cn('h-[min(22rem,42dvh)] w-full rounded-2xl border-2 border-border short:h-[min(12rem,40dvh)] short:w-[min(100%,20rem)]', film.touch === 'board' && 'mb-4 short:mb-7')} />
        {keys && <Pressed ways={film.ways} down={down} touch={coarse ? film.touch : null} />}
        <p id={`${id}how`} className="text-body text-muted-foreground max-sm:text-small short:sr-only">{whole(advice)}</p>
        <div className={KEY_ROW}>
          <Button ref={turn} size="lg" className={KEY} leading={<RotateCcw aria-hidden />} onClick={onRetry}>{w.yourTurn}</Button>
          <Button size="lg" variant="quiet" className={KEY} onClick={onBack}>{w.back}</Button>
        </div>
      </Card>
    </Panel>
  );
}
