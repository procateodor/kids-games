import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@poiana/ui';
import { useStrayPress } from '@/games/kit/strayPress';
import { PlayerFace } from '../Face';
import { KEY_PAINT } from '../lily';
import type { Side } from '../match';
import type { Who } from '../store';

/** How far past the key a finger may lift. */
const EDGE = 12;
/** What a browser, or the app's own helpers (app/press.ts, kit/guards.ts), makes of a finger comes within this after it. */
const CLICK_MS = 500;
/** A child presses twice, to be sure: only later than this does a press take it back. */
const SURE_MS = 900;

/**
 * „Ești gata?”: the child's own friend as a key. It is the child who lifts a finger off it that has pressed, however long
 * it lay there, however far it slid on the key, and whatever other fingers do: with four hands on the glass a browser
 * makes no click of most of these. A mouse, a keyboard, a controller and a screen reader press it by a click, as any key.
 */
export function ReadyKey({ side, who, name, on, both, still, onReady }: { side: Side; who: Who; name: string; on: boolean; /** The other is ready too: they are off. */ both: boolean; still: boolean; onReady(on: boolean): void }) {
  const dropStray = useStrayPress(true);
  const down = useRef(new Set<number>());
  const lifted = useRef(-Infinity);
  const said = useRef(-Infinity);
  const press = () => {
    const now = performance.now();
    if (both || (on && now - said.current < SURE_MS)) return;
    if (!on) said.current = now;
    onReady(!on);
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    if (!down.current.delete(e.pointerId)) return;
    lifted.current = performance.now();
    const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect();
    if (e.clientX < left - EDGE || e.clientX > right + EDGE || e.clientY < top - EDGE || e.clientY > bottom + EDGE) return;
    dropStray(e);
    if (!e.isPropagationStopped()) press();
  };
  const click = (e: MouseEvent) => {
    // (a finger's own click: it has pressed already, as it lifted)
    if (e.detail > 0 && performance.now() - lifted.current < CLICK_MS) return;
    dropStray(e);
    if (!e.isPropagationStopped()) press();
  };
  return (
    <button type="button" aria-pressed={on} aria-label={name} data-ready={side} data-pad-main={side === 'left' ? '' : undefined} style={KEY_PAINT[side]}
      onPointerDown={(e) => { if (e.pointerType !== 'mouse') down.current.add(e.pointerId); }} onPointerUp={up} onPointerCancel={(e) => { down.current.delete(e.pointerId); }} onClick={click} onContextMenu={(e) => e.preventDefault()}
      className={cn('pressable relative grid size-[clamp(104px,19svh,148px)] touch-none place-items-center rounded-full select-none [-webkit-touch-callout:none]', !still && 'animate-pop')}>
      <span className="grid size-[76%] place-items-center rounded-full bg-white [&_svg]:size-[88%]"><PlayerFace who={who} size={96} head still={still} expression={on ? 'excited' : 'happy'} react={on ? 1 : 0} /></span>
      {on && <span aria-hidden className={cn('absolute -right-1 -bottom-1 grid size-[44px] place-items-center rounded-full bg-green-600 text-white shadow-[0_2px_0_var(--card-edge)]', !still && 'animate-pop')}><Check className="size-[26px] stroke-[4]" /></span>}
    </button>
  );
}
