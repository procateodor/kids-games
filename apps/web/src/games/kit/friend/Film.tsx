import { useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@poiana/ui';
import { HAND, type Way } from '../firstKeys';
import { useBack } from '../run';
import type { Shot } from './now';
import { copy } from './reel';

/** A press shorter than this is shown as long as this, or nobody sees it. */
const SEEN_MS = 280;
/** The last picture stands for a moment before it begins again. */
const REST_MS = 800;

/** The size a small film is laid out in before it is drawn small: a board of a few centimetres has no room for its things. */
const MINI = { w: 280, h: 190 };

/**
 * A film of the place where the child lost (D-274): the game's own picture, played by the friend, and the keys he presses
 * under it. `mini`: the small one on the card, without keys. It goes round `rounds` times and rests on its first picture; with
 * motion off it rests from the start and moves only where the child asked for it (`rounds` is then what was asked).
 */
export function Film({ shot, still, rounds, mini = false, onPress, className }: { shot: Shot; still: boolean; rounds: number; mini?: boolean; onPress?: (way: Way | null) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hand = useRef<SVGSVGElement>(null);
  const press = useRef(onPress);
  useEffect(() => { press.current = onPress; });
  const back = useBack();
  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return undefined;
    let picture: ReturnType<Shot['film']['picture']>;
    try { picture = shot.film.picture(cv, el, still); } catch { return undefined; }
    const { film, from, ms: length } = shot;
    let s = copy(from);
    let play = film.player();
    let t = 0;
    let owed = 0;
    let last = 0;
    let rest = 0;
    let round = 0;
    let raf = 0;
    let way: Way | null = null;
    let shownAt = -1e9;
    const show = (next: Way | null, now: number) => {
      if (next === way || (next === null && now - shownAt < SEEN_MS)) return;
      if (next) shownAt = now;
      way = next;
      press.current?.(next);
    };
    const size = () => {
      const w = mini ? MINI.w : el.clientWidth;
      const h = mini ? MINI.h : el.clientHeight;
      if (!w || !h) return;
      picture.resize(w, h, mini ? 1 : Math.min(2, window.devicePixelRatio || 1));
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      if (mini) cv.style.transform = `scale(${el.clientWidth / w})`;
      picture.draw(s, 1, performance.now());
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      let pressed: Way | null = null;
      if (rest > 0) {
        rest -= dt;
        if (rest <= 0) { s = copy(from); play = film.player(); t = owed = 0; }
      } else {
        owed += dt;
        let step = film.stepMs(s);
        while (owed >= step && film.live(s)) {
          owed -= step;
          t += step;
          picture.before?.(s);
          const did = play(s);
          pressed = did.press ?? pressed;
          if (did.events.length) picture.heard?.(did.events, s, now);
          step = film.stepMs(s);
        }
        if (t >= length || !film.live(s)) {
          round += 1;
          if (round >= rounds) { cancelAnimationFrame(raf); raf = 0; show(null, now + SEEN_MS); if (hand.current) hand.current.style.opacity = '0'; return; }
          rest = REST_MS;
        }
      }
      show(pressed, now);
      picture.draw(s, film.live(s) ? Math.min(1, owed / film.stepMs(s)) : 1, now);
      const at = film.touch === 'board' ? picture.hand?.(s, way) : null;
      if (hand.current) {
        hand.current.style.opacity = at ? '1' : '0';
        if (at) hand.current.style.transform = `translate(${at.x - (at.down ? 19 : 17)}px, ${at.y - (at.down ? 4 : -2)}px) scale(${at.down ? 0.9 : 1})`;
      }
    };
    size();
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(size);
    watch?.observe(el);
    if (rounds > 0) raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); watch?.disconnect(); };
  }, [shot, still, rounds, mini, back]);
  return (
    <div ref={box} aria-hidden data-film="" className={cn('relative overflow-hidden bg-background', className)}>
      <canvas ref={canvas} className="absolute top-0 left-0 origin-top-left" />
      {!mini && shot.film.touch === 'board' && <Hand ref={hand} className="absolute top-0 left-0 size-12 opacity-0" />}
    </div>
  );
}

/** The hand that shows the way in every game (kit/firstKeys.ts), its fingertip at (18, 3) of 48. */
export function Hand({ ref, className, style }: { ref?: RefObject<SVGSVGElement | null>; className?: string; style?: React.CSSProperties }) {
  return (
    <svg ref={ref} viewBox="0 0 48 52" aria-hidden className={cn('pointer-events-none max-w-none shrink-0 overflow-visible', className)} style={style}>
      <path d={HAND} fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
      <path d={HAND} transform="translate(0 2.5)" fill="#c98f00" />
      <path d={HAND} fill="#ffb900" />
    </svg>
  );
}

const TURN: Record<Exclude<Way, 'both'>, string> = { up: '', right: 'rotate-90', down: 'rotate-180', left: '-rotate-90' };
const SLIDE: Record<Exclude<Way, 'both'>, string> = { up: '-translate-y-3', right: 'translate-x-3', down: 'translate-y-3', left: '-translate-x-3' };

/** The keys the friend presses, in a row: the one pressed now goes down and takes colour; for a finger a hand lies on it, and slides where the game is played by sliding. */
export function Pressed({ ways, way, touch }: { ways: readonly Way[]; way: Way | null; touch: 'swipe' | 'hold' | 'tap' | 'board' | null }) {
  return (
    <div aria-hidden data-pressed={way ?? ''} className="flex justify-center gap-3 short:gap-2">
      {ways.map((w) => {
        const on = way === w || (way === 'both' && w !== 'up' && w !== 'down');
        const to = w as Exclude<Way, 'both'>;
        return (
          <span key={w} className={cn('relative grid size-12 place-items-center border-2 transition-[background-color,translate,box-shadow] duration-75 short:size-10', touch ? 'rounded-full' : 'rounded-xl',
            on ? 'translate-y-[3px] border-blue-700 bg-blue-500 text-white' : 'border-border bg-card text-muted-foreground shadow-[0_3px_0_var(--border)]')}>
            <svg viewBox="0 0 24 24" className={cn('size-6 fill-current stroke-current', TURN[to])}><path d="M12 6l7.5 10.5h-15z" strokeWidth="2.5" strokeLinejoin="round" /></svg>
            {touch && <Hand className={cn('absolute top-5 left-4 size-9 transition-[opacity,translate] duration-150', on ? 'opacity-100' : 'opacity-0', on && touch === 'swipe' && SLIDE[to])} />}
          </span>
        );
      })}
    </div>
  );
}

/** What is pressed in a film now, for `Pressed`. */
export function usePressed(): [Way | null, (way: Way | null) => void] {
  return useState<Way | null>(null);
}
