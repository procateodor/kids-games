import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Character, type CharacterId } from '@poiana/ui';
import type { RoomSpec } from '../../kit/rooms';
import { useBack } from '../../kit/run';
import { readSceneryPalette, type SceneryPalette } from '../../kit/scenery';
import { pathOf } from '../engine/shapes';
import type { Picture } from '../engine/types';
import { drawLife, paintHome, type Home as HomeSpec } from '../render/home';
import type { Box, Layout, Opened } from './layout';

/**
 * The place of a finished picture on the board (render/home.ts paints it). The white card opens into it: from the
 * card's own edges out over the empty tray, while the picture, now with a white edge as a sticker has, draws back to
 * stand in it. Under reduced motion the place is simply there. Only looked at: nothing here takes the focus.
 */

/** The opening: after the last piece has landed; the picture's own move takes as long (ui/Board.tsx). */
export const OPENS = { delay: 330, duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' } as const;

const rect = (b: Box): CSSProperties => ({ left: b.x, top: b.y, width: b.w, height: b.h });

/** A canvas as large as its box, up to two device pixels to a CSS pixel; null where there is none (a test). */
function sized(cv: HTMLCanvasElement | null, w: number, h: number): CanvasRenderingContext2D | null {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return null;
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1, Math.sqrt(3_000_000 / (w * h))));
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export interface HomeProps { home: HomeSpec; at: Opened; l: Layout; still: boolean }

/** What lies under the picture: the place, painted once, and a chapter's friends who have come to see its last picture. */
export function HomeGround({ home, at, l, still, feast, friends }: HomeProps & { feast?: RoomSpec; friends: readonly CharacterId[] }) {
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const { scene, view } = at;
  const back = useBack();
  useLayoutEffect(() => {
    const ctx = sized(cv.current, scene.w, scene.h);
    if (ctx && root.current) paintHome(ctx, scene.w, scene.h, home, readSceneryPalette(root.current), view, feast);
    // (a new size is a new layout, and with it a new view)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [home, scene.w, scene.h, view.x, view.y, view.k, back]);
  useLayoutEffect(() => {
    const el = root.current;
    if (still || !el || typeof el.animate !== 'function') return;
    const card = `inset(0px ${scene.w - l.card.w}px ${scene.h - l.card.h}px 0px round 22px)`;
    el.animate([{ clipPath: card, opacity: 0 }, { clipPath: card, opacity: 1, offset: 0.25 }, { clipPath: 'inset(0px 0px 0px 0px round 22px)', opacity: 1 }], OPENS);
    cv.current?.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], OPENS);
    // (it opens once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const size = Math.round(Math.min(scene.w * 0.2, scene.h * 0.17, 110));
  return (
    <div ref={root} aria-hidden data-home className="absolute overflow-hidden rounded-3xl bg-card slab-border" style={rect(scene)}>
      <canvas ref={cv} className="absolute inset-0 size-full" style={{ transformOrigin: `${view.x + view.w / 2}px ${view.y + view.h}px` }} />
      {friends.map((who, i) => (
        <span key={who} className={still ? 'absolute' : 'absolute animate-pop'} style={{ left: i ? scene.w - size - 8 : 8, bottom: 12, animationDelay: `${900 + i * 160}ms` }}>
          <Character who={who} pose="celebrate" size={size} motion={!still} shadow />
        </span>
      ))}
    </div>
  );
}

/** What moves over the picture. `moving` is off under reduced motion and behind a panel: then it stands as it is. */
export function HomeLife({ home, at, moving, feast }: Omit<HomeProps, 'l' | 'still'> & { moving: boolean; feast: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const spent = useRef(0);
  const { scene, view } = at;
  const back = useBack();
  useEffect(() => {
    const ctx = sized(cv.current, scene.w, scene.h);
    if (!ctx || !cv.current) return undefined;
    const pal: SceneryPalette = readSceneryPalette(cv.current);
    const draw = (t: number) => { ctx.clearRect(0, 0, scene.w, scene.h); drawLife(ctx, scene.w, scene.h, home, pal, view, t, feast); };
    if (!moving) { draw(spent.current || 1.2); return undefined; }
    if (!spent.current) cv.current.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: OPENS.delay + 150, fill: 'backwards' });
    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      if (last) spent.current += Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(spent.current);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [home, moving, feast, scene.w, scene.h, view.x, view.y, view.k, back]);
  return <canvas ref={cv} aria-hidden data-life className="pointer-events-none absolute z-[72] rounded-3xl" style={rect(scene)} />;
}

/** The white edge round a finished picture, as a sticker has: all its shapes in one, a little larger. It is why a green tree is seen on green grass. */
export function StickerEdge({ picture, at }: { picture: Picture; at: Box }) {
  return (
    <svg aria-hidden data-edge viewBox={`0 0 ${picture.w} ${picture.h}`} className="pointer-events-none absolute overflow-visible" style={{ ...rect(at), zIndex: 4 }}>
      <g fill="#fff" stroke="#fff" strokeWidth={11} strokeLinejoin="round">
        {picture.slots.map((slot, i) => <path key={i} d={pathOf(slot.shape, slot.w, slot.h)} transform={`translate(${slot.x} ${slot.y}) rotate(${slot.rot * 90})`} vectorEffect="non-scaling-stroke" />)}
      </g>
    </svg>
  );
}
