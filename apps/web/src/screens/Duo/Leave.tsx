import { useEffect, useRef, useState } from 'react';
import { Button, cn } from '@poiana/ui';
import type { DuoStrings } from './strings';

/** „Vă opriți aici?”: asked wherever a match could be left, for the match is of them both. */
export function Leave({ id, s, quiet, onStay, onGo }: { id: string; s: DuoStrings; /** The same question a second time, for the child across: the keyboard passes it by. */ quiet?: boolean; onStay(): void; onGo(): void }) {
  const stay = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (!quiet) stay.current?.focus({ preventScroll: true }); }, [quiet]);
  const off = quiet ? -1 : undefined;
  return (
    <div className="mx-auto grid w-full max-w-sm grid-cols-[minmax(0,1fr)] gap-3">
      <h1 id={id} className="text-h1 font-black text-balance text-heading short:text-h2">{s.leave.title}</h1>
      <Button ref={stay} size="lg" tabIndex={off} data-pad-back="" onClick={onStay} className="h-auto min-h-[56px] whitespace-normal">{s.leave.stay}</Button>
      <Button size="lg" variant="ghost" tabIndex={off} data-quit="" onClick={onGo} className="h-auto min-h-[48px] whitespace-normal">{s.leave.go}</Button>
    </div>
  );
}

/** The same over a game: it waits, paused, under the question, and hears none of its keys meanwhile. */
export function LeaveTurn({ s, still, onStay, onGo }: { s: DuoStrings; still: boolean; onStay(): void; onGo(): void }) {
  const stay = useRef(onStay);
  // (as the question comes: its own key takes the focus right after)
  const [before] = useState(() => document.activeElement);
  useEffect(() => { stay.current = onStay; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); stay.current(); }
    };
    window.addEventListener('keydown', key, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      // (back to the key of the pause menu it came from, once the game may be reached again)
      window.setTimeout(() => { if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true }); }, 0);
    };
  }, [before]);
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="duo-leave" data-slot="duo-leave" className="duo-pond absolute inset-0 z-40 grid place-items-center overflow-y-auto bg-black/60 p-4">
      <div className={cn('w-full max-w-md rounded-[min(var(--radius-3xl),32px)] bg-card p-5 text-center', !still && 'animate-pop')}><Leave id="duo-leave" s={s} onStay={onStay} onGo={onGo} /></div>
    </div>
  );
}
