import { useEffect, useRef } from 'react';
import { cn } from '@poiana/ui';
import { starPath } from '../kit/canvas';
import { CollectibleSprites } from '../kit/collectibles';
import { HowTitle, drawThen } from '../kit/how';
import { BEE, BIG, COL, HIVE, JAR, KINDS, ROW, type Goal, type LevelDef, type Locale } from './engine/types';
import { EVERY } from './engine/board';
import { HelperArt, RUN } from './render/helpers';
import { readPalette, type Palette } from './render/palette';
import { drawBox, drawLeaf } from './render/things';

/** What calls each helper, drawn as the fruit lie (`f` a fruit), the fruit it is drawn with, and from which level on (GameConfig `specials`) it comes. */
const CALLS: ReadonlyArray<readonly [helper: number, kind: number, rows: readonly string[], from: number]> = [
  [ROW, 3, ['ffff'], 1], [COL, 0, ['f', 'f', 'f', 'f'], 3], [BEE, 1, ['ff', 'ff'], 2],
  [JAR, 4, ['f..', 'f..', 'fff'], 4], [BIG, 5, ['.f.', 'fff', '.f.'], 4], [HIVE, 2, ['fffff'], 5],
];
/** Their words, which only this card needs: in the pictures' order. */
export const CARD_WORDS: Record<Locale, { title: string; how: readonly string[]; together: string; pair: string }> = {
  ro: {
    title: 'Ajutoarele livezii',
    how: ['Patru pe rând: ariciul culege rândul', 'Patru pe coloană: veverița culege coloana', 'Un pătrat: albina zboară la țintă', 'Un L sau un T: borcanul culege în jur', 'O cruce: borcanul mare culege și mai mult', 'Cinci în linie: stupul culege un fel întreg'],
    together: 'Schimbă între ele două ajutoare și fac ceva și mai mare.',
    pair: 'Veverița și borcanul, schimbate între ele: o veveriță uriașă!',
  },
  en: {
    title: 'The orchard’s helpers',
    how: ['Four across: the hedgehog picks the row', 'Four down: the squirrel picks the column', 'A square: the bee flies to the goal', 'An L or a T: the jar picks all round it', 'A cross: the big jar picks even more', 'Five in a line: the hive picks a whole kind'],
    together: 'Swap two helpers with each other and they do something greater.',
    pair: 'The squirrel and the jar, swapped with each other: a giant squirrel!',
  },
};
/** A picture's size, the widest a fruit's place in it may be and how much room the fruit have, and the helper's size: in the table, and alone on the level that brings the helper. */
const SMALL = { w: 92, h: 46, cell: 14, room: 42, size: 40, side: 23 };
const LARGE = { w: 236, h: 104, cell: 25, room: 98, size: 84, side: 58 };

/** What is painted on a small canvas with the game's own art, once: `size` is a helper's. */
interface Easel { g: CanvasRenderingContext2D; sprites: CollectibleSprites; art: HelperArt; pal: Palette; ink: string }
function usePainting(w: number, h: number, size: number, paint: (e: Easel) => void) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const painter = useRef(paint);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = w * dpr; el.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pal = readPalette(el);
    const sprites = new CollectibleSprites(pal.fruit);
    sprites.setScale(dpr);
    const art = new HelperArt(sprites, pal);
    art.setScale(dpr, size);
    painter.current({ g, sprites, art, pal, ink: getComputedStyle(el).color });
  }, [w, h, size]);
  return canvas;
}
const CALM = { shut: false, sway: 0, hop: 0, now: 0, still: true };

/** One picture: the fruit as they have to lie, and who comes. */
function Picture({ call: [helper, kind, rows], label, at }: { call: (typeof CALLS)[number]; label: string; at: typeof SMALL }) {
  const canvas = usePainting(at.w, at.h, at.size, (e) => {
    const wide = rows[0]!.length;
    const u = Math.min(at.cell, at.room / Math.max(rows.length, wide * 0.94));
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'f') e.sprites.draw(e.g, KINDS[kind]!, 'plain', at.side + (x - (wide - 1) / 2) * u, at.h / 2 + (y - (rows.length - 1) / 2) * u, u * 0.44);
    }));
    if (at === LARGE) drawThen(e.g, at.w / 2 + 9, at.h / 2);
    e.art.draw(e.g, helper, kind, at.w - at.side + (at === LARGE ? 6 : 0), at.h / 2, CALM);
  });
  return <canvas ref={canvas} role="img" aria-label={label} className="max-w-full object-contain" style={{ width: at.w, height: at.h }} />;
}

/** Two helpers swapped with each other, and what comes of these two: the squirrel, a giant. */
function PairPicture({ label }: { label: string }) {
  const { w, h } = LARGE;
  const canvas = usePainting(w, h, 54, (e) => {
    const y = h / 2;
    e.art.draw(e.g, COL, 0, 30, y, CALM);
    // and
    e.g.strokeStyle = e.ink; e.g.lineWidth = 3; e.g.lineCap = 'round';
    e.g.beginPath(); e.g.moveTo(57, y); e.g.lineTo(69, y); e.g.moveTo(63, y - 6); e.g.lineTo(63, y + 6); e.g.stroke();
    drawThen(e.g, 134, y);
    e.art.draw(e.g, JAR, 2, 97, y, CALM);
    e.art.part(e.g, COL, RUN, 0, w - 46, y, 1.9);
  });
  return <canvas ref={canvas} role="img" aria-label={label} className="max-w-full object-contain" style={{ width: w, height: h }} />;
}

/** On the level that brings a helper, that one alone and large (0: on the one that brings two together, such a pair): `data-lesson`, so a child's first, short start card shows it too (screens/Play/first.css). It asks for no reading. */
export function HelperLesson({ locale, helper }: { locale: Locale; helper: number }) {
  const n = CALLS.findIndex((c) => c[0] === helper);
  const w = CARD_WORDS[locale];
  return (
    <div data-lesson="">
      {/* (not where the card would scroll for it) */}
      <HowTitle className="mb-2 max-sm:hidden max-sm:in-data-first:block short:hidden">{w.title}</HowTitle>
      <div className="flex justify-center rounded-2xl bg-muted py-2 short:py-0">{n < 0 ? <PairPicture label={w.pair} /> : <Picture call={CALLS[n]!} label={w.how[n]!} at={LARGE} />}</div>
    </div>
  );
}

/** A goal's sign as it stands over the crate, and how many. */
function GoalToken({ goal, n }: { goal: Goal; n: number }) {
  const canvas = usePainting(28, 28, 30, ({ g, sprites, art, pal }) => {
    if (goal.type === 'pick') sprites.draw(g, KINDS[goal.kind]!, 'plain', 14, 14, 12);
    else if (goal.type === 'leaves') drawLeaf(g, pal, 14, 14, 11);
    else if (goal.type === 'crates') drawBox(g, pal, 2, 2, 24);
    else if (goal.type === 'help') art.draw(g, ROW, 3, 14, 14, CALM);
    else { g.fillStyle = pal.gold; g.beginPath(); starPath(g, 14, 15, 13); g.fill(); }
  });
  return <span className="flex items-center gap-1.5"><canvas ref={canvas} style={{ width: 28, height: 28 }} />{n}</span>;
}
/** The goals of a level in one line of pictures: a child's first, short start card has room for one line, and would name one goal of three. */
export function GoalTokens({ level }: { level: LevelDef }) {
  return <span className="flex items-center gap-4">{level.goals.map((g, k) => <GoalToken key={k} goal={g} n={g.type === 'leaves' ? level.shape.join('').replace(/[^~A-F]/g, '').length : g.n} />)}</span>;
}

/** The orchard's helpers in the start card and under a pause, those this crate knows (`known`; endless: all): what you lay in line, and who comes; and in words what to do with them (`go`; endless, whose card is long already, leaves them out). */
export function HelperCards({ locale, go, known = EVERY }: { locale: Locale; go?: string; known?: number }) {
  const w = CARD_WORDS[locale];
  return (
    <section aria-label={w.title} className="grid gap-2">
      {/* (on a phone on its side the stars under it lay past the edge: the pictures say it without a title, and smaller) */}
      <HowTitle className="short:hidden">{w.title}</HowTitle>
      <ul className={cn('grid gap-2 max-sm:gap-1.5 short:gap-1.5 short:[&_canvas]:h-[38px]! short:[&_canvas]:w-auto!', known > 1 && 'grid-cols-3')}>
        {CALLS.map((call, n) => call[3] <= known && (
          <li key={call[0]} className="flex items-center justify-center rounded-2xl bg-muted py-1 short:py-0"><Picture call={call} label={w.how[n]!} at={SMALL} /></li>
        ))}
      </ul>
      {go && <p className="text-small leading-snug font-bold text-muted-foreground short:text-caption">{go}{known > 3 && ` ${w.together}`}</p>}
    </section>
  );
}
