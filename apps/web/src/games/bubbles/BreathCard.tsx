import { useEffect, useRef } from 'react';
import { TAU } from '../kit/canvas';
import { newFace, drawFriend } from '../kit/cast';
import { HAND } from '../kit/firstKeys';
import { drawAir } from './render/breath';
import { readPalette, type Palette } from './render/palette';
import { drawColour, drawPad } from './render/renderer';
import type { BubblesStrings } from './strings';

const W = 92;
const H = 56;
type Paint = (g: CanvasRenderingContext2D, pal: Palette) => void;

const kept = (g: CanvasRenderingContext2D, pal: Palette, x: number) => { drawPad(g, x, 43, 14, pal.looks.pad, 2.2); drawAir(g, pal, x, 34, 9, 0.1); };
/** A small arrow: and then. */
const then = (g: CanvasRenderingContext2D, pal: Palette, x: number) => {
  g.strokeStyle = pal.aim; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - 4, 28); g.lineTo(x + 4, 28); g.moveTo(x + 0.5, 24.2); g.lineTo(x + 4.4, 28); g.lineTo(x + 0.5, 31.8); g.stroke();
};
const oac = (g: CanvasRenderingContext2D, x: number) => { const f = newFace(); f.mood = 2; f.lookY = -0.8; drawFriend(g, 'oac', x, 46, 7.5, f); };

/** Six of a kind and a breath on the leaf; the leaf tapped; two of them in one. */
const PICTURES: readonly Paint[] = [
  (g, pal) => {
    for (const [x, y] of [[9, 14], [23, 14], [37, 14], [16, 26], [30, 26], [23, 38]] as const) {
      drawColour(g, pal, 1, x, y, 6.8);
      g.strokeStyle = pal.gold; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y - 0.4, 7.6, 0, TAU); g.stroke();
    }
    then(g, pal, 52); kept(g, pal, 75);
  },
  (g, pal) => {
    kept(g, pal, 17);
    g.save(); g.translate(20, 37); g.scale(0.42, 0.42); g.translate(-18, -3);
    const hand = new Path2D(HAND); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(hand); g.fillStyle = '#ffb900'; g.fill(hand); g.restore();
    then(g, pal, 43);
    oac(g, 72); drawAir(g, pal, 72, 25, 11, 0.1);
  },
  (g, pal) => {
    drawPad(g, 21, 43, 17, pal.looks.pad, 2.2); drawAir(g, pal, 12.5, 33, 8.5, 0.1); drawAir(g, pal, 29.5, 33, 8.5, 0.1);
    then(g, pal, 47);
    oac(g, 73); drawAir(g, pal, 73, 20, 17, 0.1);
  },
];

function Picture({ paint, label }: { paint: Paint; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = W * dpr; el.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(g, readPalette(el));
  }, [paint]);
  return (
    <li className="flex items-center justify-center rounded-2xl bg-muted py-1">
      <canvas ref={canvas} role="img" aria-label={label} className="max-w-full object-contain" style={{ width: W, height: H }} />
    </li>
  );
}

/** The long breath on the start card, in pictures: what you do, and what comes. */
export function BreathCard({ t }: { t: BubblesStrings }) {
  const w = t.breathCard;
  return (
    <section aria-label={w.title} className="grid gap-2">
      <h3 className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{w.title}</h3>
      <ul className="grid grid-cols-3 gap-2 max-sm:gap-1.5">
        {PICTURES.map((paint, i) => <Picture key={w.how[i]} paint={paint} label={w.how[i]!} />)}
      </ul>
    </section>
  );
}
