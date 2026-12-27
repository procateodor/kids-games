import { useEffect, useRef } from 'react';
import { cn } from '@poiana/ui';
import { barrowBack, barrowFront, giggler, haha, laugher } from './render/laugh';
import { readPalette, type Palette } from './render/palette';
import type { MolesStrings } from './strings';

const W = 148;
const H = 58;

/** An arrow from what you do to what comes. */
function arrow(g: CanvasRenderingContext2D, pal: Palette, x: number, y: number): void {
  g.strokeStyle = pal.inkText;
  g.lineWidth = 3;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x + 1, y - 5); g.lineTo(x + 6, y); g.lineTo(x + 1, y + 5); g.stroke();
}
const at = (g: CanvasRenderingContext2D, x: number, y: number, draw: () => void): void => { g.save(); g.translate(x, y); draw(); g.restore(); };
function laughing(g: CanvasRenderingContext2D, pal: Palette, x: number, y: number, rx: number): void {
  at(g, x, y, () => laugher(g, pal, rx));
  // (one mark to each side, clear of its head)
  haha(g, pal, x, y - rx * 0.7, rx * 1.42, 0.4, 0);
}

/** So many laugh one after another, and there is a ball in the barrow. */
const made = (n: number) => (g: CanvasRenderingContext2D, pal: Palette): void => {
  for (let i = 0; i < n; i++) laughing(g, pal, n > 2 ? 15 + (i * 54) / (n - 1) : 24 + i * 34, H - 10 - (i % 2) * (n > 3 ? 24 : 16), n > 2 ? 12.5 : 14);
  arrow(g, pal, 91, H / 2);
  at(g, 122, H - 4, () => { barrowBack(g, pal, 21); at(g, 0, -33, () => giggler(g, pal, 11, 0.8)); barrowFront(g, pal, 21); });
};
/** The ball let go, and the garden laughs with it. */
const goes = (g: CanvasRenderingContext2D, pal: Palette): void => {
  at(g, 24, H / 2 + 2, () => { g.rotate(-0.35); giggler(g, pal, 16, 1); });
  arrow(g, pal, 58, H / 2);
  for (let i = 0; i < 4; i++) laughing(g, pal, 84 + (i % 2) * 40 + (i > 1 ? 8 : 0), i > 1 ? H - 6 : 23, 11.5);
};

function Picture({ draw, label }: { draw: (g: CanvasRenderingContext2D, pal: Palette) => void; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = W * dpr; el.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // (the arrow in the card's own ink: the garden's is white where the garden is black, and the card is not)
    draw(g, { ...readPalette(el), inkText: getComputedStyle(el).color });
  }, [draw]);
  return (
    <li className="flex items-center justify-center rounded-2xl bg-muted px-1 py-0.5">
      <canvas ref={canvas} role="img" aria-label={label} className="h-auto w-37 max-w-full low:w-31" />
    </li>
  );
}
const MADE = [made(2), made(3), made(4)];

/** Laughter that catches, in the start card and the pause: what you do, and what comes. `chain`: how many it takes; `lesson`: the level that first has it, whose short card shows it too. */
export function LaughHow({ t, chain, lesson, className }: { t: MolesStrings; chain: number; lesson?: boolean; className?: string }) {
  return (
    <section aria-label={t.laugh.title} data-lesson={lesson ? '' : undefined} className={cn('low:-my-1.5 [[data-first]_&]:mb-0! [[data-first]_&]:pr-0!', className)}>
      <ul className="grid grid-cols-2 gap-2 max-sm:gap-1.5">
        <Picture draw={MADE[chain - 2] ?? MADE[2]!} label={t.laugh.made(chain)} />
        <Picture draw={goes} label={t.laugh.goes} />
      </ul>
    </section>
  );
}
