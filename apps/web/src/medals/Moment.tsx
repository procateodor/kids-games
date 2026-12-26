import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { motion, useAnimate } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Confetti } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { PROFILE_PATH } from '@/games/paths';
import { useAppSound } from '@/platform/audio/appSound';
import type { Material } from '@/platform/gamification';
import { Medal } from './art';
import type { MedalView } from './steps';
import { tellWon } from './store';
import { MEDAL_WORDS, nameOf } from './words';

/** A medal just won, and what it was made of until then. */
export interface Won { m: MedalView; from: Material | null }

/** How many of the others stand under the best one. */
const MOST = 5;
const SIZE = 168;
/** Seconds: when it begins to turn, how long it takes to come edge-on and to face the child again, how long it is looked at (longer with others under it), its flight home: 3 at the most in all. */
const TURN = 0.4, EDGE = 0.15, FACE = 0.4, LOOK = 1.2, MORE = 0.35, FLY = 0.45;
/** With motion off it only stands there, for longer: nothing else says that it is new. */
const STILL = 5000;

const inView = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight && r.left >= 0 && r.right <= window.innerWidth; };
/** Where a medal goes: its own place on the shelf, on its game's page or card, if that is in sight, else the child's own tab. */
const homeOf = (id: string): Element | undefined => [`[data-medal-place="${CSS.escape(id)}"]`, `a[href="${PROFILE_PATH}"]`].flatMap((q) => [...document.querySelectorAll(q)]).find(inView);

/**
 * The moment of winning: over the first page after the run the medal comes as it was, turns round once, is of its new
 * material as it faces the child again, and flies to its place. Those won with it stand under it in a row. A press or any
 * key ends it at once. With motion off, the old one stands beside the new one.
 */
export default function Moment({ won, locale, still, onGone }: { won: readonly Won[]; locale: Locale; still: boolean; onGone(): void }): ReactNode {
  const w = MEDAL_WORDS[locale];
  const [best, ...others] = won as [Won, ...Won[]];
  const [now, setNow] = useState(still ? best.m.made : best.from);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const sound = useAppSound();
  const gone = useRef(onGone);
  useEffect(() => { gone.current = onGone; });
  /** A press ends it: the page is the child's at once, and what is drawn over it lifts (it was cut off in one frame). */
  const stop = useRef<() => void>(() => {});
  // (told as it begins: a page left in the middle of it does not tell it again)
  useEffect(() => { tellWon(won.map((x) => x.m)); }, [won]);
  useEffect(() => {
    let over = false;
    const end = () => { if (!over) { over = true; gone.current(); } };
    stop.current = () => {
      if (still || !scope.current) { end(); return; }
      if (over) return;
      over = true;
      window.removeEventListener('keydown', onKey, true);
      scope.current.style.pointerEvents = 'none';
      void animate(scope.current, { opacity: 0 }, { duration: 0.15, ease: 'easeOut' }).then(() => gone.current());
    };
    const onKey = (e: KeyboardEvent) => { if (['Enter', ' ', 'Escape'].includes(e.key)) e.preventDefault(); stop.current(); };
    window.addEventListener('keydown', onKey, true);
    const late = still ? window.setTimeout(end, STILL) : 0;
    const wait = (s: number) => new Promise((r) => window.setTimeout(r, s * 1000));
    const play = async () => {
      await wait(TURN);
      if (over) return;
      await animate('[data-star]', { scaleX: 0 }, { duration: EDGE, ease: 'easeIn' });
      if (over) return;
      setNow(best.m.made);
      sound.medal(best.m.made!, others.length);
      await animate('[data-star]', { scaleX: [0, 1], scale: [1, 1.12, 1] }, { duration: FACE, ease: 'easeOut' });
      await wait(LOOK + (others.length ? MORE : 0));
      const star = scope.current?.querySelector('[data-star]');
      const home = homeOf(best.m.id);
      if (over || !star) return;
      // (the veil lifts, and the page is the child's again: a key pressed under the flight is that key)
      window.removeEventListener('keydown', onKey, true);
      scope.current!.style.pointerEvents = 'none';
      void animate('[data-fades]', { opacity: 0 }, { duration: 0.2 });
      if (home) {
        const a = star.getBoundingClientRect();
        const b = home.getBoundingClientRect();
        // (nothing ends the flight now, so its landing can be asked for here)
        sound.land(FLY);
        await animate(star, { x: b.left + b.width / 2 - a.left - a.width / 2, y: b.top + b.height / 2 - a.top - a.height / 2, scale: Math.max(0.16, Math.min(b.width, b.height, 88) / a.width), opacity: [1, 1, 0.4] }, { duration: FLY, ease: [0.5, 0, 0.75, 0.4] });
        // (its place takes it, as a counter takes its gems)
        if (!over) home.animate?.([{ scale: 1 }, { scale: 1.15 }, { scale: 0.96 }, { scale: 1 }], { duration: 360, easing: 'ease-out' });
      } else await animate(star, { scale: 0.6, opacity: 0 }, { duration: 0.25 });
      end();
    };
    if (still) sound.medal(best.m.made!, others.length); else void play();
    return () => { over = true; window.clearTimeout(late); window.removeEventListener('keydown', onKey, true); };
    // once, as it appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const turned = now === best.m.made;
  const seen = still ? {} : { initial: { opacity: 0, y: 8 }, animate: turned ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 } };
  return createPortal(
    // (what it says is said by the page, News.tsx; the press that ends it goes no further)
    <div ref={scope} data-ui aria-hidden data-moment={best.m.id} onClick={() => stop.current()} className="fixed inset-0 z-50 cursor-pointer touch-manipulation overflow-hidden bg-transparent! select-none">
      <motion.div data-fades="" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="pointer-events-none absolute inset-0 bg-overlay" />
      {/* (what is drawn never takes a press, the layer does: a part in the middle of its own animation may keep the old rule
          when the layer lets go, and the flying medal then caught the press meant for the key under it) */}
      <div className="pointer-events-none relative grid size-full grid-cols-[minmax(0,1fr)] content-center justify-items-center gap-4 p-4 text-center short:gap-2">
        <div className="relative flex items-center justify-center gap-4">
          {still && best.from && <><Medal id={best.m.id} made={best.from} size={84} /><ArrowRight className="size-8 text-white" strokeWidth={3} /></>}
          {turned && <Confetti fire={1} data-fades="" />}
          <motion.div data-star="" initial={still ? false : { opacity: 0, scale: 0.3, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 18 }}>
            <Medal id={best.m.id} made={now} size={SIZE} className="h-auto w-[clamp(7rem,30dvh,10.5rem)]" />
          </motion.div>
        </div>
        <div data-fades="" className="grid max-w-md grid-cols-[minmax(0,1fr)] justify-items-center gap-3 short:gap-2">
          <motion.div {...seen} className="grid gap-0.5 rounded-2xl bg-card px-5 py-3 text-heading short:py-2">
            <p className="text-h2 leading-tight font-black">{others.length ? w.freshMany : w.fresh}</p>
            <p className="text-body font-extrabold">{`${nameOf(best.m, locale)}, ${w.made[best.m.made!]}`}</p>
          </motion.div>
          {others.length > 0 && (
            <motion.ul {...seen} transition={{ delay: still ? 0 : 0.25 }} className="flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-card p-3 short:p-2">
              {others.slice(0, MOST).map(({ m }) => <li key={m.id} data-with={m.id}><Medal id={m.id} made={m.made} size={52} /></li>)}
              {others.length > MOST && <li className="px-1 text-h3 font-black text-heading">+{others.length - MOST}</li>}
            </motion.ul>
          )}
        </div>
      </div>
    </div>, document.body);
}
