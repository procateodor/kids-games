import { useEffect, useRef } from 'react';
import { TAU } from '../kit/canvas';
import { newFace, drawFriend } from '../kit/cast';
import { HAND } from '../kit/firstKeys';
import { HowTitle, drawThen } from '../kit/how';
import { drawAir } from './render/air';
import { readPalette, type Palette } from './render/palette';
import { drawColour, drawPad } from './render/renderer';
import type { BubblesStrings } from './strings';

const W = 92;
const H = 56;
type Paint = (g: CanvasRenderingContext2D, pal: Palette, n: number) => void;

const kept = (g: CanvasRenderingContext2D, pal: Palette, x: number) => { drawPad(g, x, 43, 14, pal.looks.pad, 2.2); drawAir(g, pal, x, 34, 9, 0.1); };
const oac = (g: CanvasRenderingContext2D, x: number) => { const f = newFace(); f.mood = 2; f.lookY = -0.8; drawFriend(g, 'oac', x, 46, 7.5, f); };

/** The bubbles of a haul, a bunch of `n`: rows that get shorter downwards, as many as they need. */
const ROWS: Record<number, readonly number[]> = { 6: [3, 2, 1], 10: [4, 3, 2, 1], 12: [5, 4, 3] };

/** So many of a kind and a breath on the leaf; the leaf tapped; two of them in one. */
const PICTURES: readonly Paint[] = [
  (g, pal, n) => {
    const rows = ROWS[n] ?? ROWS[6]!;
    const w = 42 / rows[0]!;
    rows.forEach((many, r) => {
      for (let i = 0; i < many; i++) {
        const [x, y] = [23 + (i - (many - 1) / 2) * w, 26 + (r - (rows.length - 1) / 2) * w * 0.86];
        drawColour(g, pal, 1, x, y, w * 0.485);
        g.strokeStyle = pal.gold; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y - 0.4, w * 0.54, 0, TAU); g.stroke();
      }
    });
    drawThen(g, 52, 28); kept(g, pal, 75);
  },
  (g, pal) => {
    kept(g, pal, 17);
    g.save(); g.translate(20, 37); g.scale(0.42, 0.42); g.translate(-18, -3);
    const hand = new Path2D(HAND); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(hand); g.fillStyle = '#ffb900'; g.fill(hand); g.restore();
    drawThen(g, 46, 28);
    oac(g, 72); drawAir(g, pal, 72, 25, 11, 0.1);
  },
  (g, pal) => {
    drawPad(g, 21, 43, 17, pal.looks.pad, 2.2); drawAir(g, pal, 12.5, 33, 8.5, 0.1); drawAir(g, pal, 29.5, 33, 8.5, 0.1);
    drawThen(g, 47, 28);
    oac(g, 73); drawAir(g, pal, 73, 20, 17, 0.1);
  },
];

function Picture({ paint, n, label }: { paint: Paint; n: number; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = W * dpr; el.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(g, readPalette(el), n);
  }, [paint, n]);
  return (
    <li className="flex items-center justify-center rounded-2xl bg-muted px-1.5 py-1.5">
      <canvas ref={canvas} role="img" aria-label={label} className="max-w-full object-contain" style={{ width: W, height: H }} />
    </li>
  );
}

/** The long breath on the start card, in pictures: what you do, and what comes. */
export function BreathCard({ t, n, lesson }: { t: BubblesStrings; /** So many bubbles leave one. */ n: number; /** On the level that first has it: the short card shows it too (Play/first.css). */ lesson?: boolean }) {
  const w = t.breathCard;
  const how = w.how(n);
  return (
    <section aria-label={w.title} data-lesson={lesson || undefined} className="grid gap-2">
      <HowTitle>{w.title}</HowTitle>
      <ul className="grid grid-cols-3 gap-2 max-sm:gap-1.5">
        {PICTURES.map((paint, i) => <Picture key={how[i]} paint={paint} n={n} label={how[i]!} />)}
      </ul>
    </section>
  );
}
