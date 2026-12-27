import { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '@poiana/ui';
import { HAND } from '../../kit/firstKeys';
import { HowTitle, Then } from '../../kit/how';
import { OVER_KEY, PAD_KEY } from '../../kit/TouchPad';
import { useBack } from '../../kit/run';
import { CAR } from '../engine/game';
import { drawBody, drawWheel } from '../render/car';
import { readPalette, type Palette } from '../render/palette';
import { drawCoil } from '../render/springs';
import type { HillsStrings } from '../strings';

/** A coil under an arrow: the sign of the springs; with `n` turns wound, so many rings are bright. */
export function SpringIcon({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 15.500 24 5l11 10.500" stroke="var(--color-green-600)" strokeWidth="6" />
      {[43, 33, 23].map((y, i) => (
        <g key={y} opacity={i <= n ? 1 : 0.35}>
          <path d={`M12 ${y - 2}Q24 ${y + 3} 36 ${y - 4}`} stroke="var(--color-gold-700)" strokeWidth="7.500" />
          <path d={`M12 ${y - 2}Q24 ${y + 3} 36 ${y - 4}`} stroke="var(--color-gold-500)" strokeWidth="3.800" />
        </g>
      ))}
    </svg>
  );
}

/**
 * The key that lets the wound springs go (D-285): it comes up beside the brake, by the thumb that is free while the
 * other holds the gas, and goes with the leap. It acts as the finger lands. `wish`: pressed in the air, it waits for the land.
 * `off`: under the balloons it does nothing. `hand`: the game's hand taps it, for a child who has never leapt.
 */
export function SpringKey({ t, n, wish, off, hand, coarse, still, onLeap }: { t: HillsStrings; n: number; wish: boolean; off: boolean; hand: boolean; coarse: boolean; still: boolean; onLeap(): void }) {
  const key = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (!still) key.current?.animate?.([{ transform: 'translateY(30%) scale(.5, .3)', opacity: 0.2 }, { transform: 'translateY(-10%) scale(.94, 1.14)', opacity: 1, offset: 0.5 }, { transform: 'scale(1.05, .95)', offset: 0.75 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  }, [n, still]);
  return (
    <button ref={key} type="button" aria-label={t.spring.key(n)} aria-pressed={wish} aria-keyshortcuts="ArrowUp" data-spring={n}
      className={cn(PAD_KEY, OVER_KEY, 'pointer-events-auto absolute grid place-items-center border-2 border-gold-500 transition-[scale] duration-150 active:scale-90', wish && 'scale-90', off && 'opacity-50')}
      style={{ left: `calc(max(12px, env(safe-area-inset-left)) + ${coarse ? 88 : 0}px)`, bottom: 'max(12px, calc(env(safe-area-inset-bottom) + 4px))' }}
      onPointerDown={(e) => { e.preventDefault(); onLeap(); }} onClick={(e) => { if (e.detail === 0) onLeap(); }} onContextMenu={(e) => e.preventDefault()}>
      <span className="[&_svg]:size-11"><SpringIcon n={n} /></span>
      {!coarse && <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-lg border border-border bg-card text-muted-foreground [&_svg]:size-4!"><ArrowUp aria-hidden /></span>}
      {hand && !wish && !off && (
        <svg data-spring-hand viewBox="0 0 48 48" aria-hidden className={cn('pointer-events-none absolute top-1/2 left-[45%] z-10 size-12 overflow-visible drop-shadow-md', !still && 'motion-safe:animate-bounce')}>
          <path d={HAND} fill="#ffb900" stroke="#fff" strokeWidth="5" strokeLinejoin="round" paintOrder="stroke" />
        </svg>
      )}
    </button>
  );
}

const LOOK = { lean: 0, lift: 0, mood: 'glad', blink: 0, braking: false } as const;
/** The car `up` cells over a bit of land, its body `high` cells off its wheels. */
function car(ctx: CanvasRenderingContext2D, s: number, pal: Palette, up: number, high: number) {
  const u = s / (up ? 3.9 : 3);
  ctx.fillStyle = pal.grass; ctx.beginPath(); ctx.roundRect(-s / 2, s * 0.36, s, s * 0.3, 0); ctx.fill();
  ctx.translate(0, s * 0.36 - (0.79 + up) * u);
  ctx.save(); ctx.translate(0, -high * u); drawBody(ctx, u, pal, up ? { ...LOOK, lift: 0.6, mood: 'wow' } : LOOK); ctx.restore();
  for (const x of [-CAR.wheelX, CAR.wheelX]) { drawWheel(ctx, x * u, 0.43 * u, u, pal, 0); ctx.save(); ctx.translate(x * u, (0.12 - high) * u); drawCoil(ctx, (0.31 + high) * u, 0.36 * u, 3, pal); ctx.restore(); }
}

function Pic({ draw }: { draw: (ctx: CanvasRenderingContext2D, s: number, pal: Palette) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useBack();
  useEffect(() => {
    const cv = ref.current;
    let ctx: CanvasRenderingContext2D | null = null;
    try { ctx = cv?.getContext('2d') ?? null; } catch { /* no canvas here (a test): the words carry it */ }
    if (!cv || !ctx) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(56 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 28 * dpr, 28 * dpr);
    draw(ctx, 56, readPalette(cv));
  });
  return <canvas ref={ref} aria-hidden className="block size-14 shrink-0 rounded-xl bg-info-soft" />;
}

/** What you do, and what comes, in three small pictures: down on both wheels, the springs wound and their key, up it goes. */
export function HowSprings({ t, first }: { t: HillsStrings; first: boolean }) {
  return (
    <div className="grid gap-2" data-how-springs data-lesson={first ? '' : undefined}>
      <HowTitle>{t.spring.title}</HowTitle>
      <span aria-hidden className="flex items-center gap-1.5">
        <Pic draw={(ctx, s, pal) => car(ctx, s, pal, 0, 0.32)} />
        <Then />
        <span className="grid size-14 shrink-0 place-items-center rounded-xl border-2 border-gold-500 bg-card [&_svg]:size-10"><SpringIcon n={2} /></span>
        <Then />
        <Pic draw={(ctx, s, pal) => car(ctx, s, pal, 0.75, 0.42)} />
      </span>
    </div>
  );
}
