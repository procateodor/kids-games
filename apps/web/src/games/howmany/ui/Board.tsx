import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { Check } from 'lucide-react';
import { Character, cn, type CharacterId, type Pose } from '@poiana/ui';
import { Fingers, wobbled } from '../../kit/fingers';
import { SayAgain } from '@/platform/audio/SayAgain';
import type { Voice } from '../../kit/voice';
import { cardsOpen, current, have, shook } from '../engine/game';
import type { GameState, Group, Task } from '../engine/types';
import type { HowManyStrings } from '../strings';
import { Arrow, BasketArt, Dots, Hand, NumberFace, ThingArt, boxedDots, faceSize } from './art';
import { GAP, RISE, STAIRS, TOUCH, halves, inset, spots, type Box, type Spot } from './layout';
import { Cloth, Feast, Flyer, Hop, Peg, Sparks, Yard, lineAt, type At, type Flight, type Line } from './life';

/**
 * The table of How Many? (D-202), in the page's own elements: everything a child can touch is a real button, so a
 * finger, a pen, a mouse, a keyboard, a gamepad and a screen reader all meet the same thing. It is drawn from the
 * run's state as it stands and keeps nothing of its own but a drag in progress.
 *
 * Three parts: the host with the short line that asks (for a grown-up to read aloud), the picture of the task, and
 * under it what answers (number cards, the basket and the green key, or the count so far). Upright they stand one
 * under another; on a phone held sideways the picture is on the left and the rest on the right. The picture measures
 * its own box and lays its things out for it, so nothing that is touched is ever smaller than it has room to be, and
 * no two things touch.
 *
 * A wrong try is never shamed: what was touched wobbles and steps back, the game counts aloud or pairs things with
 * dots, and the child tries again. Nothing moves by itself while a child is counting; what is touched answers
 * (ui/life.tsx): a thing counted jumps, one put somewhere flies there, one let go over nothing goes home.
 */

export interface BoardActions {
  thing(i: number): void;
  card(i: number): void;
  side(i: number): void;
  put(i: number): void;
  back(): void;
  add(): void;
  done(): void;
}

export interface BoardProps {
  s: GameState;
  t: HowManyStrings;
  /** The chapter: its cloth has its colour. */
  unit: number;
  host: CharacterId;
  /** What says the friend's line aloud, where it can. */
  voice: Voice;
  /** Rises with every cheer: the host hops. */
  cheers: number;
  /** Reduced motion: nothing pops, wobbles or slides. */
  still: boolean;
  /** Not being played now (the countdown, a pause, the result): nothing takes a press or the focus, nothing moves. */
  idle: boolean;
  /** The last task is done and the result is on its way: the friend who asked is glad in the middle of the table. */
  feast: boolean;
  /** The focus is moved with the arrows or a gamepad: the key in focus wears a ring. */
  byKeys: boolean;
  on: BoardActions;
}

/** The ring round the key in focus while the arrows or a gamepad move it (a shadow: the app keeps outlines for Tab). */
const RING = 'group-data-[keys]/table:focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]';
const KEY = cn('cursor-pointer touch-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring', RING);
const SLIDE = 'transition-[left,top,width,height,opacity] duration-500 ease-out';

/** The box an element has on the page (320 × 260 where the page is not laid out, as in a test). */
function useBox(shape: string): [RefObject<HTMLDivElement | null>, { w: number; h: number }] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 320, h: 260 });
  const read = () => {
    const el = ref.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (w > 0 && h > 0) setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
  };
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
    // (the element stays for the board's whole life)
  }, []);
  // a task of another shape gives the picture another room (two groups take the whole table): it is measured before it is painted
  useLayoutEffect(read, [shape]);
  return [ref, box];
}

const place = (zone: Box, p: Spot): CSSProperties => ({ left: zone.x + p.x - p.size / 2, top: zone.y + p.y - p.size / 2, width: p.size, height: p.size });
const rect = (b: Box): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h });

/** The number a thing was given: green where the child counted it, blue where the game counts aloud. */
function Mark({ n, told = false, small = false }: { n: number; told?: boolean; small?: boolean }) {
  return (
    <span data-mark={n} className={cn('pointer-events-none absolute z-10 grid place-items-center rounded-full font-heading leading-none font-black text-white tabular-nums',
      small ? 'top-1/2 left-1/2 h-4.5 min-w-4.5 -translate-1/2 px-0.5 text-[calc(var(--text-xs)*11/12)]' : '-top-1 -right-1 h-7 min-w-7 px-1 text-base [@media(min-width:700px)_and_(min-height:900px)]:h-10 [@media(min-width:700px)_and_(min-height:900px)]:min-w-10 [@media(min-width:700px)_and_(min-height:900px)]:text-xl',
      told ? 'bg-blue-600 shadow-[0_2px_0_var(--color-blue-800)]' : 'bg-green-600 shadow-[0_2px_0_var(--color-green-800)]')}>
      {n}
    </span>
  );
}

/** The hand on the thing to touch next. It nods while the task waits, and stands still otherwise. */
function Pointer({ move }: { move: boolean }) {
  return <Hand className={cn('absolute -right-1 -bottom-3 z-20 size-9 -rotate-12', move && 'animate-nod')} />;
}

/** A group's things as pictures (not to touch), each with the number the game has counted it by. */
function Laid({ g, zone, at, t, still, told = 0, from = 0, pop, glad = false, slide = false }: { g: Group; zone: Box; at: readonly Spot[]; t: HowManyStrings; still: boolean; told?: number; from?: number; pop: boolean; /** The right answer was given: the things hop once, one after another, as they are counted. */ glad?: boolean; slide?: boolean }) {
  return (
    <>
      {at.map((p, i) => (
        <span key={i} role="img" aria-label={t.thing(g.what)} data-seen style={{ ...place(zone, p), animationDelay: pop ? `${Math.min(i, 12) * 35}ms` : glad ? `${Math.min(from + i, 12) * 45}ms` : undefined }}
          className={cn('absolute grid place-items-center', slide && SLIDE, pop && 'animate-pop', glad && 'animate-nod [animation-duration:420ms] [animation-iteration-count:1]')}>
          <Hop n={from + i < told ? 1 : 0} still={still}><ThingArt what={g.what} tint={g.tints[i]} size={g.sizes[i]} /></Hop>
          {from + i < told && <Mark n={from + i + 1} told small={p.size < 44} />}
        </span>
      ))}
    </>
  );
}

/** A box of ten (or two): two rows of five places, filled from the upper left. */
function Boxes({ boxes, n, what, cell, told = 0, want = -1, free = false, flying }: { boxes: number; n: number; what: number; cell: number; told?: number; want?: number; /** It is the empty places that are counted aloud. */ free?: boolean; /** The places things are still on their way to. */ flying?: ReadonlySet<string> }) {
  return (
    <span className="flex flex-col gap-2">
      {Array.from({ length: boxes }, (_, b) => (
        <span key={b} data-box={b} className="grid grid-cols-5 gap-1 rounded-xl border-b-4 border-[#A8702F] bg-[#D9A066] p-1.5">
          {Array.from({ length: 10 }, (_, k) => {
            const i = b * 10 + k;
            const full = i < n;
            return (
              // (a place the card asks for is ringed once the box is paired with its dots; a thing past them stands out)
              <span key={k} data-cell={full ? 'full' : 'empty'} style={{ width: cell, height: cell }}
                className={cn('relative grid place-items-center rounded-md bg-[#F6E6C8]', want >= 0 && i < want && !full && 'outline-2 -outline-offset-4 outline-blue-500 outline-dashed',
                  want >= 0 && full && i >= want && 'bg-[#FFD0A8] outline-2 -outline-offset-2 outline-orange-500')}>
                {full && !flying?.has(`cell-${i}`) && <ThingArt what={what} />}
                {full && !free && i < told && <Mark n={i + 1} told small />}
                {!full && free && i - n < told && <Mark n={i - n + 1} told small />}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/** How much larger than on a phone things may be drawn in a room `w` by `h`: a tablet's room is filled, not left bare round small things. */
const grown = (w: number, h: number): number => Math.max(1, Math.min(1.8, Math.min(w, h) / 380));
/** A few things are drawn larger than many: the youngest count to three on a cloth with room for twenty. */
const few = (n: number): number => (n < 3 ? 1.45 : n < 5 ? 1.25 : 1);

/** How large a place of the box of ten may be in a room `w` by `h`. */
const cellFor = (w: number, h: number, boxes: number): number => Math.max(12, Math.min(56 * grown(w, h), Math.floor(w / 5 - 6), Math.floor((h - (boxes - 1) * 8) / (2 * boxes) - 8)));

/** The steps of the level that climbs them (ui/layout.ts `stairs`), under the things: each taller by one than the one before. */
function Stairs({ from, zone }: { from: Spot; zone: Box }) {
  const { size } = from;
  const foot = from.y + size * (0.5 + RISE);
  return Array.from({ length: STAIRS }, (_, i) => {
    const tall = size * RISE * (i + 1);
    return <span key={i} aria-hidden className="absolute rounded-lg border-t-[6px] border-[#E8B878] bg-[#C98A4B]" style={{ left: zone.x + from.x - size / 2 - GAP / 2 + i * (size + GAP), top: zone.y + foot - tall, width: size + GAP, height: tall }} />;
  });
}

interface SceneProps extends Pick<BoardProps, 's' | 't' | 'unit' | 'still' | 'idle' | 'on'> {
  task: Task;
  w: number;
  h: number;
  drag: Drag;
}

/** A drag in progress, and the handlers a thing and the basket take for it. */
interface Drag {
  /** The thing in the hand (its number), or null; and the places things are flying to (`pool-3`, `slot-0`, `cell-7`). */
  ghost: number | null;
  flying: ReadonlySet<string>;
  basket: RefObject<HTMLButtonElement | null>;
  thing(i: number): { onPointerDown(e: PointerEvent<HTMLButtonElement>): void; onPointerMove(e: PointerEvent<HTMLButtonElement>): void; onPointerUp(e: PointerEvent<HTMLButtonElement>): void; onPointerCancel(e: PointerEvent<HTMLButtonElement>): void; onClick(e: MouseEvent<HTMLButtonElement>): void };
}

/** The picture of the task: what is on the table. */
function Scene({ s, t, unit, task, w, h, still, idle, on, drag }: SceneProps) {
  const pop = !still && s.phase === 'in';
  const move = !still && !idle && s.phase === 'ask';
  const glad = !still && !idle && s.phase === 'out';
  const whole: Box = { x: 0, y: 0, w, h };
  const big = grown(w, h);
  const g = task.groups[0];

  if (task.kind === 'count' && g) {
    const zone = inset(whole, 10);
    const at = spots(g.lay, g.n, zone.w, zone.h, g.seed, TOUCH, 108 * big * few(g.n));
    const next = s.marks.indexOf(0);
    return (
      <>
        <Cloth unit={unit} />
        {g.lay === 'stairs' && at[0] && <Stairs from={at[0]} zone={zone} />}
        {at.map((p, i) => {
          const mark = s.marks[i] ?? 0;
          return (
            <button key={i} type="button" data-nav data-thing={i} aria-label={t.label.counted(t.thing(g.what), mark)} onClick={() => on.thing(i)}
              style={{ ...place(zone, p), animationDelay: pop ? `${i * 35}ms` : glad ? `${220 + (mark - 1) * 45}ms` : undefined }}
              className={cn('absolute grid place-items-center rounded-2xl transition-colors', KEY, mark ? 'bg-success-soft' : 'hover:bg-muted', pop && 'animate-pop',
                glad && mark > 0 && 'animate-nod [animation-duration:420ms] [animation-iteration-count:1]', !still && shook(s, 'thing', i) && 'animate-shake')}>
              <Hop n={mark ? 1 : 0} still={still}><ThingArt what={g.what} tint={g.tints[i]} size={g.sizes[i]} /></Hop>
              <Sparks fire={mark} still={still} reach={p.size * 0.68} />
              {mark > 0 && <Mark n={mark} />}
              {s.hint && i === next && <Pointer move={move} />}
            </button>
          );
        })}
      </>
    );
  }

  if (task.form === 'give' && g) {
    const zone = inset(whole, 12);
    const at = spots(g.lay, g.n, zone.w, zone.h, g.seed, TOUCH, 96 * big * few(g.n));
    const next = s.hint && s.basket.length < task.n ? at.findIndex((_, i) => !s.basket.includes(i)) : -1;
    return (
      <>
        <Cloth unit={unit} />
        {at.map((p, i) => {
          const gone = s.basket.includes(i);
          return (
            <button key={i} type="button" data-nav={gone ? undefined : ''} data-pool={i} disabled={gone} aria-label={t.label.toBasket(t.thing(g.what))} {...drag.thing(i)}
              style={{ ...place(zone, p), animationDelay: pop ? `${i * 35}ms` : undefined }}
              className={cn('absolute grid place-items-center rounded-2xl transition-colors', KEY, pop && 'animate-pop',
                gone ? 'opacity-0' : 'hover:bg-muted', (drag.ghost === i || drag.flying.has(`pool-${i}`)) && 'opacity-30')}>
              <Hop n={gone || drag.flying.has(`pool-${i}`) ? 0 : 1} still={still}><ThingArt what={g.what} tint={g.tints[i]} size={g.sizes[i]} /></Hop>
              {i === next && <Pointer move={move} />}
            </button>
          );
        })}
      </>
    );
  }

  if (task.form === 'fill') {
    const wide = w >= h * 1.25;
    const cell = wide ? cellFor(w - 44 - 96 * big, h - 28, task.boxes) : cellFor(w - 24, h - 40 - 80 * big, task.boxes);
    return (
      <>
        <Cloth unit={unit} />
        <div className={cn('absolute inset-0 flex items-center justify-center gap-3 p-2.5', !wide && 'flex-col')}>
          <button type="button" data-nav data-boxes aria-label={t.label.box(t.things(task.what, s.placed))} onClick={on.back}
            className={cn('relative rounded-2xl', KEY, !still && shook(s, 'basket') && 'animate-shake')}>
            <Boxes boxes={task.boxes} n={s.placed} what={task.what} cell={cell} want={s.paired ? task.n : -1} flying={drag.flying} />
            {s.hint && s.placed > task.n && <Pointer move={move} />}
          </button>
          <button type="button" data-nav data-heap aria-label={t.label.heap(task.what)} onClick={on.add}
            className={cn('relative grid shrink-0 place-items-center rounded-2xl border-2 border-b-4 border-border-strong bg-card transition-[background-color,border,translate] hover:bg-muted active:translate-y-0.5 active:border-b-2', KEY,
              !still && shook(s, 'heap') && 'animate-shake')} style={wide ? { width: 96 * big, height: 112 * big } : { width: 160 * big, height: 80 * big }}>
            <span className="relative block h-14 w-20" style={{ transform: `scale(${big})` }}>
              <ThingArt what={task.what} tint={1} className="absolute top-0 left-5 !size-10" />
              <ThingArt what={task.what} className="absolute bottom-0 left-0 !size-10" />
              <ThingArt what={task.what} tint={2} className="absolute right-0 bottom-0 !size-10" />
            </span>
            {s.hint && s.placed < task.n && <Pointer move={move} />}
          </button>
        </div>
      </>
    );
  }

  if ((task.form === 'read' || task.form === 'empty') && g) {
    const cell = cellFor(w - 24, h - 28, task.boxes);
    return (
      <>
        <Cloth unit={unit} />
        <div role="group" aria-label={t.label.table(t.things(g.what, g.n))} className={cn('absolute inset-0 grid place-items-center', pop && 'animate-pop')}>
          <Boxes boxes={task.boxes} n={g.n} what={g.what} cell={cell} told={s.told} free={task.form === 'empty'} />
        </div>
      </>
    );
  }

  if (task.kind === 'next') return <Hung s={s} t={t} task={task} w={w} h={h} still={still} pop={pop} big={big} />;

  if (task.kind === 'compare') {
    const sides = halves(w, h);
    const done = s.phase === 'out';
    return (
      <>
        {sides.map((zone, i) => {
          const sg = task.groups[i];
          const n = sg ? sg.n : task.cards[i]!;
          const room = inset({ x: 0, y: 0, w: zone.w, h: zone.h - 44 }, 10);
          const at = sg ? spots(sg.lay, sg.n, room.w, room.h, sg.seed, 18, 92 * big) : [];
          const off = !!s.off[i];
          return (
            <button key={i} type="button" data-nav={off ? undefined : ''} data-side={i} data-state={done && i === task.answer ? 'right' : off ? 'off' : 'plain'} disabled={off}
              aria-label={sg ? t.label.side(i, t.things(sg.what, sg.n)) : t.label.card(n)} onClick={() => on.side(i)} style={rect(zone)}
              className={cn('absolute rounded-3xl border-2 border-b-4 text-heading transition-[background-color,border-color]', KEY, pop && 'animate-pop',
                done && i === task.answer ? 'border-green-600 bg-success-soft' : off ? 'border-border bg-muted' : 'border-border-strong bg-card hover:bg-muted',
                !still && shook(s, 'side', i) && 'animate-shake')}>
              {/* the one that was not it steps back: its card stays whole (the meadow never shows through), what is on it fades */}
              <span className={cn('absolute inset-0 transition-opacity', off && 'opacity-50')}>
                {sg
                  ? <Laid g={sg} zone={room} at={at} t={t} still={still} pop={false} glad={glad && i === task.answer} />
                  : (
                    // (after a wrong try the two numbers grow: it is their dots that say which is more)
                    <span className="absolute inset-0 grid place-items-center">
                      <NumberFace n={n} boxed={boxedDots(task.cards)} stack em={Math.max(12, faceSize(zone.w * 0.5, zone.h * 0.4, Math.max(...task.cards), boxedDots(task.cards)))} className={cn('transition-transform duration-300', s.teach >= 0 ? 'scale-[1.7]' : 'scale-125')} />
                    </span>
                  )}
              </span>
              {/* counted for the child after a wrong try (or shown from the start where the pair comes back): the group's number, or the number's things */}
              {s.teach >= 0 && sg && (
                <span data-count={n} className={cn('absolute inset-x-0 bottom-2 mx-auto flex h-10 w-fit max-w-[94%] items-center gap-2 rounded-full bg-info-soft px-3.5 text-info-text short:bottom-1.5 short:h-8', !still && 'animate-pop')}>
                  <span aria-hidden className="font-heading text-2xl leading-none font-black short:text-xl">{n}</span>
                  <Dots n={n} boxed={n > 6} className={n > 10 ? 'h-8 short:h-6.5' : n > 6 ? 'h-5' : 'size-7 short:size-6'} />
                </span>
              )}
              {s.hint && i === task.answer && !done && <Pointer move={move} />}
            </button>
          );
        })}
      </>
    );
  }

  if (task.kind === 'onemore' && g) {
    const more = task.form === 'onemore';
    const door = Math.round(Math.max(52, Math.min(120 * big, w * 0.24)));
    const room: Box = { x: 10, y: 10, w: w - 20 - door - GAP, h: h - 20 };
    const at = spots(g.lay, g.n, room.w, room.h, g.seed, 22, 84 * big);
    const size = Math.min(at[0]?.size ?? 40, door - 6);
    const there: Spot = { x: w - 10 - door / 2, y: h / 2, size };
    const last = at[g.n - 1]!;
    // the one that leaves is the group's last: its place stays empty, and it stands by the door, faded
    const stay = more ? at : at.slice(0, -1);
    const from = more ? { x: door, y: 0 } : { x: room.x + last.x - there.x, y: room.y + last.y - there.y };
    return (
      <>
        <Cloth unit={unit} />
        <div role="group" aria-label={t.label.table(t.things(g.what, g.n))}>
          <Laid g={g} zone={room} at={stay} t={t} still={still} told={s.told} pop={pop} glad={glad} />
        </div>
        {!more && <span aria-hidden style={place(room, last)} className="absolute rounded-full border-2 border-dashed border-border-strong" />}
        <span aria-hidden className={cn('absolute h-full border-l-2 border-dashed border-border')} style={{ left: w - 10 - door - GAP / 2, top: 0 }} />
        <Mover key={`${s.at}`} from={from} fade={more ? [0, 1] : [1, 0.45]} still={still} style={place({ x: 0, y: 0, w, h }, there)} className="absolute grid place-items-center">
          <ThingArt what={g.what} tint={g.tints[g.n - 1]} size={g.sizes[g.n - 1]} />
          {more && s.told > g.n && <Mark n={g.n + 1} told small={size < 44} />}
        </Mover>
        <Arrow away={!more} className={cn('absolute h-5 w-8', more ? 'text-green-600' : 'text-orange-500')} style={{ left: there.x - 16, top: Math.max(4, there.y - size / 2 - 26) }} />
      </>
    );
  }

  if (task.kind === 'join' && task.groups.length === 2) {
    const strip = task.form === 'sum' ? 58 : 0;
    const apart = s.phase === 'in' ? Math.round(Math.min(40, w * 0.1)) : 0;
    // side by side or one over the other: whichever leaves the things larger (ten and nine on a low phone lie better in two long rows)
    const share = Math.max(0.3, Math.min(0.7, task.groups[0]!.n / task.n));
    const cut = (beside: boolean, gap: number) => {
      const zones = halves(w - 20, h - 20 - strip, share, gap, beside).map((z) => ({ ...z, x: z.x + 10, y: z.y + 10 }));
      const laid = zones.map((z, i) => { const sg = task.groups[i]!; const room = inset(z, 8); return spots(sg.lay, sg.n, room.w, room.h, sg.seed, 18, 96 * big); });
      return { zones, laid, size: Math.min(...laid.map((l) => l[0]?.size ?? 0)) };
    };
    // (chosen for the two as they lie once joined, so they do not change sides as they come together)
    const wide = w >= (h - strip) * 1.15;
    const beside = cut(!wide, 0).size > cut(wide, 0).size * 1.2 ? !wide : wide;
    const { zones, laid } = cut(beside, apart);
    return (
      <>
        <Cloth unit={unit} />
        {zones.map((zone, i) => {
          const sg = task.groups[i]!;
          const room = inset(zone, 8);
          const at = laid[i]!;
          // the second group is counted on from the first
          const from = i === 0 ? 0 : task.groups[0]!.n;
          return (
            <div key={i} role="group" aria-label={t.label.side(i, t.things(sg.what, sg.n))}>
              <span aria-hidden style={rect(zone)} className={cn('absolute rounded-2xl', !still && SLIDE, i === 0 ? 'bg-info-soft' : 'bg-warning-soft')} />
              <Laid g={sg} zone={room} at={at} t={t} still={still} told={s.told} from={from} pop={false} glad={glad} slide={!still} />
            </div>
          );
        })}
        {strip > 0 && (
          // the last unit writes the sum with its signs as well; the things stay on the table
          <div data-sum className="absolute inset-x-0 bottom-1.5 flex h-13 items-center justify-center gap-1.5 text-heading">
            <span className="rounded-xl bg-info-soft px-2 py-1 text-info-text"><NumberFace n={task.groups[0]!.n} boxed={boxedDots([task.groups[0]!.n, task.groups[1]!.n])} small /></span>
            <span aria-hidden className="font-heading text-2xl font-black">+</span>
            <span className="rounded-xl bg-warning-soft px-2 py-1 text-warning-text"><NumberFace n={task.groups[1]!.n} boxed={boxedDots([task.groups[0]!.n, task.groups[1]!.n])} small /></span>
            <span aria-hidden className="font-heading text-2xl font-black">=</span>
            <span className={cn('grid h-11 min-w-11 place-items-center rounded-xl border-2 px-1.5', s.phase === 'out' ? 'border-green-600 bg-success-soft text-success-text' : 'border-dashed border-blue-500 bg-info-soft text-info-text')}>
              {s.phase === 'out' ? <NumberFace n={task.n} boxed={task.n > 6} small /> : <span aria-hidden className="font-heading text-2xl font-black">?</span>}
            </span>
          </div>
        )}
      </>
    );
  }

  // how many: one group to look at
  if (!g) return null;
  const zone = inset(whole, 12);
  const at = spots(g.lay, g.n, zone.w, zone.h, g.seed, 24, 104 * big * few(g.n));
  return (
    <>
      <Cloth unit={unit} />
      <div role="group" aria-label={t.label.table(t.things(g.what, g.n))}>
        <Laid g={g} zone={zone} at={at} t={t} still={still} told={s.told} pop={pop} glad={glad} />
      </div>
    </>
  );
}

/**
 * A row of numbers with one missing: cards pegged to a line across the yard. They swing a little as they are hung up;
 * the card that was chosen flies from its key to the empty peg, and the whole line feels it.
 */
function Hung({ s, t, task, w, h, still, pop, big }: Pick<SceneProps, 's' | 't' | 'task' | 'w' | 'h' | 'still'> & { pop: boolean; big: number }) {
  const len = task.row.length;
  const cw = Math.floor(Math.min(112 * big, (w - 52 - (len - 1) * GAP) / len));
  const ch = Math.floor(Math.min(h - 56, cw * 1.3, 150 * big));
  // the row and the cards under it show their dots the same way
  const boxed = boxedDots([...task.row, ...task.cards]);
  // the digit and its dots are as large as the card holds whole: a dot cut off would be a wrong number
  const em = faceSize(cw - 12, ch - 12, Math.max(...task.row), boxed);
  const done = s.phase === 'out';
  const sag = Math.min(24, h * 0.07);
  const line: Line = { w, top: Math.max(18, Math.min(h - ch - sag - 14, (h - ch - sag) * 0.4)), sag };
  const x0 = (w - len * cw - (len - 1) * GAP) / 2;
  const row = useRef<HTMLDivElement>(null);
  // hung up, each card swings on its peg and comes to rest; so do all of them when the missing one is pegged
  useLayoutEffect(() => {
    const el = row.current;
    if (still || !el || !(pop || done)) return;
    const cards = [...el.children] as HTMLElement[];
    const swing = (card: HTMLElement, wide: number, delay: number) => {
      if (typeof card.animate !== 'function') return;
      card.animate([1, -0.7, 0.42, -0.2, 0].map((k) => ({ transform: `rotate(${(wide * k).toFixed(1)}deg)`, easing: 'ease-in-out' })), { duration: 1100, delay, fill: 'backwards' });
    };
    if (!done) { cards.forEach((card, i) => swing(card, i % 2 ? 7 : -7, i * 60)); return; }
    const hole = cards[task.hole];
    const key = el.closest('[data-board]')?.querySelector(`[data-card="${task.row[task.hole]}"]`);
    if (!hole || !key || typeof hole.animate !== 'function') return;
    const a = key.getBoundingClientRect();
    const b = hole.getBoundingClientRect();
    const hung = (deg: number, offset: number) => ({ transform: `translate(0px, 0px) scale(1, 1) rotate(${deg}deg)`, offset, easing: 'ease-in-out' });
    hole.animate([
      { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top - b.top}px) scale(${a.width / (b.width || 1)}, ${a.height / (b.height || 1)}) rotate(-5deg)`, offset: 0, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
      hung(6, 0.26), hung(-4, 0.46), hung(2.4, 0.66), hung(-1, 0.84), hung(0, 1),
    ], { duration: 1340 });
    cards.forEach((card, i) => { const d = Math.abs(i - task.hole); if (d) swing(card, (i < task.hole ? -8 : 8) / (0.6 + d * 0.4), 320 + d * 60); });
    // (as the row comes, and once it is whole)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pop, done, still]);
  return (
    <>
      <Yard line={line} h={h} />
      <div ref={row} role="group" aria-label={t.label.row} className="absolute inset-0">
        {task.row.map((n, i) => {
          const hole = i === task.hole && !done;
          const x = x0 + i * (cw + GAP);
          return (
            <span key={i} style={{ left: x, top: lineAt(line, x + cw / 2) + 5, width: cw, height: ch, animationDelay: pop ? `${i * 60}ms` : undefined }} className={cn('absolute origin-[50%_-8px]', pop && 'animate-pop')}>
              <Peg />
              <span role="img" aria-label={hole ? t.label.hole : String(n)} data-row={hole ? 'hole' : n}
                className={cn('grid size-full place-items-center overflow-hidden rounded-2xl border-2 border-b-4',
                  hole ? 'border-dashed border-blue-500 bg-info-soft text-info-text' : i === task.hole ? 'border-green-600 bg-success-soft text-success-text' : 'border-border-strong bg-card text-heading')}>
                {hole && s.teach < 0 ? <span aria-hidden className="font-heading text-4xl font-black">?</span> : <NumberFace n={n} boxed={boxed} ghost={hole} stack em={em} className="w-full" />}
              </span>
            </span>
          );
        })}
      </div>
    </>
  );
}

/**
 * A thing that comes or goes as its task arrives: it slides in from `from` (pixels from its place) while its
 * opacity goes from one value to the other. Played once, by the browser; under reduced motion it simply stands
 * where it ends.
 */
function Mover({ from, fade, still, style, className, children }: { from: { x: number; y: number }; fade: readonly [number, number]; still: boolean; style: CSSProperties; className: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (still || !el || typeof el.animate !== 'function') return;
    el.animate([{ transform: `translate(${from.x}px, ${from.y}px)`, opacity: fade[0] }, { transform: 'translate(0, 0)', opacity: fade[1] }],
      { duration: 800, delay: 250, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' });
    // once, as the task arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <span ref={ref} data-mover style={{ ...style, opacity: fade[1] }} className={className}>{children}</span>;
}

/** A number card to choose: the digit together with its dots. */
function CardKey({ n, i, s, t, boxed, shown, hinted, still, move, onPick }: { n: number; i: number; s: GameState; t: HowManyStrings; boxed: boolean; shown: boolean; hinted: boolean; still: boolean; move: boolean; onPick(i: number): void }) {
  const done = s.phase === 'out';
  const right = done && n === current(s).answer;
  const off = !!s.off[i];
  return (
    <button type="button" data-nav={off || !shown ? undefined : ''} data-card={n} data-state={right ? 'right' : off ? 'off' : 'plain'} disabled={off || !shown} aria-label={t.label.card(n)} aria-keyshortcuts={String(n)}
      onClick={() => onPick(i)}
      className={cn('relative grid min-h-28 min-w-16 flex-1 place-items-center rounded-2xl border-2 border-b-4 px-1 py-1.5 transition-[background-color,border,translate,opacity] short:min-h-18 lg:min-h-32 [@media(min-width:700px)_and_(min-height:900px)]:min-h-40 [@media(max-height:640px)_and_(orientation:portrait)]:min-h-20', KEY,
        right ? 'border-green-600 bg-success-soft text-success-text' : off ? 'border-border bg-muted text-muted-foreground' : 'border-border-strong bg-card text-heading hover:bg-muted active:translate-y-0.5 active:border-b-2',
        !shown && 'opacity-0', shown && !still && s.phase === 'ask' && !off && s.wrongs === 0 && 'animate-rise', !still && shook(s, 'card', i) && 'animate-shake',
        hinted && !done && 'border-blue-500 bg-info-soft')}>
      <NumberFace n={n} boxed={boxed} className={cn('w-full transition-opacity', off && 'opacity-45')} />
      {hinted && !done && <Pointer move={move} />}
    </button>
  );
}

/** The card that asks for a number of things (the basket's, the box's): not a key, a sign. */
function AskCard({ n, t }: { n: number; t: HowManyStrings }) {
  return (
    <span role="img" aria-label={t.label.asked(n)} data-asked={n} className="grid min-h-28 w-24 shrink-0 place-items-center rounded-2xl border-2 border-blue-500 bg-info-soft px-1 py-1.5 text-info-text short:min-h-18 short:w-28 lg:min-h-32 lg:w-28 [@media(min-width:700px)_and_(min-height:900px)]:min-h-40 [@media(min-width:700px)_and_(min-height:900px)]:w-36 [@media(max-height:640px)_and_(orientation:portrait)]:min-h-20 [@media(max-height:640px)_and_(orientation:portrait)]:w-20">
      <NumberFace n={n} boxed={n > 6} className="w-full" />
    </span>
  );
}

function DoneKey({ s, t, still, move, onDone }: { s: GameState; t: HowManyStrings; still: boolean; move: boolean; onDone(): void }) {
  const task = current(s);
  const n = have(s);
  return (
    <button type="button" data-nav data-done aria-label={t.label.done} onClick={onDone}
      className={cn('relative grid size-18 shrink-0 place-items-center rounded-full border-b-4 transition-[background-color,border,translate] active:translate-y-0.5 active:border-b-2', KEY,
        n === 0 ? 'border-border-strong bg-muted text-muted-foreground' : 'border-green-700 bg-green-500 text-white', !still && shook(s, 'done') && 'animate-shake')}>
      <Check aria-hidden strokeWidth={4} className="size-9" />
      {s.hint && n === task.n && s.phase === 'ask' && <Pointer move={move} />}
    </button>
  );
}

/** The basket: a key that gives its last thing back. Its things lie in its mouth; once paired, each on a dot of the card. */
function Basket({ s, t, task, still, move, drag }: { s: GameState; t: HowManyStrings; task: Task; still: boolean; move: boolean; drag: Drag }) {
  const g = task.groups[0]!;
  const all = s.basket.length;
  const slots = s.paired ? Math.max(task.n, all) : all;
  // (what is still on its way over the table does not lie in it yet)
  const n = s.basket.filter((_, k) => !drag.flying.has(`slot-${k}`)).length;
  // the basket gives a little under each thing put in, and hops when it is the right number
  const art = useRef<HTMLSpanElement>(null);
  const had = useRef(n);
  const done = s.phase === 'out';
  useEffect(() => {
    const more = n > had.current;
    had.current = n;
    const el = art.current;
    if (still || !el || typeof el.animate !== 'function' || !(more || done)) return;
    if (done) el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-9px) scale(0.98, 1.04)' }, { transform: 'translateY(0) scale(1.04, 0.95)' }, { transform: 'translateY(0)' }], { duration: 460, easing: 'ease-out' });
    else el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03, 0.94)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
  }, [n, done, still]);
  return (
    <button ref={drag.basket} type="button" data-nav data-basket={all} aria-label={t.label.basket(t.things(g.what, all))} {...drag.thing(-1)}
      className={cn('group/basket relative h-32 max-w-60 min-w-28 flex-1 rounded-2xl short:h-24 lg:h-40 lg:max-w-72 [@media(max-height:640px)_and_(orientation:portrait)]:h-24', KEY, !still && shook(s, 'basket') && 'animate-shake')}>
      <span ref={art} className={cn('absolute inset-0 origin-bottom group-data-[under]/basket:scale-[1.06]', !still && 'transition-[scale] duration-150')}>
      <BasketArt className="absolute inset-x-0 bottom-0 h-[62%] w-full" />
      <span className="absolute inset-x-2 top-0 bottom-[30%] flex flex-wrap content-end items-end justify-center gap-0.5">
        {Array.from({ length: slots }, (_, k) => {
          const i = s.basket[k];
          const extra = s.paired && k >= task.n;
          return (
            // (paired with the card's dots: a ring where a thing is still wanted, a warm one round a thing too many)
            <span key={k} data-slot={i === undefined ? 'wanted' : extra ? 'extra' : 'in'}
              className={cn('grid place-items-center rounded-full', slots > 4 ? 'size-8 short:size-7 lg:size-11 [@media(max-height:640px)_and_(orientation:portrait)]:size-7' : 'size-10 short:size-8 lg:size-13 [@media(max-height:640px)_and_(orientation:portrait)]:size-8', s.paired && (i === undefined ? 'border-2 border-dashed border-blue-500' : extra ? 'bg-[#FFD0A8] outline-2 outline-orange-500' : 'bg-success-soft'))}>
              {i !== undefined && !drag.flying.has(`slot-${k}`) && <ThingArt what={g.what} tint={g.tints[i]} size={2} />}
            </span>
          );
        })}
      </span>
      </span>
      {s.hint && all > task.n && <Pointer move={move} />}
    </button>
  );
}

/** What answers: the number cards, or the basket and the green key, or the count so far. */
function Answers({ s, t, task, still, idle, on, drag }: Omit<SceneProps, 'w' | 'h' | 'unit'>) {
  const move = !still && !idle && s.phase === 'ask';
  if (task.form === 'give' || task.form === 'fill') {
    return (
      <div data-answers="give" className="flex flex-wrap items-center justify-center gap-3 short:content-center">
        <AskCard n={task.n} t={t} />
        {task.form === 'give' && <Basket s={s} t={t} task={task} still={still} move={move} drag={drag} />}
        <DoneKey s={s} t={t} still={still} move={move} onDone={on.done} />
      </div>
    );
  }
  // (a card asks for one of the two groups: there is nothing here to choose)
  if (task.form === 'find') return <div data-answers="asked" className="flex items-center justify-center short:content-center"><AskCard n={task.n} t={t} /></div>;
  const counting = task.kind === 'count' && (task.form === 'count' || s.count < task.n);
  if (counting) {
    // the count so far, as a card: the last number said is how many there are
    const last = s.phase === 'out';
    return (
      <div data-answers="tally" className="flex items-center justify-center short:content-center">
        <span data-tally={s.count} className={cn('grid min-h-28 w-28 place-items-center rounded-2xl border-2 border-b-4 px-1 py-1.5 short:min-h-18 short:w-36 lg:min-h-32 lg:w-32 [@media(min-width:700px)_and_(min-height:900px)]:min-h-40 [@media(min-width:700px)_and_(min-height:900px)]:w-36 [@media(max-height:640px)_and_(orientation:portrait)]:min-h-20',
          s.count === 0 ? 'border-dashed border-border-strong text-transparent' : last ? 'border-green-600 bg-success-soft text-success-text' : 'border-border-strong bg-card text-heading',
          !still && last && 'animate-settle')}>
          <NumberFace n={Math.max(1, s.count)} boxed={task.n > 6} className={cn('w-full', s.count === 0 && 'invisible')} />
        </span>
      </div>
    );
  }
  if (!task.cards.length || task.kind === 'compare') return null;
  const boxed = boxedDots([...task.cards, ...task.row]);
  const shown = s.phase !== 'in';
  return (
    <div role="group" data-answers="cards" className={cn('flex gap-3 short:grid short:content-center', task.cards.length > 2 ? 'short:grid-cols-2' : 'short:grid-cols-1')}>
      {task.cards.map((n, i) => (
        <CardKey key={i} n={n} i={i} s={s} t={t} boxed={boxed} shown={shown && (cardsOpen(s) || s.phase === 'out')} hinted={s.hint && n === task.answer} still={still} move={move} onPick={on.card} />
      ))}
    </div>
  );
}

/** How a thing hangs in the hand: over the finger by this share of its size (a mouse hides nothing), and it comes up to it within this long (ms). */
const RAISE = 0.62;
/** So many pixels of a finger on a thing take it along. */
const TAKE = 4;
const GRIP_MS = 120;

export function Board({ s, t, unit, voice, host, cheers, still, idle, feast, byKeys, on }: BoardProps) {
  const task = current(s);
  const counted = task.form === 'countAsk' && s.count >= task.n;
  const done = s.phase === 'out';
  const line = done ? t.yes(task) : s.wrongs > 0 ? `${t.help(task, s.over)} ${t.ask(task, counted)}` : t.ask(task, counted);
  const pose: Pose = done ? 'cheer' : s.wrongs > 0 || s.teach >= 0 ? 'talk' : task.kind === 'count' || task.form === 'give' || task.form === 'fill' ? 'point' : 'think';
  const bare = task.kind === 'compare' && task.form !== 'find';
  const [scene, box] = useBox(`${bare}:${line.length > 40}`);
  const root = useRef<HTMLDivElement>(null);
  const basket = useRef<HTMLButtonElement>(null);
  // a drag in progress: the thing that has left its place (-1: the basket's last one)
  const fingers = useRef(new Fingers());
  const dragging = useRef<number | null>(null);
  const skipClick = useRef(false);
  const [ghost, setGhost] = useState<number | null>(null);
  // the thing in the hand is written straight to its element: where the finger is, where it was taken from, how it leans
  const hand = useRef<HTMLSpanElement>(null);
  const hold = useRef({ fx: 0, fy: 0, raise: 0, x0: 0, y0: 0, x: 0, y: 0, lean: 0, swing: 0, t0: 0, last: 0 });
  /** Where a thing was let go, for it to go on from there. */
  const letGo = useRef<{ at: At; lean: number } | null>(null);
  // the things on their way over the table, by the place they go to
  const [flights, setFlights] = useState<ReadonlyArray<Flight & { key: string }>>([]);
  const flown = useRef(0);
  const land = useRef((id: number) => setFlights((all) => all.filter((f) => f.id !== id))).current;

  const size = 72 * grown(box.w, box.h);
  /** The middle and the size of an element on the table, in the table's pixels. */
  const middle = (el: Element | null | undefined, share = 1): At | null => {
    const b = root.current?.getBoundingClientRect();
    if (!el || !b) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left - b.left + r.width / 2, y: r.top - b.top + r.height / 2, size: Math.max(8, r.width * share) };
  };
  const find = (what: string) => root.current?.querySelector(what) ?? null;
  /** The size a thing of the group is drawn at in its place. */
  const shareOf = (i: number) => [0.62, 0.82, 1][task.groups[0]?.sizes[i] ?? 1]!;
  const placeFor = (key: string): At | null => {
    const [kind, n] = key.split('-') as [string, string];
    if (kind === 'pool') return middle(find(`[data-pool="${n}"]`), shareOf(Number(n)));
    if (kind === 'slot') return middle(basket.current?.querySelectorAll('[data-slot]')[Number(n)]);
    return middle(root.current?.querySelectorAll('[data-cell]')[Number(n)], 0.82);
  };
  const launch = (key: string, i: number, from: At | null, lean = 0) => {
    const to = placeFor(key);
    if (still || !from || !to || typeof root.current?.animate !== 'function') return;
    const g0 = task.groups[0];
    setFlights((all) => [...all.filter((f) => f.key !== key), { id: ++flown.current, key, what: g0?.what ?? task.what, tint: g0?.tints[i], from, to, lean }]);
  };

  /** One frame of the thing in the hand: it comes up over the finger, follows it to the pixel, and leans as it is carried. */
  const carry = (now: number) => {
    const el = hand.current;
    const d = hold.current;
    const dt = Math.min(0.05, Math.max(0, (now - d.last) / 1000));
    d.last = now;
    const k = still ? 0 : Math.max(0, 1 - (now - d.t0) / GRIP_MS) ** 2;
    const x = d.fx + (d.x0 - d.fx) * k;
    const y = d.fy - d.raise + (d.y0 - d.fy + d.raise) * k;
    if (dt > 0 && !still) {
      const want = Math.max(-0.35, Math.min(0.35, -(x - d.x) / dt / 1500));
      d.swing += ((want - d.lean) * 180 - d.swing * 13) * dt;
      d.lean += d.swing * dt;
    }
    d.x = x;
    d.y = y;
    if (el) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${d.lean.toFixed(3)}rad)`;
  };
  const carryRef = useRef(carry);
  carryRef.current = carry;
  useEffect(() => {
    if (ghost === null || still) return undefined;
    let raf = requestAnimationFrame(function frame(now) { carryRef.current(now); raf = requestAnimationFrame(frame); });
    return () => cancelAnimationFrame(raf);
  }, [ghost, still]);
  useLayoutEffect(() => { if (ghost !== null) carryRef.current(hold.current.last); }, [ghost]);

  /** Whether the thing in the hand (what is seen of it, or the finger itself) is over the basket. */
  const overBasket = (e: PointerEvent): boolean => {
    const b = basket.current?.getBoundingClientRect();
    const over = (y: number) => !!b && e.clientX >= b.left - 12 && e.clientX <= b.right + 12 && y >= b.top - 12 && y <= b.bottom + 12;
    return over(e.clientY) || over(e.clientY - hold.current.raise);
  };
  const lights = (over: boolean) => { if (over) basket.current?.setAttribute('data-under', ''); else basket.current?.removeAttribute('data-under'); };
  const drag: Drag = {
    ghost,
    flying: new Set(flights.map((f) => f.key)),
    basket,
    thing: (i) => ({
      onPointerDown: (e) => {
        // (a new press starts afresh: the click a drag left unanswered, on a thing that had gone into the basket, is forgotten)
        skipClick.current = false;
        letGo.current = null;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        fingers.current.press(e);
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
      },
      onPointerMove: (e) => {
        const f = fingers.current.move(e);
        if (!f || (dragging.current !== i && Math.hypot(e.clientX - f.x, e.clientY - f.y) < TAKE)) return;
        const b = root.current?.getBoundingClientRect();
        const last = s.basket[s.basket.length - 1];
        const which = i >= 0 ? i : last;
        if (!b || which === undefined) return;
        const d = hold.current;
        d.fx = e.clientX - b.left;
        d.fy = e.clientY - b.top;
        if (dragging.current !== i) {
          // it leaves its place now
          const from = placeFor(i >= 0 ? `pool-${i}` : `slot-${s.basket.length - 1}`);
          const now = performance.now();
          Object.assign(d, { raise: e.pointerType === 'mouse' ? 0 : size * RAISE, x0: from?.x ?? d.fx, y0: from?.y ?? d.fy, x: from?.x ?? d.fx, y: from?.y ?? d.fy, lean: 0, swing: 0, t0: now, last: now });
          dragging.current = i;
          setGhost(which);
        }
        carry(performance.now());
        lights(overBasket(e));
      },
      onPointerUp: (e) => {
        const f = fingers.current.lift(e);
        if (!f || dragging.current !== i) return;
        dragging.current = null;
        const d = hold.current;
        const was = { at: { x: d.x, y: d.y, size }, lean: d.lean };
        const over = overBasket(e);
        lights(false);
        setGhost(null);
        // let go after a drag: over the basket a thing goes in, away from it the basket's last comes out; the click that follows is not a tap
        skipClick.current = true;
        const had = s.basket.length;
        // (a tap may wander a little: it does what a tap does)
        if ((i >= 0 ? over : !over) || !f.moved || wobbled(f, e)) {
          letGo.current = was;
          if (i >= 0) on.put(i); else on.back();
        }
        // anywhere else (or where it was not taken) it goes home
        if (s.basket.length === had && ghost !== null) { letGo.current = null; launch(i >= 0 ? `pool-${i}` : `slot-${had - 1}`, ghost, was.at, was.lean); }
      },
      onPointerCancel: (e) => {
        if (!fingers.current.lift(e)) return;
        const d = hold.current;
        if (dragging.current === i && ghost !== null) launch(i >= 0 ? `pool-${i}` : `slot-${s.basket.length - 1}`, ghost, { x: d.x, y: d.y, size }, d.lean);
        dragging.current = null;
        lights(false);
        setGhost(null);
      },
      onClick: (e) => {
        // the click that ends a drag is not a tap; a press from the keys or a gamepad (no pointer: `detail` 0) always is
        const skip = skipClick.current && e.detail !== 0;
        skipClick.current = false;
        if (skip) return;
        if (i >= 0) on.put(i); else on.back();
      },
    }),
  };

  // what was put into the basket or the box, or taken back, goes there over the table: from where the hand let it go, or from where it lay
  const seen = useRef({ at: s.at, basket: [...s.basket], placed: s.placed, last: null as At | null });
  useLayoutEffect(() => {
    const was = seen.current;
    const lastOf = () => (s.basket.length ? placeFor(`slot-${s.basket.length - 1}`) : null);
    if (was.at === s.at && !idle) {
      const from = letGo.current;
      const more = s.basket.length - was.basket.length;
      if (more > 0) { const i = s.basket[s.basket.length - 1]!; launch(`slot-${s.basket.length - 1}`, i, from?.at ?? placeFor(`pool-${i}`), from?.lean); }
      else if (more < 0) { const i = was.basket[was.basket.length - 1]!; launch(`pool-${i}`, i, from?.at ?? was.last, from?.lean); }
      else if (s.placed > was.placed) launch(`cell-${s.placed - 1}`, 0, middle(find('[data-heap]'), 0.4));
      letGo.current = null;
    }
    seen.current = { at: s.at, basket: [...s.basket], placed: s.placed, last: lastOf() };
    // (whatever changes the picture grows `rev`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.rev]);

  // a pause, the next task, or the thing put into the basket some other way ends the drag: its finger may lift where nothing hears it
  const gone = idle || (ghost !== null && dragging.current !== -1 && s.basket.includes(ghost));
  useEffect(() => {
    fingers.current.clear();
    dragging.current = null;
    basket.current?.removeAttribute('data-under');
    setGhost(null);
  }, [gone, s.at]);
  useEffect(() => setFlights((all) => (all.length ? [] : all)), [s.at]);

  // the level's own steps: one brought back for practice keeps the number of the step it follows
  const total = s.cfg.tasks;
  const step = Math.min(s.done + (done ? 0 : 1), total);
  const g = task.groups[0];

  return (
    <div ref={root} data-board={task.kind} data-form={task.form} data-phase={s.phase} data-step={s.at} inert={idle} data-keys={byKeys ? '' : undefined}
      className="group/table absolute inset-0 touch-none overflow-hidden">
      <div className={cn('mx-auto grid h-full w-full max-w-4xl grid-rows-[auto_minmax(0,1fr)_auto] gap-2 p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-3 sm:p-4',
        'short:max-w-none short:grid-cols-[minmax(0,1fr)_minmax(--spacing(52),38%)] short:gap-2 short:p-2 short:pr-[max(--spacing(2),env(safe-area-inset-right))] short:pl-[max(--spacing(2),env(safe-area-inset-left))]',
        'short:grid-rows-[auto_minmax(0,1fr)]')}>
        {/* the host and the line that asks */}
        <div className={cn('flex min-w-0 items-center gap-2', bare ? 'short:col-span-2' : 'short:col-start-2 short:row-start-1')}>
          <SayAgain voice={voice} line={line} label={t.sayAgain}>
            <Character who={host} pose={pose} size={64} motion={!still && !idle} shadow={false} react={cheers} className={cn('shrink-0 short:size-10', feast && 'invisible')} />
          </SayAgain>
          <h2 data-line className={cn('grid min-h-15.5 min-w-0 flex-1 content-center rounded-2xl px-3 py-2 text-base leading-snug font-extrabold slab-border sm:min-h-0 sm:text-xl short:min-h-[--spacing(14.25)] short:px-2.5 short:py-1.5 short:text-sm',
            done ? 'border-green-600 bg-success-soft text-success-text' : 'bg-card text-heading')}>
            <span className="sr-only">{t.label.step(step, total)}. </span>
            {line}
          </h2>
        </div>

        {/* the picture of the task: its room stays (it is measured), what is in it is keyed by the task, so a new one arrives fresh */}
        <div ref={scene} data-scene className={cn('relative min-h-0 min-w-0', bare ? 'short:col-span-2' : 'short:col-start-1 short:row-span-2 short:row-start-1')}>
          <div key={s.at} className="absolute inset-0">
            <Scene s={s} t={t} unit={unit} task={task} w={box.w} h={box.h} still={still} idle={idle} on={on} drag={drag} />
          </div>
          {feast && <Feast who={host} size={Math.round(Math.max(72, Math.min(box.w * 0.55, box.h * 0.62, 260)))} still={still} />}
        </div>

        {!bare && (
          <div key={`a${s.at}`} className="min-w-0 short:col-start-2 short:row-start-2 short:grid short:min-h-0">
            <Answers s={s} t={t} task={task} still={still} idle={idle} on={on} drag={drag} />
          </div>
        )}
      </div>
      {/* the thing in the hand, a little over the finger, and those on their way */}
      {ghost !== null && g && (
        <span ref={hand} aria-hidden data-ghost className="pointer-events-none absolute top-0 left-0 z-30 block" style={{ width: size, height: size }}>
          <ThingArt what={g.what} tint={g.tints[ghost]} size={2} />
        </span>
      )}
      {flights.map((f) => <Flyer key={f.id} f={f} onEnd={land} />)}
    </div>
  );
}
