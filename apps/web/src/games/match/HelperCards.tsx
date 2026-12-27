import { useEffect, useRef } from 'react';
import { CollectibleSprites } from '../kit/collectibles';
import { BEE, BIG, COL, HIVE, JAR, KINDS, ROW } from './engine/types';
import { HelperArt } from './render/helpers';
import { readPalette } from './render/palette';
import type { MatchStrings } from './strings';

/** What calls each helper, drawn as the fruit lie (`f` a fruit), and the fruit it is drawn with. */
const CALLS: ReadonlyArray<readonly [helper: number, kind: number, rows: readonly string[]]> = [
  [ROW, 3, ['ffff']], [COL, 0, ['f', 'f', 'f', 'f']], [BEE, 1, ['ff', 'ff']],
  [JAR, 4, ['f..', 'f..', 'fff']], [BIG, 5, ['.f.', 'fff', '.f.']], [HIVE, 2, ['fffff']],
];
const W = 92;
const H = 46;

/** One small picture: the fruit as they have to lie, and who comes. It is painted once, in the game's own art. */
function Picture({ helper, kind, rows, label }: { helper: number; kind: number; rows: readonly string[]; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = W * dpr; el.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pal = readPalette(el);
    const sprites = new CollectibleSprites(pal.fruit);
    sprites.setScale(dpr);
    const art = new HelperArt(sprites, pal);
    art.setScale(dpr, 40);
    const wide = rows[0]!.length;
    const u = Math.min(14, 42 / Math.max(rows.length, wide * 0.94));
    rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'f') sprites.draw(g, KINDS[kind]!, 'plain', 23 + (x - (wide - 1) / 2) * u, H / 2 + (y - (rows.length - 1) / 2) * u, u * 0.44);
    }));
    art.draw(g, helper, kind, W - 23, H / 2, { shut: false, sway: 0, hop: 0, now: 0, still: true });
  }, [helper, kind, rows]);
  return (
    <li className="flex items-center justify-center rounded-2xl bg-muted py-1">
      <canvas ref={canvas} role="img" aria-label={label} className="max-w-full object-contain" style={{ width: W, height: H }} />
    </li>
  );
}

/** The orchard's helpers in the start card: what you lay in line, and who comes; and in words what to do with them (endless, whose card is long already, leaves them out). */
export function HelperCards({ t, words }: { t: MatchStrings; words: boolean }) {
  return (
    <section aria-label={t.helpers.title} className="grid gap-2">
      <h3 className="text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase">{t.helpers.title}</h3>
      <ul className="grid grid-cols-3 gap-2 max-sm:gap-1.5">
        {CALLS.map(([helper, kind, rows]) => <Picture key={helper} helper={helper} kind={kind} rows={rows} label={t.helpers.how(helper)} />)}
      </ul>
      {words && <p className="text-small font-bold text-muted-foreground">{t.helpers.go} {t.helpers.together}</p>}
    </section>
  );
}
