import { useEffect, useRef } from 'react';
import { readPalette, type Palette } from '../render/palette';
import { drawSeed, drawSprout, drawSun } from '../render/sun';
import type { BlocksStrings } from '../strings';

const W = 136;
const H = 60;
/** A place of the small plots, in pixels. */
const C = 11;
type G = CanvasRenderingContext2D;
type Paint = (g: G, pal: Palette) => void;

const place = (g: G, x: number, y: number, face: string, lip: string) => {
  g.fillStyle = lip; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, C - 1, C - 1, 2.6); g.fill();
  g.fillStyle = face; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, C - 1, C - 2.4, 2.6); g.fill();
};
/** A small plot, a letter a place: `.` earth, a digit a seedling, `f` a place in bloom. */
const plot = (g: G, pal: Palette, x0: number, y0: number, lines: readonly string[]) => lines.forEach((line, y) => [...line].forEach((c, x) => {
  const px = x0 + x * C;
  const py = y0 + y * C;
  if (c === '.' || c === 'f') place(g, px, py, pal.soil, pal.soilDeep);
  else place(g, px, py, pal.face[Number(c)]!, pal.lip[Number(c)]!);
  if (c === 'f') { g.save(); g.translate(px + C / 2, py + C * 0.98); g.scale(1.15, 1.15); drawSprout(g, pal, C); g.restore(); }
}));
const sun = (g: G, pal: Palette, x: number, y: number, u: number, mouth: 0 | 1 | 2) => { g.save(); g.translate(x, y); drawSun(g, pal, u, { x: 0, y: 0, mouth, blink: 0, turn: 0 }); g.restore(); };
/** A small arrow: and then. */
const then = (g: G, pal: Palette, x: number) => {
  g.strokeStyle = pal.ring; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(x - 4.5, 30); g.lineTo(x + 4.5, 30); g.moveTo(x + 0.7, 25.8); g.lineTo(x + 5, 30); g.lineTo(x + 0.7, 34.2); g.stroke();
};

/** Two rows done with one patch, and what grows there; its row done, and what it sows. */
const PICTURES: readonly Paint[] = [
  (g, pal) => {
    plot(g, pal, 4, 14, ['.....', '.....', '11.22', '77.44']);
    // the patch on its way down to the gap in both
    g.fillStyle = pal.shadow; g.beginPath(); g.roundRect(4 + 2 * C + 1.5, 14 + C * 0.8, C, C * 2, 3); g.fill();
    for (const y of [0, 1]) place(g, 4 + 2 * C, 4 + y * C, pal.face[2]!, pal.lip[2]!);
    g.strokeStyle = pal.ring; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(4 + 2.5 * C, 28.5); g.lineTo(4 + 2.5 * C, 34); g.moveTo(4 + 2.1 * C, 31.4); g.lineTo(4 + 2.5 * C, 35); g.lineTo(4 + 2.9 * C, 31.4); g.stroke();
    then(g, pal, 72);
    sun(g, pal, 108, 31, 44, 0);
  },
  (g, pal) => {
    plot(g, pal, 4, 8, ['.....', '.....', '11222', '.....']);
    sun(g, pal, 4 + 1.5 * C, 8 + 2.45 * C, 19, 1);
    then(g, pal, 71);
    plot(g, pal, 81, 8, ['.f...', '.f...', 'fffff', '.f...']);
    g.strokeStyle = pal.rim; g.lineWidth = 1.6;
    g.beginPath(); g.roundRect(81 + C, 8, C, C * 4, 3); g.roundRect(81, 8 + C * 2, C * 5, C, 3); g.stroke();
    sun(g, pal, 81 + 1.5 * C, 8 + 2.45 * C, 19, 2);
    drawSeed(g, pal, 81 + 2.6 * C, 8 + 1.2 * C, 2.4, 0.9);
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
    <li className="flex items-center justify-center rounded-2xl bg-muted px-1.5 py-1.5">
      <canvas ref={canvas} role="img" aria-label={label} className="max-w-full object-contain" style={{ width: W, height: H }} />
    </li>
  );
}

/** The sunflower on the start card, in pictures: what you do, and what comes. */
export function SunCard({ t, lesson }: { t: BlocksStrings; /** On the level that first has it: the short card shows it too (Play/first.css). */ lesson?: boolean }) {
  const w = t.sun;
  return (
    <section aria-label={w.title} data-lesson={lesson || undefined} className="grid gap-2">
      <h3 className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{w.title}</h3>
      <ul className="grid grid-cols-2 gap-2">
        {PICTURES.map((paint, i) => <Picture key={w.how[i]} paint={paint} label={w.how[i]!} />)}
      </ul>
    </section>
  );
}
