import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cn } from '@poiana/ui';
import { ClapSign, LilyIcon } from './art';
import { INK, KEY_PAINT, SIDE } from './lily';
import { PlayerFace, nameIn } from './Face';
import type { Live } from './live';
import { LILIES, across, type Side } from './match';
import type { Faces, Who } from './store';
import type { DuoStrings } from './strings';

/** The claps are heard no closer together than this. */
const CLAP_MS = 420;
/** The click of a finger comes this soon after it has lifted, if it comes at all. */
const OWN_CLICK_MS = 300;

/**
 * The bar's middle while a turn is played, in place of the pace and the record: who plays, in a ring that empties with
 * the turn; the turn's five lilies, which open one by one; and at its end the friend who waits, a key to cheer with.
 */
export function TurnBar({ live, side, faces, s, still, onCheer }: { live: Live; side: Side; faces: Faces; s: DuoStrings; still: boolean; /** Where the other one waits; none where both play. */ onCheer?(): void }) {
  const lilies = useSyncExternalStore(live.onLilies, () => live.lilies);
  const [first] = useState(lilies);
  return (
    <div data-duo-bar={side} className="flex min-w-0 items-center justify-center gap-[min(10px,2vw)] max-[639px]:justify-between short:justify-start short:gap-[8px]">
      <TurnRing live={live} side={side} who={faces[side]} name={nameIn(faces, side)} still={still} beam={lilies - 1} />
      <span role="img" aria-label={s.liliesOf(lilies, LILIES)} className="flex min-w-0 items-center">
        {Array.from({ length: LILIES }, (_, i) => (
          // (each that opens is made anew, so it springs open once)
          <LilyIcon key={`${i}${i < lilies}`} open={i < lilies} side={side} data-open={i < lilies || undefined}
            className={cn('h-[28px] w-[min(38px,8.6vw)] min-w-0 shrink short:h-[24px] short:w-[30px]', i >= first && i < lilies && !still && 'animate-pop')} />
        ))}
      </span>
      {onCheer && <CheerKey who={faces[across(side)]} name={nameIn(faces, across(side))} side={across(side)} glad={lilies - first} s={s} still={still} onCheer={onCheer} />}
    </div>
  );
}

const R = 20;
const ROUND = 2 * Math.PI * R;
/** The player's face in the ring of the turn: full at its start, empty at its end; no number and no tick. */
function TurnRing({ live, side, who, name, still, beam }: { live: Live; side: Side; who: Who; name: string; still: boolean; beam: number }) {
  const ring = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const draw = (spent: number) => { if (ring.current) ring.current.style.strokeDashoffset = String(ROUND * spent); };
    draw(live.spent);
    return live.onSpent(draw);
  }, [live]);
  return (
    <span className="relative grid size-[44px] shrink-0 place-items-center">
      <svg aria-hidden viewBox="0 0 48 48" className="absolute inset-0 size-full -rotate-90 -scale-y-100">
        <circle cx="24" cy="24" r={R} fill="var(--card)" strokeWidth="5" className="stroke-track" />
        <circle ref={ring} data-turn-ring="" cx="24" cy="24" r={R} fill="none" stroke={INK[side].face} strokeWidth="5" strokeLinecap="round" strokeDasharray={ROUND} style={{ transition: still ? undefined : 'stroke-dashoffset .3s linear' }} />
      </svg>
      <PlayerFace who={who} size={33} head still={still} react={beam} className="relative" />
      <span className="sr-only">{name}</span>
    </span>
  );
}

/**
 * The friend of the one who waits: a tap, and it hops, claps and calls out. The game is not touched by it, and nobody has
 * to: it is glad by itself of each lily that opens (`glad`), in the moment when that is what is seen in the bar anyway.
 */
function CheerKey({ who, name, side, glad, s, still, onCheer }: { who: Who; name: string; side: Side; glad: number; s: DuoStrings; still: boolean; onCheer(): void }) {
  const [cheers, setCheers] = useState(0);
  const last = useRef(-Infinity);
  const cheer = () => {
    const now = performance.now();
    if (now - last.current < CLAP_MS) return;
    last.current = now;
    setCheers((n) => n + 1);
    onCheer();
  };
  // It answers the finger as it comes down, not the click after it: while the other child's finger steers, a second one
  // never makes a click, and the key was dead for most of a turn. (A keyboard and a controller make only the click:
  // it was lost after a finger that had made none.)
  const touched = useRef(false);
  const lifted = () => { window.setTimeout(() => { touched.current = false; }, OWN_CLICK_MS); };
  const said = s.cheers[(cheers - 1 + s.cheers.length) % s.cheers.length];
  return (
    <span className="relative shrink-0">
      <button type="button" data-cheer="" aria-label={s.cheer(name)}
        onPointerDown={(e) => { if (e.button) return; touched.current = true; cheer(); }} onPointerUp={lifted} onPointerCancel={lifted} onPointerLeave={lifted} onClick={() => { if (!touched.current) cheer(); touched.current = false; }}
        style={KEY_PAINT[side]} className="pressable grid size-[44px] place-items-center rounded-2xl [--t-depth:3px]">
        <span className="grid size-[36px] place-items-center rounded-xl bg-white/85 dark:bg-black/25"><PlayerFace who={who} size={33} head still={still} react={cheers + glad} expression={cheers + glad ? 'excited' : 'happy'} /></span>
        <ClapSign className="absolute -right-[7px] -bottom-[7px] size-[22px] drop-shadow-[0_1px_0_rgb(0_0_0/.25)]" />
      </button>
      {cheers > 0 && (
        <span key={cheers} aria-hidden className={cn('pointer-events-none absolute top-[calc(100%+8px)] right-0 z-10 rounded-xl bg-card px-2.5 py-1 text-small font-black whitespace-nowrap shadow-[0_2px_0_var(--card-edge)]', SIDE[side].text)}
          style={{ animation: 'duo-say 1.1s ease-out both', transformOrigin: '85% 0' }}>{said}</span>
      )}
    </span>
  );
}
