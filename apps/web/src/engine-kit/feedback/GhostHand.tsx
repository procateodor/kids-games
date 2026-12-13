import { useContext, useEffect, useRef } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { useStage } from '../stage/StageContext';
import { play, wait } from '../stage/play';
import type { DemoSpec } from '../types';
import { AnchorLookup } from '../anchors/AnchorLookup';
import { ChildHand } from '@/ui/scenery/ChildHand';
import css from './GhostHand.module.css';

/** The fingertip in the drawing's box (ChildHand's tip at 0,0, drawn 3.5× in a 120 × 176 box). */
const HOT = { x: 42, y: 14 };

/**
 * Shows the gesture instead of explaining it (doc 08 §7.3), with the landing's child hand (D-102). It never changes engine state; any touch or
 * key aborts it (fade in 120 ms) and `onDone` fires.
 */
export function GhostHand({ demo, loop = false, onDone }: { demo: DemoSpec | null; loop?: boolean; onDone?(): void }) {
  const stage = useStage();
  const lookup = useContext(AnchorLookup);
  const x = useMotionValue(800);
  const y = useMotionValue(600);
  const opacity = useMotionValue(0);
  const scale = useMotionValue(1);
  const ripple = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!demo) return;
    const ac = new AbortController();
    const { signal } = ac;
    const abort = () => { if (!signal.aborted) { ac.abort(); void animate(opacity, 0, { duration: 0.12 }); done.current?.(); } };
    if (!loop) {
      window.addEventListener('pointerdown', abort, { capture: true, once: true });
      window.addEventListener('keydown', abort, { capture: true, once: true });
    }
    const unlisten = () => { window.removeEventListener('pointerdown', abort, { capture: true }); window.removeEventListener('keydown', abort, { capture: true }); };
    const centre = (id: string) => {
      const el = lookup?.(id);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return stage.toStage(b.left + b.width / 2, b.top + b.height / 2);
    };
    const moveTo = (p: { x: number; y: number }, ms: number) =>
      play(signal, animate(x, p.x - HOT.x, { duration: ms / 1000, ease: [0.65, 0, 0.35, 1] }), animate(y, p.y - HOT.y, { duration: ms / 1000, ease: [0.65, 0, 0.35, 1] }));
    const press = async (id: string | null) => {
      const el = id ? lookup?.(id) : null;
      await play(signal, animate(scale, 0.88, { duration: 0.12 }));
      el?.setAttribute('data-pressed', 'true');
      if (ripple.current) void animate(ripple.current, { scale: [0.4, 1.6], opacity: [0.5, 0] }, { duration: 0.4 });
      await wait(160, signal);
      el?.removeAttribute('data-pressed');
      await play(signal, animate(scale, 1, { duration: 0.12 }));
    };
    const tapAt = async (id: string, pause = 400) => {
      const c = centre(id);
      if (!c) return;
      await moveTo(c, 300);
      await press(id);
      await wait(pause, signal);
    };
    const appearAt = async (id: string) => {
      const c = centre(id);
      if (!c) return false;
      x.set(c.x - HOT.x + 40); y.set(c.y - HOT.y + 40);
      await play(signal, animate(opacity, 0.95, { duration: 0.2 }));
      return true;
    };
    const run = async () => {
      do {
        if (demo.kind === 'ghost-tap') {
          if (!(await appearAt(demo.target))) break;
          for (let i = 0; i < demo.repeat && !signal.aborted; i++) await tapAt(demo.target);
        } else if (demo.kind === 'ghost-drag') {
          if (!(await appearAt(demo.from))) break;
          const from = centre(demo.from);
          const to = centre(demo.to);
          if (!from || !to) break;
          await moveTo(from, 300);
          await play(signal, animate(scale, 0.88, { duration: 0.12 }));
          await moveTo(to, 900);
          await play(signal, animate(scale, 1, { duration: 0.12 }));
        } else {
          if (!(await appearAt(`command:${demo.commands[0]}`))) break;
          for (const c of demo.commands) { if (signal.aborted) break; await tapAt(`command:${c}`, 160); }
          await tapAt(demo.thenTap);
        }
        await play(signal, animate(opacity, 0, { duration: 0.2 }));
        if (loop) await wait(2000, signal);
      } while (loop && !signal.aborted);
      unlisten();
      if (!signal.aborted) done.current?.();
    };
    void run();
    return () => { ac.abort(); unlisten(); };
  }, [demo, loop, stage, lookup, x, y, opacity, scale]);

  if (!demo) return null;
  return (
    <motion.div className={css.hand} style={{ x, y, opacity, scale }} aria-hidden="true" data-testid="ghost-hand">
      <div ref={ripple} className={css.ripple} />
      <svg viewBox="-12 -4 34 50" width="120" height="176" overflow="visible">
        <ellipse cx="5" cy="47" rx="10" ry="1.6" fill="rgba(36,31,71,0.16)" />
        <ChildHand />
      </svg>
    </motion.div>
  );
}
