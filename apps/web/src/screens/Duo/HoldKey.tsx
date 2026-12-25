import { useEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { Pointer } from 'lucide-react';
import { useStrayPress } from '@/games/kit/strayPress';
import { INK, KEY_PAINT } from './lily';
import { PlayerFace } from './Face';
import type { Side } from './match';
import type { Who } from './store';

/** Held this long, a finger means it. */
export const HOLD_MS = 480;
/** The ring is full and the finger still there: it begins by itself after this. */
const LET_GO_MS = 450;
/** A second tap this soon after the first means it as well. */
const AGAIN_MS = 2500;
/** Taps no farther apart than this are one hand that has not stopped. */
const STREAK_MS = 800;
/** So long after the key has come up, whoever still taps means it: nobody is left tapping at a key that never answers. */
const PATIENCE_MS = 4000;
/** Nothing begins this soon after the key has come up. */
const SETTLE_MS = 450;

const R = 58;
const ROUND = 2 * Math.PI * R;

/**
 * The key that starts a turn: the friend whose turn it is. A finger holds it for half a second while the ring round it
 * fills, or taps it twice. A stray tap, the last of the game before or a hand put down, only makes the friend wink. A
 * mouse, a keyboard, a controller and a screen reader press it once; what they were still pressing in the game before
 * does not count (kit/strayPress.ts).
 */
export function HoldKey({ side, who, label, still, lastTap, onHold, onStart }: { side: Side; who: Who; label: string; still: boolean; /** When the page was last touched before the key came up. */ lastTap: RefObject<number>; /** A finger lands: a gesture, for the sound. */ onHold(): void; onStart(): void }) {
  const [held, setHeld] = useState<'no' | 'yes' | 'full'>('no');
  const [winks, setWinks] = useState(0);
  const key = useRef<HTMLButtonElement>(null);
  const dropStray = useStrayPress(true);
  const state = useRef({ shown: 0, landed: -Infinity, tapping: false, timer: 0, tapped: -Infinity, finger: false, done: false });
  useEffect(() => {
    const now = state.current;
    now.shown = performance.now();
    now.landed = lastTap.current;
    key.current?.focus({ preventScroll: true });
    // (whoever was tapping as the key came up, and has not stopped, still plays the turn before)
    const landed = () => {
      const at = performance.now();
      now.tapping = at - now.landed < STREAK_MS ? now.tapping || now.landed < now.shown : at - now.shown < SETTLE_MS;
      now.landed = at;
    };
    window.addEventListener('pointerdown', landed, true);
    return () => { window.clearTimeout(now.timer); window.removeEventListener('pointerdown', landed, true); };
  }, [lastTap]);
  const start = () => {
    const now = state.current;
    if (now.done) return;
    now.done = true;
    window.clearTimeout(now.timer);
    onStart();
  };
  const early = () => Math.max(0, SETTLE_MS - (performance.now() - state.current.shown));
  const down = (e: PointerEvent) => {
    const now = state.current;
    now.finger = e.pointerType !== 'mouse';
    onHold();
    if (!now.finger || now.done) return;
    setHeld('yes');
    window.clearTimeout(now.timer);
    now.timer = window.setTimeout(() => {
      setHeld('full');
      // (it begins as the finger lifts, which is when a phone lets a page's sound begin)
      now.timer = window.setTimeout(start, LET_GO_MS);
      // (a finger that was there before the key had settled holds that much longer, and is not left waiting for ever)
    }, HOLD_MS + early());
  };
  const up = () => {
    if (held === 'full') { start(); return; }
    window.clearTimeout(state.current.timer);
    setHeld('no');
  };
  const click = (e: MouseEvent) => {
    const now = state.current;
    if (now.done || early()) return;
    const finger = now.finger && e.detail > 0;
    now.finger = false;
    if (!finger) { start(); return; }
    if (now.tapping && performance.now() - now.shown < PATIENCE_MS) { setWinks((n) => n + 1); return; }
    if (performance.now() - now.tapped < AGAIN_MS) { start(); return; }
    now.tapped = performance.now();
    setWinks((n) => n + 1);
  };
  return (
    <span className="relative grid place-items-center" onClickCapture={dropStray}>
      <button ref={key} type="button" data-hold={held} data-pad-main="" aria-label={label}
        onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={up} onClick={click}
        onContextMenu={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.repeat) e.preventDefault(); }}
        style={KEY_PAINT[side]}
        className="pressable face-primary relative grid size-[clamp(104px,19svh,148px)] touch-none place-items-center rounded-full select-none [-webkit-touch-callout:none]">
        <svg aria-hidden viewBox="0 0 128 128" className="absolute inset-0 size-full -rotate-90">
          <circle cx="64" cy="64" r={R} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="8" />
          <circle cx="64" cy="64" r={R} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeDasharray={ROUND}
            style={{ strokeDashoffset: held === 'no' ? ROUND : 0, opacity: held === 'no' ? 0 : 1, transition: held === 'yes' ? `stroke-dashoffset ${HOLD_MS}ms linear` : 'opacity .15s' }} />
        </svg>
        <span className="grid size-[76%] place-items-center rounded-full bg-white" style={{ background: INK[side].pale }}>
          <span className="grid size-full place-items-center [&_svg]:size-[88%]">
            <PlayerFace who={who} size={96} head still={still} expression={held === 'no' ? (winks ? 'wink' : 'happy') : 'excited'} react={winks + (held === 'full' ? 1 : 0)} />
          </span>
        </span>
        {held === 'no' && (
          <span aria-hidden className="absolute -right-1 -bottom-1 grid size-[44px] place-items-center rounded-full bg-card text-heading shadow-[0_2px_0_var(--card-edge)] pointer-fine:hidden">
            <Pointer className="size-[24px] fill-card stroke-[2.5]" style={still ? undefined : { animation: 'duo-press 1.8s ease-in-out infinite' }} />
          </span>
        )}
      </button>
    </span>
  );
}
