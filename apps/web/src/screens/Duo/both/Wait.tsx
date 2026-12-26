import { useId } from 'react';
import { Check, X } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { useStrayPress } from '@/games/kit/strayPress';
import { LilyRow, WindSign } from '../art';
import { PlayerFace, nameIn } from '../Face';
import { KEY_PAINT } from '../lily';
import { LILIES, ROUNDS, across, isOver, laid, roundOf, total, type Match, type Side } from '../match';
import { Pond } from '../Pond';
import { isWindy, lengthOf } from '../pondPlan';
import type { DuoSound } from '../sound';
import type { Faces } from '../store';
import type { DuoStrings } from '../strings';
import { useHops } from '../useHops';

/**
 * One half between two rounds: the pond, where both friends hop over the lilies they have just opened, and under it this
 * half's own child as a key: a tap says they are ready, another takes it back. The games set off once both are. A stray
 * tap does no harm here: nothing begins before the other has said so too.
 */
export function Wait({ side, match, faces, s, still, coarse, sound, how, ready, asleep, onReady, onCalm, onPicnic, onClose }: {
  side: Side; match: Match; faces: Faces; s: DuoStrings; still: boolean; coarse: boolean; sound: DuoSound; how(place: Element | null): void; ready: Readonly<Record<Side, boolean>>;
  /** Something is asked over both halves. */
  asleep: boolean;
  onReady(): void; onCalm(): void; onPicnic?(): void; onClose(): void;
}) {
  const id = useId();
  const over = isOver(match);
  const last = match.turns.length ? match.turns.slice(-2).find((turn) => turn.side === side) : undefined;
  // (both halves show one pond: one of them is heard)
  const { stand, helper, windy, ready: calm } = useHops({ match, fresh: 2, chance: false, faces, still, sound: side === 'left' ? sound : HUSH, onReady: side === 'left' ? onCalm : () => {}, onPicnic: onPicnic ?? (() => {}) });
  const dropStray = useStrayPress(true);
  const mine = ready[side];
  const name = nameIn(faces, side);
  const missing = match.way === 'together' && over && laid(match) < match.bridge;
  const given = !match.turns.length && match.given[side] > 0 && match.given[side] >= match.given[across(side)];
  const seen = over ? (match.way === 'race' ? s.end.picnic : missing ? s.end.bridgeHelped : s.end.bridge) : calm ? (mine ? (ready[across(side)] ? s.both.go : s.both.waits(nameIn(faces, across(side)))) : s.both.ready) : windy ? s.wind : last ? s.wellDone(name) : s.both.ready;
  const small = !over && !calm && last ? null : given ? s.headStart(name, match.given[side]) : s.round(roundOf(match), ROUNDS);
  return (
    <div role="group" aria-labelledby={id} data-duo-pond={over ? 'over' : calm ? 'ready' : 'hops'} data-slot="duo-wait" inert={asleep}
      className={cn('duo-pond absolute inset-0 z-40 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] bg-(--grass) short:grid-cols-[minmax(0,1fr)_clamp(216px,37vw,340px)] short:grid-rows-[minmax(0,1fr)]', !still && 'animate-[duo-fade_.18s_ease-out]')}>
      <Pond way={match.way} lilies={lengthOf(match)} faces={faces} {...stand} forward={calm ? (mine ? side : null) : null} helper={helper} wind={windy} still={still} onHop={side === 'left' ? (n) => sound.hop(n) : undefined}
        className="pt-[calc(60px+env(safe-area-inset-top))] short:pt-[calc(44px+env(safe-area-inset-top))]" />
      <Button variant="quiet" size="icon" aria-label={s.close} onClick={onClose}
        className="absolute top-[max(12px,env(safe-area-inset-top))] left-[max(12px,env(safe-area-inset-left))] z-10 size-[48px] [&_svg]:size-[24px] [&_svg]:stroke-[3]"><X aria-hidden /></Button>
      <div className="relative z-10 -mt-5 grid max-h-[62svh] min-w-0 grid-cols-[minmax(0,1fr)] content-center-safe overflow-y-auto rounded-t-3xl bg-card px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center [scrollbar-width:thin] short:mt-0 short:-ml-5 short:max-h-none short:rounded-t-none short:rounded-l-3xl short:py-2 short:pr-[max(.75rem,env(safe-area-inset-right))] short:pl-3">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] justify-items-center gap-2 short:gap-1.5">
          <p className="min-h-[1.4em] text-small leading-[1.4] font-extrabold text-muted-foreground">{small}</p>
          <h2 id={id} key={seen} className={cn('w-full text-h1 leading-[1.15] font-black text-balance text-heading [overflow-wrap:anywhere] max-[359px]:text-h2 short:text-h2', !still && 'animate-pop')}>{seen}</h2>
          <span className="my-1.5 grid min-h-[calc(clamp(104px,19svh,148px)+4px)] w-full place-items-center short:my-0.5">
            {!over && calm ? (
              <button type="button" aria-pressed={mine} aria-label={s.both.begin(name)} data-ready={side} data-pad-main={side === 'left' ? '' : undefined} onClickCapture={dropStray} onClick={onReady} style={KEY_PAINT[side]}
                className={cn('pressable relative grid size-[clamp(104px,19svh,148px)] place-items-center rounded-full', !still && 'animate-pop')}>
                <span className="grid size-[76%] place-items-center rounded-full bg-white [&_svg]:size-[88%]"><PlayerFace who={faces[side]} size={96} head still={still} expression={mine ? 'excited' : 'happy'} react={mine ? 1 : 0} /></span>
                {mine && <span aria-hidden className={cn('absolute -right-1 -bottom-1 grid size-[44px] place-items-center rounded-full bg-green-600 text-white shadow-[0_2px_0_var(--card-edge)]', !still && 'animate-pop')}><Check className="size-[26px] stroke-[4]" /></span>}
              </button>
            ) : windy ? <WindSign className="w-[120px]" /> : last && !over ? <LilyRow n={last.lilies} of={LILIES} side={side} still={still} /> : null}
          </span>
          <p className={cn('text-h3 leading-tight font-black text-heading', (!calm || over || mine) && 'invisible')}>{s.both.press}</p>
          <div ref={how} className={cn('w-full max-w-md [&_kbd]:whitespace-nowrap', (!calm || over) && 'invisible', !coarse && 'text-small')} />
        </div>
        <p role="status" className="sr-only">{side === 'left' && calm ? (match.way === 'race' ? `${s.score(name, total(match, side))}. ${s.score(nameIn(faces, across(side)), total(match, across(side)))}.` : `${s.bridge(Math.min(match.bridge, laid(match)), match.bridge)}.`) : ''}</p>
      </div>
    </div>
  );
}

const noop = () => {};
/** The pond's sounds, unheard. */
const HUSH = { chosen: noop, wind: noop, bloom: noop } as unknown as DuoSound;
