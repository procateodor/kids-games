import { useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@poiana/ui';
import { HAND, type Way } from '../firstKeys';
import { useBack } from '../run';
import { Held, type Key } from './held';
import type { Shot } from './now';
import { copy } from './reel';

/** The last picture stands for a moment before it begins again. */
const REST_MS = 800;
/** ... and goes over into the first one softly. */
const FADE_MS = 200;

/** The size a small film is laid out in before it is drawn small: a board of a few centimetres has no room for its things. */
const MINI = { w: 280, h: 190 };

/**
 * A film of the place where the child lost (D-274): the game's own picture, played by the friend, and the keys he presses
 * under it. `mini`: the small one on the card, without keys. It goes round `rounds` times and rests on its first picture; with
 * motion off it rests from the start and moves only where the child asked for it (`rounds` is then what was asked).
 */
export function Film({ shot, still, rounds, mini = false, onPress, className }: { shot: Shot; still: boolean; rounds: number; mini?: boolean; onPress?: (down: readonly Key[]) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ended = useRef<HTMLCanvasElement>(null);
  const hand = useRef<SVGSVGElement>(null);
  const press = useRef(onPress);
  useEffect(() => { press.current = onPress; });
  const back = useBack();
  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return undefined;
    const { film, from, ms: length } = shot;
    let picture: ReturnType<typeof film.picture>;
    try { picture = film.picture(cv, el, still); } catch { return undefined; }
    // each round has a picture of its own: a game's eye remembers how far it has looked, and would stay at the round's end until the friend is there again
    let next = picture;
    let s = copy(from);
    let play = film.player();
    let t = 0;
    let owed = 0;
    let last = 0;
    let rest = 0;
    let round = 0;
    let raf = 0;
    let down: readonly Key[] = [];
    const held = new Held(film.touch);
    const show = (next: readonly Key[]) => {
      if (next.join() === down.join()) return;
      down = next;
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
    /** The round's last picture lies over the next one's first and goes. */
    const over = () => {
      const old = ended.current;
      const pen = still ? null : old?.getContext('2d');
      if (!old || !pen || !cv.width || !cv.height) return;
      old.width = cv.width;
      old.height = cv.height;
      old.style.cssText = cv.style.cssText;
      pen.drawImage(cv, 0, 0);
      old.animate?.([{ opacity: 1 }, { opacity: 0 }], FADE_MS);
      hand.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], FADE_MS);
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(100, now - last) : 0;
      last = now;
      if (rest > 0) {
        rest -= dt;
        show(held.see(null, dt));
        if (rest <= 0) { over(); picture = next; s = copy(from); size(); play = film.player(); t = owed = 0; }
      } else {
        owed += dt;
        let step = film.stepMs(s);
        while (owed >= step && film.live(s)) {
          owed -= step;
          t += step;
          picture.before?.(s);
          const did = play(s);
          show(held.see(did.press, step));
          if (did.events.length) picture.heard?.(did.events, s, now);
          step = film.stepMs(s);
        }
        if (t >= length || !film.live(s)) {
          round += 1;
          if (round >= rounds) { cancelAnimationFrame(raf); raf = 0; show(held.rest()); if (hand.current) hand.current.style.opacity = '0'; return; }
          rest = REST_MS;
          next = film.picture(cv, el, still);
        }
      }
      picture.draw(s, film.live(s) ? Math.min(1, owed / film.stepMs(s)) : 1, now);
      const at = film.touch === 'board' ? picture.hand?.(s, down.length > 0) : null;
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
    <div ref={box} aria-hidden data-film="" className={cn('relative bg-background', className)}>
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
        <canvas ref={canvas} className="absolute top-0 left-0 origin-top-left" />
        <canvas ref={ended} className="absolute top-0 left-0 origin-top-left opacity-0" />
      </div>
      {/* (over the frame: what a finger moves lies along the lower edge in most games, and half the hand was cut off there) */}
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

const TURN: Record<Key, string> = { up: '', right: 'rotate-90', down: 'rotate-180', left: '-rotate-90' };
const SLIDE: Record<Key, string> = { up: '-translate-y-3', right: 'translate-x-3', down: 'translate-y-3', left: '-translate-x-3' };

/** The keys the friend presses, in a row: one pressed now goes down and takes colour; for a finger a hand lies on it, and slides where the game is played by sliding. */
export function Pressed({ ways, down, touch }: { ways: readonly Way[]; down: readonly Key[]; touch: 'swipe' | 'hold' | 'tap' | 'board' | null }) {
  return (
    <div aria-hidden data-pressed={down.join(' ')} className="flex justify-center gap-3 short:gap-2">
      {ways.map((w) => {
        const to = w as Key;
        const on = down.includes(to);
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
export function usePressed(): [readonly Key[], (down: readonly Key[]) => void] {
  return useState<readonly Key[]>([]);
}
