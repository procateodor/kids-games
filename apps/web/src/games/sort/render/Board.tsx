import { memo, useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { Character, cn } from '@poiana/ui';
import { FRIEND_OF, type Move } from '../engine/types';
import type { SortStrings } from '../strings';
import type { Layout } from './layout';
import { KIND_COLOR, Treat, Wrapped } from './things';
import type { BoardView } from './view';

/*
 * The Baskets' board (D-166), in DOM. Every basket is a real button: it says in words what it holds from the top
 * down, takes a press from a finger, the mouse or the keyboard, and is as wide as its column and as tall as the basket
 * with the room over it, so a child's finger has all of it to land on. The things are small drawings laid over the
 * baskets; React puts them in the page, and the view (view.ts) moves them, by `transform` only. A friend stands behind
 * the basket that has become theirs.
 */

/** What the board draws of a puzzle. A new object after every change; nothing in it changes between two changes. */
export interface BoardSnap {
  puzzle: number;
  /** The baskets from the bottom up, as things' numbers. */
  baskets: number[][];
  kindOf: number[];
  hidden: number[];
  held: number | null;
  /** How many of the held basket's top things are lifted. */
  lifted: number;
  done: boolean[];
  hint: Move | null;
}

export interface BoardProps {
  t: SortStrings;
  snap: BoardSnap;
  layout: Layout | null;
  view: BoardView;
  still: boolean;
  /** The basket the keyboard is on, and whether to show it (only once the keys have been used). */
  cursor: number;
  keys: boolean;
  /** A press was refused at this basket (`n` rises with every refusal). */
  denied: { basket: number; n: number } | null;
  /** A basket's friend was greeted (`n` rises). */
  cheer: { basket: number; n: number } | null;
  /** The basket done a moment ago: its friend celebrates. `after`: in so many seconds its last thing is in (0 with reduced motion), and only then does the basket show it. */
  fresh: { basket: number; after: number } | null;
  /** The basket a dragged run is over (it would be dropped there), or -1. */
  under: number;
  /** Every basket is done: all the friends celebrate. */
  party: boolean;
  /** The baskets take presses (the game is being played). */
  live: boolean;
  keyRef(basket: number, el: HTMLButtonElement | null): void;
  onDown(basket: number, e: PointerEvent<HTMLButtonElement>): void;
  onMove(e: PointerEvent<HTMLButtonElement>): void;
  onUp(e: PointerEvent<HTMLButtonElement>): void;
  onCancel(e: PointerEvent<HTMLButtonElement>): void;
  /** A press that came with no pointer and no key of ours: a screen reader's. */
  onAct(basket: number): void;
  /** A basket took the focus. */
  onFocusBasket(basket: number, e: FocusEvent<HTMLButtonElement>): void;
}

/** A basket's straw, its edge, the darker lip under it and how much its weave shows: light, the night theme's, and high contrast's, dark inside so that every treat stands out in it. */
const STRAW = '[--straw:#f7e6c8] [--straw-edge:#dcb682] [--straw-lip:#b98d55] [--weave:0.3] [--band:0.75] dark:[--straw:#3b3226] dark:[--straw-edge:#8a6c45] dark:[--straw-lip:#221b13]'
  + ' [[data-theme=contrast]_&]:[--straw:#140d04] [[data-theme=contrast]_&]:[--straw-edge:#d9a866] [[data-theme=contrast]_&]:[--straw-lip:#7a5730] [[data-theme=contrast]_&]:[--weave:0.12] [[data-theme=contrast]_&]:[--band:0.25]';

/**
 * The two small animations of the board that are not a thing's way: a thing coming into sight (dealt, or out from under
 * the cloth) grows into its place, and a basket that refused a press has a red edge that fades. They are the game's
 * own, so they are declared here and not in the app's stylesheet.
 */
const KEYFRAMES = '@keyframes cos-treat-in{from{scale:.5;opacity:0}}@keyframes cos-basket-no{from{stroke:var(--color-red-500)}}'
  // a basket takes its friend's colour as its last thing comes down in it, not as that thing sets out
  + '[data-basket] svg *{transition:fill 120ms ease-out var(--after,0s),stroke 120ms ease-out var(--after,0s)}';

/** The weave: straws laid as bricks are, each row half a straw along from the last. On the basket's box of 124 × 378. */
const WEAVE = Array.from({ length: 13 }, (_, row) => {
  const y = 34 + row * 22;
  // (a straw's round ends and the body's taper are both kept inside the edge)
  const left = 15 + row * 0.45;
  const right = 124 - left;
  return Array.from({ length: 5 }, (_, i) => {
    const from = Math.max(left, (row % 2 ? -11 : 6) + i * 34);
    const to = Math.min(right, (row % 2 ? 11 : 28) + i * 34);
    return to - from > 3 ? `M${from} ${y}H${to}` : '';
  }).join('');
}).join('');
const BODY = 'M5 14H119L112 330C111 358 99 372 80 372H44C25 372 13 358 12 330Z';

/**
 * A basket's drawing. The weave is a pale tone on the straw, well under the things that lie before it: it says basket
 * and never competes with what the child sorts.
 */
const Basket = memo(function Basket({ bad }: { bad: boolean }) {
  return (
    <svg viewBox="0 0 124 378" preserveAspectRatio="none" aria-hidden focusable="false" className="absolute inset-0 size-full overflow-visible">
      <g fill="none" stroke="var(--straw-lip)" strokeWidth="7" strokeLinecap="round">
        <path d="M6 40C-12 38-12 66 7 68M118 40C136 38 136 66 117 68" />
      </g>
      <path d={BODY} transform="translate(0 7)" fill="var(--straw-lip)" />
      <path d={BODY} fill="var(--straw)" stroke="var(--straw-edge)" strokeWidth="5" className={cn(bad && 'animate-[cos-basket-no_560ms_ease-out]')} />
      <path d={WEAVE} fill="none" stroke="var(--straw-edge)" strokeWidth="11" strokeLinecap="round" opacity="var(--weave)" />
      <path d="M13 326H111C111 356 99 370 80 370H44C25 370 13 356 13 326Z" fill="var(--straw-edge)" opacity="var(--band)" />
      <path d="M26 346l10-10 10 10 10-10 10 10 10-10 10 10 10-10 6 6" fill="none" stroke="var(--straw)" strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      {/* the rim, a plait: pale stitches on the darker straw */}
      <rect x="-6" y="6" width="136" height="22" rx="11" fill="var(--straw-lip)" />
      <rect x="-6" y="0" width="136" height="22" rx="11" fill="var(--straw-edge)" />
      <path d="M8 16l8-10M26 16l8-10M44 16l8-10M62 16l8-10M80 16l8-10M98 16l8-10M114 16l6-8" stroke="var(--straw)" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
});

/** One thing: its box, and its drawing (the napkin while it is hidden). The view moves it. */
const Piece = memo(function Piece({ id, kind, hidden, size, view, still }: { id: number; kind: number; hidden: boolean; size: number; view: BoardView; still: boolean }) {
  const ref = useCallback((el: HTMLDivElement | null) => view.attach(id, el), [view, id]);
  return (
    <div ref={ref} data-thing={hidden ? 'hidden' : kind} className="pointer-events-none absolute top-0 left-0 will-change-transform" style={{ width: size, height: size, transformOrigin: '50% 88%' }}>
      {hidden ? <Wrapped className="size-full p-[5%]" /> : <Treat kind={kind} className={cn('size-full p-[5%]', !still && 'animate-[cos-treat-in_200ms_ease-out]')} />}
    </div>
  );
});

export function Board({ t, snap, layout, view, still, cursor, keys, denied, cheer, fresh, under, party, live, keyRef, onDown, onMove, onUp, onCancel, onAct, onFocusBasket }: BoardProps) {
  const arts = useRef<Array<HTMLSpanElement | null>>([]);

  // after every draw of React's, every thing is where the puzzle says (a thing already on its way is left on it)
  useLayoutEffect(() => {
    view.sync({ baskets: snap.baskets, held: snap.held, lifted: snap.lifted }, null);
  }, [view, snap, layout]);

  // a refused press: the basket shakes its head (with reduced motion its edge only turns red for a moment, in CSS)
  useEffect(() => {
    if (!denied || still) return;
    const el = arts.current[denied.basket];
    if (!el || typeof el.animate !== 'function') return;
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 280, easing: 'ease-out' });
  }, [denied, still]);

  // a basket done: it gives under its last thing and springs back; the last of them sets off a hop from basket to basket
  useEffect(() => {
    if (fresh === null || still) return;
    const hop = (el: HTMLSpanElement | null, delay: number) => {
      if (!el || typeof el.animate !== 'function') return;
      el.animate([{ transform: 'scale(1)' }, { transform: 'translateY(2%) scale(1.06, 0.95)' }, { transform: 'translateY(-3%) scale(0.97, 1.04)' }, { transform: 'scale(1)' }], { duration: 420, delay, easing: 'ease-out' });
    };
    const first = fresh.after * 1000;
    if (party) arts.current.forEach((el, i) => hop(el, first + Math.abs(i - fresh.basket) * 60)); else hop(arts.current[fresh.basket] ?? null, first);
  }, [fresh, party, still]);

  if (!layout) return null;
  const { cell, basketW, basketH, headroom, reach } = layout;

  const label = (i: number): string => {
    const things = snap.baskets[i]!;
    const n = i + 1;
    if (!things.length) return t.basket.empty(n);
    const kind = snap.kindOf[things[0]!]!;
    if (snap.done[i]) return t.basket.done(n, t.kind(kind, things.length), t.friend(kind));
    const hidden = snap.hidden[i]!;
    const top = things.slice(hidden).reverse().map((id) => t.kindName(snap.kindOf[id]!));
    return `${snap.held === i ? `${t.basket.lifted} ` : ''}${t.basket.holds(n, top, hidden)}`;
  };

  // (Space on a focused key presses it when the key comes up: our own key handler has acted already)
  const keyUp = (e: KeyboardEvent<HTMLButtonElement>) => { if (e.key === ' ') e.preventDefault(); };
  const click = (i: number) => (e: MouseEvent<HTMLButtonElement>) => { if (e.detail === 0) onAct(i); };
  const friendSize = Math.round(Math.min(basketW * 1.02, headroom * 1.08));
  /** The things still under their napkins: the lowest of a basket. */
  const covered = new Set(snap.baskets.flatMap((things, b) => things.slice(0, snap.hidden[b])));

  return (
    <div data-board role="group" aria-label={t.basket.board} className={cn('absolute inset-0', STRAW)}>
      <style>{KEYFRAMES}</style>
      {/* the friends first: each stands behind the rim of the basket that is theirs */}
      {snap.baskets.map((things, i) => {
        if (!snap.done[i]) return null;
        const b = layout.baskets[i]!;
        const kind = snap.kindOf[things[0]!]!;
        const glad = party || fresh?.basket === i;
        const after = fresh?.basket === i ? fresh.after : 0;
        return (
          <motion.div key={`${snap.puzzle}-${i}`} data-friend={FRIEND_OF[kind]} className="pointer-events-none absolute"
            style={{ left: b.x + (basketW - friendSize) / 2, top: b.y - friendSize * 0.86, width: friendSize, height: friendSize, transformOrigin: '50% 100%' }}
            initial={still ? { opacity: 0 } : { scale: 0, y: friendSize * 0.4 }} animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={still ? { duration: 0.15 } : { type: 'spring', stiffness: 420, damping: 19, delay: after }}>
            <Character who={FRIEND_OF[kind]!} pose={glad ? 'celebrate' : 'cheer'} size={friendSize} motion={glad && !still} shadow={false}
              react={cheer?.basket === i ? cheer.n : 0} />
          </motion.div>
        );
      })}

      {snap.baskets.map((things, i) => {
        const b = layout.baskets[i]!;
        const done = snap.done[i]!;
        const kind = done ? snap.kindOf[things[0]!]! : -1;
        const bad = denied?.basket === i;
        const hinted = snap.hint ? (snap.hint.from === i ? 1 : snap.hint.to === i ? 2 : 0) : 0;
        const paint = (done ? { '--straw-edge': KIND_COLOR[kind], '--straw-lip': KIND_COLOR[kind], '--after': `${fresh?.basket === i ? fresh.after : 0}s` } : {}) as CSSProperties;
        return (
          <button key={i} type="button" ref={(el) => keyRef(i, el)} data-basket={i} data-done={done || undefined} data-held={snap.held === i || undefined}
            aria-label={label(i)} aria-pressed={snap.held === i} tabIndex={i === cursor ? 0 : -1} aria-disabled={!live || undefined}
            className="absolute touch-none rounded-3xl"
            style={{ left: b.x - reach, top: b.y - headroom, width: basketW + 2 * reach, height: headroom + basketH + cell * 0.12 }}
            onPointerDown={(e) => onDown(i, e)} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel}
            onClick={click(i)} onKeyUp={keyUp} onFocus={(e) => onFocusBasket(i, e)} onContextMenu={(e) => e.preventDefault()}>
            <span ref={(el) => { arts.current[i] = el; }} data-under={under === i || undefined}
              className={cn('absolute block origin-bottom', !still && 'transition-[scale] duration-150', under === i && 'scale-[1.05]')}
              style={{ left: reach, top: headroom, width: basketW, height: basketH, ...paint }}>
              {/* a run held over it: this is the basket it would go into */}
              {under === i && <span className="absolute -inset-[6px] rounded-[22%] border-4 border-brand-500 dark:border-brand-300" />}
              {/* the basket: two small handles, its woven body, a braided foot, and the rim over them */}
              <Basket key={bad ? `bad-${denied.n}` : 'ok'} bad={bad} />
              {done && (
                <span className="absolute -top-[2%] -right-[9%] grid aspect-square w-[34%] max-w-8 place-items-center rounded-full border-[3px] border-(--straw-edge) bg-card text-heading [&_svg]:size-[64%] [&_svg]:stroke-[4]"
                  style={still ? undefined : { animation: 'cos-treat-in 160ms ease-out var(--after) backwards' }}>
                  <Check aria-hidden />
                </span>
              )}
              {/* a hint: this basket first, that one second */}
              {hinted > 0 && (
                <span data-hint={hinted} className={cn('absolute -inset-[5px] rounded-[22%] border-4 border-dashed border-gold-500', !still && 'animate-pulse')}>
                  <span className="absolute -top-3 left-1/2 grid size-7 -translate-x-1/2 place-items-center rounded-full bg-gold-500 text-small font-black text-gold-800">{hinted}</span>
                </span>
              )}
              {/* where the keyboard is */}
              {keys && cursor === i && <span data-cursor className="absolute inset-x-[14%] -bottom-[11px] h-[5px] rounded-full bg-brand-600 dark:bg-brand-300" />}
            </span>
          </button>
        );
      })}

      {/* the things, each always in the same place of one list: a thing that changes its basket is the same drawing on
          its way there (in a list for each basket it would leave the page and come back, growing into sight again) */}
      <div className="pointer-events-none absolute inset-0 isolate">
        {snap.baskets.flat().sort((a, b) => a - b).map((id) => (
          <Piece key={`${snap.puzzle}-${id}`} id={id} kind={snap.kindOf[id]!} hidden={covered.has(id)} size={cell} view={view} still={still} />
        ))}
      </div>
    </div>
  );
}
