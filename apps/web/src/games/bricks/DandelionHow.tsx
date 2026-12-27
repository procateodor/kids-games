import { useEffect, useRef } from 'react';
import { cn } from '@poiana/ui';
import { TAU, slab } from '../kit/canvas';
import { HAND } from '../kit/firstKeys';
import { plant, puff, seedAt } from './render/dandelion';
import { readPalette, type Palette } from './render/palette';
import type { BricksStrings } from './strings';

const W = 148;
const H = 62;
const at = (g: CanvasRenderingContext2D, x: number, y: number, draw: () => void): void => { g.save(); g.translate(x, y); draw(); g.restore(); };

function arrow(g: CanvasRenderingContext2D, pal: Palette, x: number, y: number): void {
  g.strokeStyle = pal.inkText; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.moveTo(x + 1, y - 5); g.lineTo(x + 6, y); g.lineTo(x + 1, y + 5); g.stroke();
}
function block(g: CanvasRenderingContext2D, pal: Palette, x: number, y: number, hue: number, gone = false): void {
  const t = pal.hues[hue]!;
  if (!gone) { slab(g, x - 7.5, y - 4, 15, 6.5, 2, t.face, t.edge, 1.8); return; }
  // one that is no more: its two halves, falling apart
  g.fillStyle = t.face;
  for (const d of [-1, 1]) at(g, x + d * 5, y, () => { g.rotate(d * 0.5); g.beginPath(); g.roundRect(-3.2, -2.6, 6.4, 5.2, 1.2); g.fill(); });
}
function ball(g: CanvasRenderingContext2D, pal: Palette, x: number, y: number): void {
  g.fillStyle = pal.ball.ring; g.beginPath(); g.arc(x, y, 4.6, 0, TAU); g.fill();
  g.fillStyle = pal.ball.face; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill();
  g.fillStyle = pal.ball.stripe; g.fillRect(x - 3.3, y - 1.1, 6.6, 2.2);
}
const paddle = (g: CanvasRenderingContext2D, pal: Palette, x: number, y: number): void => slab(g, x - 17, y, 34, 5, 2.5, pal.looks.plank.face, pal.looks.plank.edge, 2);

/** Four blocks in one flight, up and down between them, and a dandelion stands on the paddle. */
function made(g: CanvasRenderingContext2D, pal: Palette): void {
  const way = [[12, 56], [22, 22], [33, 34], [45, 14], [57, 26], [66, 50]] as const;
  g.strokeStyle = pal.ball.edge; g.lineWidth = 2; g.setLineDash([1, 4.5]); g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); way.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]);
  [[20, 15, 0], [35, 40, 1], [45, 8, 2], [60, 19, 4]].forEach(([x, y, h]) => block(g, pal, x!, y!, h!, true));
  ball(g, pal, 66, 50);
  arrow(g, pal, 87, H / 2);
  at(g, 131, 52, () => plant(g, pal, 27, 1));
  paddle(g, pal, 122, 51);
}
/** A tap on the paddle while the ball is by the wall, and the seeds fly to the blocks. */
function goes(g: CanvasRenderingContext2D, pal: Palette): void {
  at(g, 25, 43, () => plant(g, pal, 22, 1, 1));
  paddle(g, pal, 17, 42);
  // the hand that taps it
  at(g, 24, 44, () => { g.scale(0.42, 0.42); g.translate(-18, -1); const p = new Path2D(HAND); g.lineJoin = 'round'; g.strokeStyle = pal.ball.ring; g.lineWidth = 5; g.stroke(p); g.fillStyle = pal.gold.face; g.fill(p); });
  arrow(g, pal, 55, H / 2);
  const c = [106, 44] as const;
  [[74, 26, 4], [84, 11, 3], [98, 8, 2], [114, 8, 1], [128, 11, 0], [138, 26, 5]].forEach(([x, y, h]) => {
    block(g, pal, x!, y!, h!);
    const dx = x! - c[0]; const dy = y! - c[1]; const l = Math.hypot(dx, dy);
    at(g, c[0] + dx * 0.56, c[1] + dy * 0.56, () => { g.rotate(Math.atan2(dy, dx) + Math.PI / 2); if (l) seedAt(g, pal, 6.5); });
  });
  at(g, c[0], c[1], () => puff(g, pal, 7));
  ball(g, pal, c[0] + 13, c[1] + 7);
}

function Picture({ draw, label }: { draw: (g: CanvasRenderingContext2D, pal: Palette) => void; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = W * dpr; el.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // (the arrow in the card's own ink: the field's is white where the field is black, and the card is not)
    draw(g, { ...readPalette(el), inkText: getComputedStyle(el).color });
  }, [draw]);
  return (
    <li className="flex items-center justify-center rounded-2xl bg-muted px-1 py-0.5">
      <canvas ref={canvas} role="img" aria-label={label} className="h-auto w-37 max-w-full low:w-31" />
    </li>
  );
}

/** The dandelion, in the start card and the pause: what you do, and what comes. `lesson`: the level that first has it, whose short card shows it too. */
export function DandelionHow({ t, lesson, className }: { t: BricksStrings; lesson?: boolean; className?: string }) {
  return (
    <section aria-label={t.dandelion.title} data-lesson={lesson ? '' : undefined} className={cn('[[data-first]_&]:pr-0!', className)}>
      <ul className="grid grid-cols-2 gap-2 max-sm:gap-1.5">
        <Picture draw={made} label={t.dandelion.made} />
        <Picture draw={goes} label={t.dandelion.goes} />
      </ul>
    </section>
  );
}
