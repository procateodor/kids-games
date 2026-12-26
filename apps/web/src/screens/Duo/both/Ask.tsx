import { useEffect, useId, useRef, useState } from 'react';
import { House, Play } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { focusStops } from '@/games/kit/focus';
import { Leave } from '../Leave';
import type { DuoStrings } from '../strings';
import { Pick } from './Pick';
import { GhostSign, SeatSign } from './signs';
import type { Seat } from './seats';

/**
 * Both games wait under one question: go on, sit another way, see the other or not, leave. Beside each other the two have
 * one panel between them; across from each other each has one the right way up, and a press on either is for both
 * (`twin`: the second one, which a screen reader and the keyboard pass by).
 */
export function Ask({ what, twin, s, still, seats, seat, ghosts, onSeat, onGhosts, onGo, onLeave, onQuit }: {
  what: 'pause' | 'leave'; twin: boolean; s: DuoStrings; still: boolean; seats: readonly Seat[]; seat: Seat; ghosts: boolean;
  onSeat(seat: Seat): void; onGhosts(on: boolean): void; onGo(): void; onLeave(): void; onQuit(): void;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const [before] = useState(() => document.activeElement);
  const go = useRef(onGo);
  useEffect(() => { go.current = onGo; });
  useEffect(() => { if (!twin) main.current?.focus({ preventScroll: true }); }, [twin, what]);
  useEffect(() => {
    if (twin) return;
    // the games under it hear no key meanwhile; Escape and P go on, Tab stays in the panel
    const key = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (!e.repeat && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) { e.preventDefault(); go.current(); return; }
      if (e.key !== 'Tab' || !panel.current) return;
      const stops = focusStops(panel.current);
      const at = stops.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      window.setTimeout(() => { if (before instanceof HTMLElement && before.isConnected && document.activeElement === document.body) before.focus({ preventScroll: true }); }, 0);
    };
  }, [twin, before]);
  const off = twin ? -1 : undefined;
  return (
    <div role={twin ? undefined : 'dialog'} aria-modal={twin ? undefined : true} aria-hidden={twin || undefined} aria-labelledby={id} data-slot="duo-ask" data-duo-ask={what} className="duo-pond absolute inset-0 z-50 grid place-items-center overflow-y-auto bg-black/45 p-4">
      <div ref={panel} className={cn('w-full max-w-md rounded-[min(var(--radius-3xl),32px)] bg-card p-5 text-center short:p-4', !still && 'animate-pop')}>
        {what === 'leave' ? <Leave id={id} s={s} quiet={twin} onStay={onGo} onGo={onQuit} /> : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 short:gap-2">
            <h1 id={id} className="text-h1 font-black text-heading short:text-h2">{s.both.paused}</h1>
            <Button ref={main} size="lg" tabIndex={off} data-pad-main="" data-go="" onClick={onGo} leading={<Play aria-hidden />} className="h-auto min-h-[60px] whitespace-normal">{s.both.resume}</Button>
            <div className="grid grid-cols-2 gap-2">
              {seats.length > 1 && (
                <div role="radiogroup" aria-label={s.both.how} className="contents">
                  {seats.map((one) => (
                    <Pick key={one} on={seat === one} tabIndex={off} role="radio" name={s.both[one]} data-seat={one} onClick={() => onSeat(one)}><SeatSign seat={one} className="h-[40px]" /></Pick>
                  ))}
                </div>
              )}
              <Pick on={ghosts} tabIndex={off} role="switch" name={s.both.ghosts} data-ghosts="" onClick={() => onGhosts(!ghosts)}><GhostSign className="h-[28px]" /></Pick>
              <Button size="lg" variant="quiet" tabIndex={off} data-pad-back="" onClick={onLeave} leading={<House aria-hidden />} className="h-auto min-h-[52px] min-w-0 px-2 whitespace-normal">{s.both.leave}</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
