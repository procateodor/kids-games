import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookHeart, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Locale } from '@poiana/shared';
import { Button, cn } from '@poiana/ui';
import { useAppSound } from '@/platform/audio/appSound';
import { Face, FaceMark } from '@/games/Face';
import { GAMES, gamePath, type GameMeta } from '@/games/registry';
import { PROFILE_PATH } from '@/games/paths';
import { useAvatar } from '@/avatar/store';
import { useHub } from '@/platform/hub/hubStore';
import { fullPages, type GamificationData } from '@/platform/gamification';
import { Link } from 'react-router';
import { StickerPage, useOwed } from './StickerPage';
import { STICKERS, pageOf } from './stickers';
import { ALBUM_WORDS, PAGES_BRING } from './words';

/** So far a finger goes sideways before the page turns: further than a tap wanders (app/press.ts). */
const SWIPE = 28;
const BOOK = GAMES.filter((g) => pageOf(g.id).length > 0);

/**
 * The album (D-255): a book with a page for each game, open at the sticker that came last (or at the game last played),
 * and under it all the pages, each with its game's sign and a dot for each of its places. A full page is edged in gold and has the game's face.
 */
export default function Album({ data, played, locale, still }: { data: GamificationData; /** When each game was last played. */ played: Readonly<Record<string, number>>; locale: Locale; still: boolean }): ReactNode {
  useOwed(data);
  const w = ALBUM_WORDS[locale];
  const [at, setAt] = useState(() => {
    const last = data.stickers.at(-1)?.split('/')[0];
    const first = BOOK.findIndex((g) => g.id === last);
    return first >= 0 ? first : BOOK.reduce((a, g, i) => ((played[g.id] ?? 0) > (played[BOOK[a]!.id] ?? 0) ? i : a), 0);
  });
  const [from, setFrom] = useState(1);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const sound = useAppSound();
  const turn = (to: number, focus = false) => {
    sound.page();
    const next = (to + BOOK.length) % BOOK.length;
    setFrom(to >= at ? 1 : -1);
    setAt(next);
    if (focus) tabs.current[next]?.focus({ preventScroll: true });
  };
  // a page turns under a finger drawn sideways, as in a book: once for each stroke
  const stroke = useRef<{ id: number; x: number; y: number } | null>(null);
  const onDraw = (e: PointerEvent) => {
    const s = stroke.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(e.clientY - s.y) * 1.2) return;
    stroke.current = null;
    turn(at + (dx < 0 ? 1 : -1));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    turn(at + step, true);
  };
  const count = (id: string) => pageOf(id).filter((s) => data.stickers.includes(s.id)).length;
  const game = BOOK[at]!;
  const title = game.title[locale];
  const n = count(game.id);
  const of = pageOf(game.id).length;
  const all = STICKERS.filter((s) => data.stickers.includes(s.id)).length;
  const pages = fullPages(data.stickers);
  // (what the last full page brought is said first, until the child has seen it on their own page: only the next one was, and
  // nobody knew that the character had been given anything)
  const had = useAvatar((a) => a.won);
  const brought = PAGES_BRING.findLast((b) => b.pages <= pages && !had.includes(b.key));
  const brings = brought ?? PAGES_BRING.find((b) => b.pages > pages);
  return (
    <section id="album" aria-labelledby="album-title" data-album="" className="grid scroll-mt-20 grid-cols-[minmax(0,1fr)] gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="album-title" tabIndex={-1} className="text-h2 font-black text-heading outline-none">{w.title}</h2>
        <p className="text-small font-extrabold text-muted-foreground tabular-nums">{all === STICKERS.length ? w.all : w.count(all, STICKERS.length)}</p>
      </div>
      <div data-book onPointerDown={(e) => { stroke.current = e.pointerType !== 'mouse' && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; }} onPointerMove={onDraw}
        className={cn('slab-border grid touch-pan-y grid-cols-[minmax(0,1fr)] gap-4 overflow-hidden rounded-2xl bg-card p-4 max-[19rem]:p-3 sm:p-5', n === of && 'border-gold-500!')}>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 max-[19rem]:grid-cols-2">
          <Button variant="quiet" size="icon" aria-label={w.before} title={w.before} data-turn="-1" onClick={() => turn(at - 1)}><ChevronLeft aria-hidden /></Button>
          <div className="grid min-w-0 justify-items-center text-center max-[19rem]:order-first max-[19rem]:col-span-full" aria-live="polite">
            <h3 className="min-w-0 max-w-full text-h3 leading-tight font-black text-heading">
              <Link to={gamePath(game.slug)} className="tap inline-flex min-h-11 max-w-full items-center gap-2 underline-offset-4 hover:underline max-[19rem]:flex-wrap max-[19rem]:justify-center max-[19rem]:py-1">{n < of && <FaceMark game={game} className="size-9" />}<span className="min-w-0">{title}</span></Link>
            </h3>
            <p className={cn('text-small font-extrabold tabular-nums', n === of ? 'text-warning-text' : 'text-muted-foreground')}>{n === of ? w.full : `${n}/${of}`}</p>
          </div>
          <Button variant="quiet" size="icon" aria-label={w.after} title={w.after} data-turn="1" className="max-[19rem]:justify-self-end" onClick={() => turn(at + 1)}><ChevronRight aria-hidden /></Button>
        </div>
        <AnimatePresence mode="popLayout" initial={false} custom={from}>
          <motion.div key={game.id} initial={still ? false : { opacity: 0, x: 48 * from }} animate={{ opacity: 1, x: 0 }} transition={{ duration: still ? 0 : 0.22, ease: 'easeOut' }} className="grid grid-cols-[minmax(0,1fr)] gap-4">
            {n === of && <Reward game={game} still={still} />}
            <StickerPage game={game} data={data} locale={locale} />
          </motion.div>
        </AnimatePresence>
      </div>
      {brings && (
        <Link to={PROFILE_PATH} data-brings={brings.pages} className="tap flex min-h-11 items-center gap-2 rounded-xl text-small leading-snug font-extrabold text-foreground underline-offset-4 hover:underline">
          <BookHeart aria-hidden className="size-6 shrink-0 text-purple-500" /><span className="min-w-0 text-balance">{brought ? w.brought(brought.piece[locale]) : w.brings(brings.pages - pages, brings.piece[locale])}</span>
        </Link>
      )}
      <div role="radiogroup" aria-label={w.pages} className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-2 md:grid-cols-9">
        {BOOK.map((g, i) => {
          const got = count(g.id);
          const places = pageOf(g.id).length;
          return (
            <button key={g.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="radio" aria-checked={i === at} tabIndex={i === at ? 0 : -1}
              aria-label={w.page(g.title[locale], got, places)} title={g.title[locale]} data-page={g.id} onClick={() => turn(i)} onKeyDown={onKey}
              className={cn('grid min-h-14 cursor-pointer place-items-center content-center gap-1 rounded-xl border-2 py-1 transition-[background-color,scale] duration-150 active:scale-95',
                i === at ? 'border-blue-300 bg-info-soft' : got === places ? 'border-gold-500 bg-card' : 'border-transparent bg-muted hover:bg-track')}>
              <FaceMark game={g} className="size-7" />
              <span aria-hidden className="flex gap-0.5">{Array.from({ length: places }, (_, k) => <i key={k} className={cn('size-1.75 rounded-full border', k < got ? 'border-gold-600 bg-gold-500' : 'border-border-strong')} />)}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/**
 * What a full page brings (D-278): the game's face over its four stickers. The first time it is seen it comes up out of the
 * foot of the picture (with motion off it only fades in); after that it is simply there, whenever the page is turned to.
 */
function Reward({ game, still }: { game: GameMeta; still: boolean }) {
  const [up, setUp] = useState(() => typeof IntersectionObserver === 'undefined' || useHub.getState().faces.includes(game.id));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (up) return;
    const eye = new IntersectionObserver((seen) => {
      if (!seen.some((e) => e.isIntersecting)) return;
      setUp(true);
      // (the app stills every transition with motion off; a fade moves nothing)
      if (still) box.current?.querySelector('img')?.animate?.({ opacity: [0, 1] }, 500);
      useHub.getState().remember({ faces: [...useHub.getState().faces, game.id] });
    }, { threshold: 0.5 });
    eye.observe(box.current!);
    return () => eye.disconnect();
  }, [up, still, game.id]);
  return (
    <div ref={box} data-reward={game.id}>
      <Face game={game} className={cn('h-40 rounded-2xl sm:h-52', !still && '[&>img]:transition-[translate] [&>img]:duration-500 [&>img]:ease-(--ease-out)', !up && (still ? '[&>img]:opacity-0' : '[&>img]:translate-y-full'))} />
    </div>
  );
}
