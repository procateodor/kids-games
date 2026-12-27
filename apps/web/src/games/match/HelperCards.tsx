import { useEffect, useRef } from 'react';
import { cn } from '@poiana/ui';
import { CollectibleSprites } from '../kit/collectibles';
import { BEE, BIG, COL, HIVE, JAR, KINDS, ROW, type Locale } from './engine/types';
import { EVERY } from './engine/board';
import { HelperArt } from './render/helpers';
import { readPalette } from './render/palette';

/** What calls each helper, drawn as the fruit lie (`f` a fruit), the fruit it is drawn with, and from which level on (GameConfig `specials`) it comes. */
const CALLS: ReadonlyArray<readonly [helper: number, kind: number, rows: readonly string[], from: number]> = [
  [ROW, 3, ['ffff'], 1], [COL, 0, ['f', 'f', 'f', 'f'], 3], [BEE, 1, ['ff', 'ff'], 2],
  [JAR, 4, ['f..', 'f..', 'fff'], 4], [BIG, 5, ['.f.', 'fff', '.f.'], 4], [HIVE, 2, ['fffff'], 5],
];
/** Their words, which only this card needs: in the pictures' order. */
export const CARD_WORDS: Record<Locale, { title: string; how: readonly string[]; together: string }> = {
  ro: {
    title: 'Ajutoarele livezii',
    how: ['Patru pe rând: ariciul culege rândul', 'Patru pe coloană: veverița culege coloana', 'Un pătrat: albina zboară la țintă', 'Un L sau un T: borcanul culege în jur', 'O cruce: borcanul mare culege și mai mult', 'Cinci în linie: stupul culege un fel întreg'],
    together: 'Schimbă între ele două ajutoare și fac ceva și mai mare.',
  },
  en: {
    title: 'The orchard’s helpers',
    how: ['Four across: the hedgehog picks the row', 'Four down: the squirrel picks the column', 'A square: the bee flies to the goal', 'An L or a T: the jar picks all round it', 'A cross: the big jar picks even more', 'Five in a line: the hive picks a whole kind'],
    together: 'Swap two helpers with each other and they do something greater.',
  },
};
/** A picture's size, the widest a fruit's place in it may be and how much room the fruit have, and the helper's size: in the table, and alone on the level that brings the helper. */
const SMALL = { w: 92, h: 46, cell: 14, room: 42, size: 40, side: 23 };
const LARGE = { w: 236, h: 104, cell: 25, room: 98, size: 84, side: 58 };

/** One picture: the fruit as they have to lie, and who comes. It is painted once, in the game's own art. */
function Picture({ call: [helper, kind, rows], label, at }: { call: (typeof CALLS)[number]; label: string; at: typeof SMALL }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = at.w * dpr; el.height = at.h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pal = readPalette(el);
    const sprites = new CollectibleSprites(pal.fruit);
    sprites.setScale(dpr);
    const art = new HelperArt(sprites, pal);
    art.setScale(dpr, at.size);
    const wide = rows[0]!.length;
    const u = Math.min(at.cell, at.room / Math.max(rows.length, wide * 0.94));
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'f') sprites.draw(g, KINDS[kind]!, 'plain', at.side + (x - (wide - 1) / 2) * u, at.h / 2 + (y - (rows.length - 1) / 2) * u, u * 0.44);
    }));
    if (at === LARGE) {
      // (small enough to be a sign between the two, not a third thing to look at)
      const x = at.w / 2 + 9;
      const y = at.h / 2;
      g.strokeStyle = getComputedStyle(el).color;
      g.lineWidth = 4; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x - 6, y - 9); g.lineTo(x + 4, y); g.lineTo(x - 6, y + 9); g.stroke();
    }
    art.draw(g, helper, kind, at.w - at.side + (at === LARGE ? 6 : 0), at.h / 2, { shut: false, sway: 0, hop: 0, now: 0, still: true });
  }, [helper, kind, rows, at]);
  return <canvas ref={canvas} role="img" aria-label={label} className="max-w-full object-contain" style={{ width: at.w, height: at.h }} />;
}

/** On the level that brings a helper, that one alone and large: `data-lesson`, so a child's first, short start card shows it too (screens/Play/first.css). It asks for no reading. */
export function HelperLesson({ locale, helper }: { locale: Locale; helper: number }) {
  const n = CALLS.findIndex((c) => c[0] === helper);
  if (n < 0) return null;
  return <div data-lesson="" className="flex justify-center rounded-2xl bg-muted py-2 text-muted-foreground"><Picture call={CALLS[n]!} label={CARD_WORDS[locale].how[n]!} at={LARGE} /></div>;
}

/** The orchard's helpers in the start card and under a pause, those this crate knows (`known`; endless: all): what you lay in line, and who comes; and in words what to do with them (`go`; endless, whose card is long already, leaves them out). */
export function HelperCards({ locale, go, known = EVERY }: { locale: Locale; go?: string; known?: number }) {
  const w = CARD_WORDS[locale];
  return (
    <section aria-label={w.title} className="grid gap-2">
      <h3 className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{w.title}</h3>
      <ul className={cn('grid gap-2 max-sm:gap-1.5', known > 1 && 'grid-cols-3')}>
        {CALLS.map((call, n) => call[3] <= known && (
          <li key={call[0]} className="flex items-center justify-center rounded-2xl bg-muted py-1"><Picture call={call} label={w.how[n]!} at={SMALL} /></li>
        ))}
      </ul>
      {go && <p className="text-small font-bold text-muted-foreground">{go}{known > 3 && ` ${w.together}`}</p>}
    </section>
  );
}
