import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { Button, cn, type CharacterId } from '@poiana/ui';
import { LilyRow, WindSign } from './art';
import { HoldKey } from './HoldKey';
import { PlayerFace, playerName } from './Face';
import { SIDE } from './lily';
import { LILIES, ROUNDS, SIDES, isOver, laid, roundOf, total, whoseTurn, type Match, type Side } from './match';
import { Pond } from './Pond';
import { ASHORE, hopMs, isWindy, lengthOf, standing, type Standing } from './pondPlan';
import type { DuoSound } from './sound';
import { helperFor, type Faces } from './store';
import type { DuoStrings } from './strings';

/** The pond has come up over the game before anyone moves on it. */
const ARRIVE_MS = 420;
/** The butterfly over both, before it chooses. */
const FLIGHT_MS = 1900;
/** The wind is seen and its words are read before it lifts the two. */
const WIND_MS = 750;
/** From the last hop to the next thing. */
const REST_MS = 260;
/** The picnic is looked forward to for this long. */
const PICNIC_MS = 900;

/** How long the friends take from one standing to the next. */
const walkMs = (from: Standing, to: Standing) => Math.max(...SIDES.map((side) => { const n = Math.abs(to.at[side] - from.at[side]); return n * hopMs(n); }));

export interface HandOverProps {
  match: Match;
  /** The butterfly chooses who begins: the first match on the page. */
  chance: boolean;
  faces: Faces;
  s: DuoStrings;
  still: boolean;
  /** A finger plays: the key is held. */
  coarse: boolean;
  sound: DuoSound;
  /** Where the game writes how it is steered (kit/duel.ts). */
  how(place: Element | null): void;
  onStart(): void;
  /** The last turn has been seen: on to the picnic. */
  onPicnic(): void;
  onLeave(): void;
}

/**
 * Between two turns: the pond, where the friend of whoever has just played hops over the lilies they opened, and under
 * it (beside it on a phone on its side) whose turn it is now, as a key with that friend on it. It covers the game, which
 * already waits behind it, so nothing that is still tapped reaches it. After the last turn it shows how the match ends:
 * the bridge is finished, by a friend if need be, and all go on to the picnic.
 */
export function HandOver({ match, chance, faces, s, still, coarse, sound, how, onStart, onPicnic, onLeave }: HandOverProps) {
  const id = useId();
  const turn = match.turns.length;
  const over = isOver(match);
  const side = whoseTurn(match);
  const last = match.turns.at(-1);
  const [stand, setStand] = useState<Standing>(() => (turn ? standing({ ...match, turns: match.turns.slice(0, -1) }) : ASHORE));
  const [butterfly, setButterfly] = useState<'flies' | Side | null>(chance ? (still ? side : 'flies') : null);
  const [helper, setHelper] = useState<CharacterId | null>(null);
  const [windy, setWindy] = useState(false);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const latest = useRef(onPicnic);
  useEffect(() => { latest.current = onPicnic; });
  const missing = match.way === 'together' && over ? Math.max(0, match.bridge - laid(match)) : 0;

  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    const timers: number[] = [];
    let t = still ? 0 : ARRIVE_MS;
    const then = (act: () => void, takes: number) => { timers.push(window.setTimeout(act, t)); t += takes; };
    let now: Standing = turn ? standing({ ...match, turns: match.turns.slice(0, -1) }) : ASHORE;
    const go = (to: Standing) => { const ms = still ? 0 : walkMs(now, to); now = to; then(() => setStand(to), ms + REST_MS); };
    if (chance && !still) { t = FLIGHT_MS; then(() => { setButterfly(side); sound.chosen(); }, 600); }
    go(standing(match, false));
    if (isWindy(match)) {
      then(() => { setWindy(true); sound.wind(); }, still ? 1400 : WIND_MS);
      go(standing(match));
      then(() => setWindy(false), 0);
    }
    if (!over) then(() => { setReady(true); sound.call(side); }, 0);
    else {
      if (missing) {
        const whole = [...now.laid, ...Array<'friend'>(missing).fill('friend')];
        const { at } = now;
        then(() => { setHelper(helperFor(faces)); setStand({ at, laid: whole }); sound.bloom(LILIES, side); }, still ? 600 : 700 + missing * 120);
        now = { at, laid: whole };
      }
      if (match.way === 'together') go({ at: { left: match.bridge + 1, right: match.bridge + 1 }, laid: now.laid });
      then(() => latest.current(), PICNIC_MS);
    }
    return () => { for (const timer of timers) window.clearTimeout(timer); };
    // (a hand-over is made anew for every turn: what it was made with is what it shows)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // (a hand that is still tapping from the turn before is told from one that comes to take the next: HoldKey)
  const lastTap = useRef(-Infinity);
  useEffect(() => {
    const landed = () => { lastTap.current = performance.now(); };
    window.addEventListener('pointerdown', landed, true);
    return () => window.removeEventListener('pointerdown', landed, true);
  }, []);

  const name = playerName(faces[side]);
  const score = match.way === 'race' ? SIDES.map((p) => `${s.score(playerName(faces[p]), total(match, p))}.`).join(' ') : `${s.bridge(Math.min(match.bridge, laid(match)), match.bridge)}.`;
  const given = turn ? undefined : SIDES.find((p) => match.given[p] > 0 && match.given[p] >= Math.max(match.given.left, match.given.right));
  const next = turn ? s.turn(name) : s.starts(name);
  const seen = over ? (match.way === 'race' ? s.end.picnic : missing ? s.end.bridgeHelped : s.end.bridge) : ready ? next : windy ? s.wind : last ? s.wellDone(playerName(faces[last.side])) : chance ? s.whoStarts : next;
  const small = !over && !ready && last ? null : given ? s.headStart(playerName(faces[given]), match.given[given]) : s.round(roundOf(match), ROUNDS);
  return (
    // (a window over the game, by its name: B asks about leaving here, where on a game's own start panel it leaves, kit/padPanel.ts)
    <div role="dialog" aria-modal="true" aria-labelledby={id} data-slot="duo-hand-over" data-duo-pond={over ? 'over' : ready ? 'ready' : 'hops'}
      className={cn('duo-pond absolute inset-0 z-40 grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] bg-(--grass) short:grid-cols-[minmax(0,1fr)_clamp(216px,37vw,340px)] short:grid-rows-[minmax(0,1fr)]', !still && 'animate-[duo-fade_.18s_ease-out]')}>
      <Pond way={match.way} lilies={lengthOf(match)} faces={faces} {...stand} forward={ready ? side : null} butterfly={butterfly} helper={helper} wind={windy} still={still} onHop={(n) => sound.hop(n)}
        className="pt-[calc(60px+env(safe-area-inset-top))] short:pt-[calc(44px+env(safe-area-inset-top))]" />
      <Button variant="quiet" size="icon" aria-label={s.close} aria-expanded={leaving} onClick={() => setLeaving(true)} {...(leaving ? {} : { 'data-pad-back': '' })}
        className="absolute top-[max(12px,env(safe-area-inset-top))] left-[max(12px,env(safe-area-inset-left))] z-10 size-[48px] [&_svg]:size-[24px] [&_svg]:stroke-[3]"><X aria-hidden /></Button>
      <div ref={panel} tabIndex={-1} data-slot="duo-footer"
        className="relative z-10 -mt-5 grid max-h-[62svh] min-w-0 grid-cols-[minmax(0,1fr)] content-center-safe overflow-y-auto rounded-t-3xl bg-card px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center outline-none [scrollbar-width:thin] short:mt-0 short:-ml-5 short:max-h-none short:rounded-t-none short:rounded-l-3xl short:py-2 short:pr-[max(.75rem,env(safe-area-inset-right))] short:pl-3">
        {leaving ? (
          <Leave id={id} s={s} onStay={() => setLeaving(false)} onGo={onLeave} />
        ) : (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] justify-items-center gap-2 short:gap-1.5">
            <p className="min-h-[1.4em] text-small leading-[1.4] font-extrabold text-muted-foreground">{small}</p>
            <div className="grid w-full grid-cols-[minmax(0,1fr)] items-center text-h1 leading-[1.15] font-black text-balance text-heading [overflow-wrap:anywhere] *:col-start-1 *:row-start-1 max-[359px]:text-h2 short:text-h2">
              {/* (the room of what comes next is there from the start: the panel does not grow under the pond) */}
              {!over && !ready && <span aria-hidden className="invisible">{next}</span>}
              <h1 id={id} key={seen} className={cn(!still && (ready || over || windy) && 'animate-pop')}>{seen}</h1>
            </div>
            <Slot>
              {over ? (
                <Button size="lg" data-pad-main="" onClick={onPicnic} trailing={<ArrowRight aria-hidden />} className="h-auto min-h-[56px] whitespace-normal">{s.on}</Button>
              ) : ready ? (
                <span className={cn('grid', !still && 'animate-pop')}><HoldKey side={side} who={faces[side]} label={s.begin(name)} still={still} lastTap={lastTap} onHold={() => sound.unlock()} onStart={() => { sound.unlock(); onStart(); }} /></span>
              ) : windy ? <WindSign className="w-[120px]" />
                : last ? <LilyRow n={last.lilies} of={LILIES} side={last.side} still={still} />
                : <Both faces={faces} chosen={chance ? (butterfly === 'flies' ? null : butterfly) : side} still={still} />}
            </Slot>
            <p className={cn('text-h3 leading-tight font-black text-heading', !ready && 'invisible')}>{coarse ? s.hold : s.press}</p>
            <div ref={how} className={cn('w-full max-w-md [&_kbd]:whitespace-nowrap', !ready && 'invisible')} />
          </div>
        )}
      </div>
      <p role="status" className="sr-only">{over || ready ? `${isWindy(match) ? `${s.wind} ` : ''}${seen} ${score}` : last ? `${seen} ${s.liliesOf(last.lilies, LILIES)}.` : ''}</p>
    </div>
  );
}

/** The room of the big key, kept while what stands in it changes, so the pond over it does not move. */
const Slot = ({ children }: { children: ReactNode }) => <div className="my-1.5 grid min-h-[calc(clamp(104px,19svh,148px)+4px)] w-full place-items-center short:my-0.5">{children}</div>;

/** Before the first turn: the two of them, until the butterfly has come down on one. */
function Both({ faces, chosen, still }: { faces: Faces; chosen: Side | null; still: boolean }) {
  return (
    <span aria-hidden className="flex items-center justify-center gap-6">
      {SIDES.map((side) => (
        <span key={side} className={cn('grid size-[84px] place-items-center rounded-full border-[6px] transition-[scale,opacity] duration-300 ease-(--ease-spring)', SIDE[side].edge, SIDE[side].soft, chosen && (chosen === side ? 'scale-115' : 'scale-75 opacity-50'))}>
          <PlayerFace who={faces[side]} size={62} head still={still} expression={chosen === side ? 'excited' : 'happy'} />
        </span>
      ))}
    </span>
  );
}

function Leave({ id, s, onStay, onGo }: { id: string; s: DuoStrings; onStay(): void; onGo(): void }) {
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => { stay.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="mx-auto grid w-full max-w-sm grid-cols-[minmax(0,1fr)] gap-3">
      <h1 id={id} className="text-h1 font-black text-balance text-heading short:text-h2">{s.leave.title}</h1>
      <Button ref={stay} size="lg" data-pad-back="" onClick={onStay} className="h-auto min-h-[56px] whitespace-normal">{s.leave.stay}</Button>
      <Button size="lg" variant="ghost" onClick={onGo} className="h-auto min-h-[48px] whitespace-normal">{s.leave.go}</Button>
    </div>
  );
}
