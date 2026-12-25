import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn, type CharacterId } from '@poiana/ui';
import { BasketPart, BlanketPart, BuntingPart, BushPart, ButterflyPart, DuckPart, FlowerPart, ReedsPart, TreePart, drift } from './art';
import { INK, LeafPart, LilyPart, SIDE, WHITE_LILY } from './lily';
import { PlayerFace } from './Face';
import { SIDES, type Side, type Way } from './match';
import { hopMs, leaps, planPond, speck, stopAt, waves, type LaidBy, type PondPlan, type Spot, type Standing } from './pondPlan';
import type { Faces, Who } from './store';
import { useSize } from './useSize';

/*
 * The pond between two turns, seen from the bank they set off from: the two friends on their lilies, the water, and
 * the picnic that waits on the other side. It is one place through the whole match: what a turn has opened, its friend
 * hops over at once, so how the match stands is seen and not told.
 */

export interface PondProps extends Standing {
  way: Way;
  /** How long a lane, or the bridge, is. */
  lilies: number;
  faces: Faces;
  /** The one whose turn it is steps forward, the other looks on. */
  forward: Side | null;
  /** The butterfly that chooses who begins: over both, then on one. */
  butterfly?: 'flies' | Side | null;
  /** The friend who brings what the bridge lacks. */
  helper?: CharacterId | null;
  /** It blows across, before the last round of a race. */
  wind?: boolean;
  still: boolean;
  /** A friend comes down on a lily: the how-manieth of this walk. */
  onHop?(n: number): void;
  /** Its padding at the top is what the page's own keys take of the pond: nobody hops there. */
  className?: string;
}

export function Pond({ way, lilies, faces, at, laid, forward, butterfly = null, helper = null, wind = false, still, onHop, className }: PondProps) {
  const box = useRef<HTMLDivElement>(null);
  const [w, h, top] = useSize(box);
  const plan = w > 0 && h > 0 ? planPond(way, lilies, w, h, top) : null;
  return (
    <div ref={box} aria-hidden className={cn('relative size-full overflow-hidden', className)}>
      {plan && (
        <>
          <Ground plan={plan} w={w} h={h} top={top} still={still} />
          <Lilies plan={plan} way={way} at={at} laid={laid} still={still} w={w} h={h} />
          {SIDES.map((side) => (
            <Hopper key={side} side={side} who={faces[side]} plan={plan} at={at[side]} still={still} forward={forward} onHop={onHop} />
          ))}
          {helper && <Helper who={helper} plan={plan} at={laid.lastIndexOf('friend')} still={still} />}
          {wind && !still && <Wind tall={plan.tall} w={w} h={h} />}
          {butterfly && <Butterfly plan={plan} on={butterfly} still={still} />}
        </>
      )}
    </div>
  );
}

/* ---------- the friends ---------- */

/** The rig stands on its feet at this share of its height. */
const FEET = 106 / 120;
const place = (x: number, y: number, sx: number, sy: number) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;

function Hopper({ side, who, plan, at, still, forward, onHop }: { side: Side; who: Who; plan: PondPlan; at: number; still: boolean; forward: Side | null; onHop?(n: number): void }) {
  const el = useRef<HTMLDivElement>(null);
  const stops = plan.stops[side];
  const stop = Math.min(at, stops.length - 1);
  const was = useRef(stop);
  const hop = useRef(onHop);
  useEffect(() => { hop.current = onHop; });
  const [arrived, setArrived] = useState(0);
  useLayoutEffect(() => {
    const from = was.current;
    was.current = stop;
    const n = Math.abs(stop - from);
    if (!n) return;
    const timers = [window.setTimeout(() => setArrived((k) => k + 1), still ? 0 : n * hopMs(n))];
    if (!still && typeof el.current?.animate === 'function') {
      const ms = hopMs(n);
      el.current.animate(
        leaps(stops, from, stop, plan.friend * 0.42).map((l) => ({ transform: place(l.x, l.y, l.sx, l.sy), offset: l.at, easing: l.falls ? 'cubic-bezier(.5,0,.9,.6)' : 'cubic-bezier(.1,.5,.5,1)' })),
        { duration: ms * n },
      );
      for (let i = 1; i <= n; i++) timers.push(window.setTimeout(() => hop.current?.(i), ms * i));
    }
    return () => { for (const t of timers) window.clearTimeout(t); };
    // (a pond that is laid out anew puts the friends in their places, it does not send them on their way again)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop]);
  const spot = stops[stop]!;
  const size = plan.friend;
  const up = forward === side;
  return (
    <div ref={el} data-hopper={side} className="absolute top-0 left-0" style={{ transform: place(spot.x, spot.y, spot.scale, spot.scale), zIndex: Math.round(spot.y) + (up ? 1 : 0) }}>
      <div className={cn('absolute transition-[scale,opacity] duration-300 ease-(--ease-spring)', forward && !up && 'scale-88')}
        style={{ left: -size / 2, top: -size * FEET, width: size, height: size, transformOrigin: `50% ${FEET * 100}%` }}>
        <PlayerFace who={who} size={size} still={still} react={arrived} pose={up ? 'wave' : 'idle'} flip={side === 'right' && !up} className="drop-shadow-[0_2px_0_rgb(0_0_0/.12)]" />
      </div>
    </div>
  );
}

/** Another of the friends, in the water beside the lilies they have brought. */
function Helper({ who, plan, at, still }: { who: Who; plan: PondPlan; at: number; still: boolean }) {
  const spot = plan.stops.left[Math.max(1, at)]!;
  const size = plan.friend * 0.84;
  const x = Math.max(size * 0.6, Math.min(spot.x + plan.friend * (plan.tall && spot.x > plan.friend * 2 ? -0.9 : 0.9), plan.tall ? spot.x + plan.friend : plan.far - size * 0.3));
  const y = spot.y + plan.friend * 0.36;
  return (
    <div className={cn('absolute', !still && 'animate-pop')} style={{ left: x - size / 2, top: y - size * 0.78, width: size, height: size, zIndex: Math.round(y) + 2, transformOrigin: '50% 100%' }}>
      <div className="overflow-hidden" style={{ height: size * 0.82, width: size }}><PlayerFace who={who} size={size} still={still} pose="cheer" shadow={false} /></div>
      <svg viewBox="0 0 100 16" className="absolute inset-x-0 -bottom-[4%] w-full overflow-visible"><ellipse cx="50" cy="6" rx="46" ry="9" fill="var(--water)" /><ellipse cx="50" cy="4" rx="40" ry="6.5" fill="none" stroke="var(--shine)" strokeWidth="2.5" opacity=".8" /></svg>
    </div>
  );
}

function Butterfly({ plan, on, still }: { plan: PondPlan; on: 'flies' | Side; still: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const over = (side: Side): Spot => { const s = stopAt(plan, side, 0); return { ...s, y: s.y - plan.friend * 0.98 }; };
  const [a, b] = [over('left'), over('right')];
  useLayoutEffect(() => {
    if (on !== 'flies' || still || typeof el.current?.animate !== 'function') return;
    const between = (t: number, up: number) => ({ transform: `translate(${a.x + (b.x - a.x) * t}px, ${a.y + (b.y - a.y) * t - plan.friend * up}px)` });
    const flight = el.current.animate([between(-0.35, 1.1), between(0.1, 0.35), between(0.85, 0.5), between(1.05, 0.15), between(0.6, 0.6), between(0.05, 0.25), between(0.5, 0.55)], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' });
    return () => flight.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, still]);
  const at = on === 'flies' ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - plan.friend * 0.5 } : over(on);
  return (
    <div ref={el} data-butterfly={on} className={cn('absolute top-0 left-0', !still && 'transition-transform duration-500 ease-(--ease-out)')} style={{ transform: `translate(${at.x}px, ${at.y}px)`, zIndex: 9999 }}>
      <svg viewBox="-34 -30 68 60" className="absolute max-w-none" style={{ width: plan.friend * 0.56, height: plan.friend * 0.5, left: -plan.friend * 0.28, top: -plan.friend * 0.26 }}><ButterflyPart flutter={!still} /></svg>
    </div>
  );
}

/** The wind: long strokes that curl at their end, and a few petals, from the near bank to the far one. */
function Wind({ tall, w, h }: { tall: boolean; w: number; h: number }) {
  const [long, broad] = tall ? [h, w] : [w, h];
  return (
    <svg data-wind="" viewBox={`0 0 ${long} ${broad}`} className="absolute top-0 left-0 overflow-visible" style={{ width: long, height: broad, zIndex: 9998, transformOrigin: '0 0', transform: tall ? `translateY(${h}px) rotate(-90deg)` : undefined }}>
      {Array.from({ length: 7 }, (_, i) => {
        const y = ((i + 0.5) / 7) * broad;
        return (
          <g key={i} style={{ animation: `duo-wind 1.15s cubic-bezier(.3,.1,.4,1) ${(speck(i, 9) * 420).toFixed(0)}ms both` }}>
            <path d={`M${-long * 0.34} ${y}q${long * 0.09} -14 ${long * 0.17} 0t${long * 0.13} -4a9 9 0 1 0 -10 -10`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".9" />
            <ellipse cx={-long * 0.02} cy={y + 14} rx="7" ry="4" transform={`rotate(${i * 50} ${-long * 0.02} ${y + 14})`} fill={i % 2 ? INK.left.face : INK.right.face} />
          </g>
        );
      })}
    </svg>
  );
}

/* ---------- the lilies ---------- */

const Lilies = memo(function Lilies({ plan, way, at, laid, still, w, h }: { plan: PondPlan; way: Way; at: Readonly<Record<Side, number>>; laid: readonly LaidBy[]; still: boolean; w: number; h: number }) {
  const u = plan.leaf / 96;
  // those that open now, open one after another, as the friend comes down on them
  const [shown, setShown] = useState({ now: { ...at, laid: laid.length }, before: { ...at, laid: laid.length } });
  if (shown.now.left !== at.left || shown.now.right !== at.right || shown.now.laid !== laid.length) setShown({ now: { ...at, laid: laid.length }, before: shown.now });
  const { before } = shown;
  const lily = (spot: Spot, key: string, open: LaidBy | null, leaf: boolean, wait: number | null) => {
    const ink = open && (open === 'friend' ? WHITE_LILY : INK[open]);
    const pops = wait !== null && !still ? { animationDelay: `${Math.round(wait)}ms` } : undefined;
    return (
      <g key={key} transform={`translate(${spot.x} ${spot.y}) scale(${(u * spot.scale).toFixed(3)})`}>
        {leaf ? (
          <g className={pops && way === 'together' ? 'animate-pop' : undefined} style={{ transformOrigin: '0 0', ...pops }}>
            <g style={still ? undefined : drift('duo-bob', 3.4, -(spot.x * 7 + spot.y * 3) % 34 / 10)}>
              <LeafPart />
              {ink && (
                <g transform="translate(-27 -4)"><g className={pops ? 'animate-pop' : undefined} style={{ transformOrigin: '0 0', ...pops }}><g transform="scale(.92)"><LilyPart {...ink} /></g></g></g>
              )}
            </g>
          </g>
        ) : <ellipse rx="40" ry="17" fill="none" stroke="var(--shine)" strokeWidth="4" strokeDasharray="10 12" strokeLinecap="round" opacity=".75" />}
      </g>
    );
  };
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
      {way === 'race'
        ? SIDES.map((side) => {
          const [from, to] = [before[side], at[side]];
          const ms = hopMs(Math.abs(to - from));
          return plan.stops[side].slice(1, -1).map((spot, i) => lily(spot, `${side}${i}`, i < to ? side : null, true, i >= from && i < to ? (i - from + 0.8) * ms : null));
        })
        : plan.stops.left.slice(1, -1).map((spot, i) => {
          const ms = hopMs(Math.max(1, laid.length - before.laid));
          return lily(spot, `b${i}`, laid[i] ?? null, i < laid.length, i >= before.laid && i < laid.length ? (i - before.laid) * ms : null);
        })}
    </svg>
  );
});

/* ---------- the water, the banks and the picnic ---------- */

const Ground = memo(function Ground({ plan, w, h, top, still }: { plan: PondPlan; w: number; h: number; top: number; still: boolean }) {
  const { tall, near, far, friend } = plan;
  const u = friend / 86;
  const long = tall ? h : w;
  const shore = (at: number, outer: number) => (tall ? `M0 ${h - at}${waves(w, false)}V${h - outer}H0Z` : `M${at} 0${waves(h, true)}H${outer}V0Z`);
  const nearBank = (by: number) => shore(near + by, 0);
  const farBank = (by: number) => shore(far - by, long);
  // the middle of the far bank, where the picnic is
  const deep = long - far;
  const spread = tall ? { x: w / 2, y: h - far - deep * 0.2 } : { x: far + deep * 0.52, y: h * 0.52 };
  const flag = tall
    ? { from: [w / 2 - friend * 1.5, h - far - friend * 0.86] as const, to: [w / 2 + friend * 1.5, h - far - friend * 0.86] as const }
    : { from: [far + deep * 0.12, h * 0.34 - friend * 0.4] as const, to: [w - 6, h * 0.34 - friend * 0.5] as const };
  const trees: Array<readonly [number, number, number]> = tall
    ? [[w / 2 - friend * 1.62, h - far - 8 * u, 1], [w / 2 + friend * 1.66, h - far - 11 * u, 0.94]]
    : [[far + deep * 0.16, h * 0.36, 1.05], [w - deep * 0.12, h * 0.36, 1], [far + deep * 0.84, h * 0.97, 1.1]];
  const lines = Array.from({ length: Math.round((w * h) / 9000) }, (_, i) => {
    const along = near + 14 + speck(i, 1) * (far - near - 28);
    const off = 10 + speck(i, 2) * ((tall ? w : h) - 40);
    return { x: tall ? off : along, y: tall ? h - along : off, l: 10 + speck(i, 3) * 20, k: i };
  });
  const bloom = (i: number): string => ['var(--color-pink-500)', 'var(--color-gold-500)', '#ffffff', 'var(--color-purple-500)'][i % 4]!;
  const flowers = Array.from({ length: 7 }, (_, i) => (tall
    ? { x: ((i + 0.5) / 7) * w + (speck(i, 5) - 0.5) * 20, y: h - near * (0.12 + 0.36 * speck(i, 6)) }
    : { x: near * (0.1 + 0.4 * speck(i, 6)), y: ((i + 0.5) / 7) * h }));
  const swims = tall ? { y: h - near - (far - near) * 0.47, s: 0.46 * u } : { y: top + (h - top) * 0.6, s: 0.5 * u };
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
      <rect width={w} height={h} fill="var(--water)" />
      <g fill="var(--deep)">
        {lines.filter((l) => l.k % 5 === 0).map((l) => <ellipse key={l.k} cx={l.x} cy={l.y} rx={l.l * 2.6} ry={l.l * 0.62} />)}
      </g>
      <g stroke="var(--shine)" strokeWidth="3" strokeLinecap="round">
        {lines.map((l) => <path key={l.k} d={`M${l.x.toFixed(1)} ${l.y.toFixed(1)} h${l.l.toFixed(1)}`} opacity=".45" style={still ? undefined : drift('duo-shine', 3 + (l.k % 5) * 0.6, -(l.k % 7) * 0.7)} />)}
      </g>
      {/* a duck and her young, across and across again */}
      <g transform={`translate(0 ${swims.y.toFixed(1)}) scale(${swims.s.toFixed(3)})`}>
        <svg x="0" y="-40" width={w / swims.s} height="60" overflow="visible">
          <g style={still ? { transform: `translateX(${w * 0.44 / swims.s}px)` } : { ...drift('duo-swim', 26), animationTimingFunction: 'linear', transformBox: 'view-box' }}>
            <g transform="translate(96 40)"><DuckPart /></g><g transform="translate(44 43) scale(.56)"><DuckPart young /></g><g transform="translate(8 43) scale(.56)"><DuckPart young /></g>
          </g>
        </svg>
      </g>
      {/* the far bank, then the near one: sand at the water's edge, the turf, the grass */}
      <path d={farBank(9)} fill="var(--sand)" /><path d={farBank(0)} fill="var(--turf)" /><path d={farBank(-7)} fill="var(--grass)" />
      {trees.map(([x, y, s], i) => <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(s * u).toFixed(3)})`}><TreePart tint={i % 2 ? 1 : 0} /></g>)}
      <BuntingPart {...flag} sag={friend * 0.16} />
      {(tall ? [[0.06, 0], [0.95, 0]] : [[0.02, 0.02], [0.9, 0.62]]).map(([a, b], i) => (
        <g key={i} transform={`translate(${(tall ? w * a! : far + deep * a! + 20 * u).toFixed(1)} ${(tall ? h - far - 4 * u : h * b! + 24 * u).toFixed(1)}) scale(${(0.9 * u).toFixed(3)})`}><BushPart /></g>
      ))}
      <g transform={`translate(${spread.x.toFixed(1)} ${spread.y.toFixed(1)}) scale(${(0.8 * u).toFixed(3)})`}><BlanketPart /><g transform="translate(0 -10) scale(.94)"><BasketPart /></g></g>
      <path d={nearBank(9)} fill="var(--sand)" /><path d={nearBank(0)} fill="var(--turf)" /><path d={nearBank(-7)} fill="var(--grass)" />
      {flowers.map((f, i) => <g key={i} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) scale(${(0.95 * u).toFixed(3)})`}><FlowerPart tint={bloom(i)} /></g>)}
      {(tall ? [[0.02, 0], [0.98, 0]] : [[0, 0.16], [0, 0.99]]).map(([a, b], i) => (
        <g key={i} transform={`translate(${(tall ? w * a! : near - 6).toFixed(1)} ${(tall ? h - near + 12 * u : h * b!).toFixed(1)}) scale(${u.toFixed(3)})`}>
          <g style={still ? undefined : { ...drift('duo-sway', 4 + i, -i * 1.3), transformOrigin: '0 4px' }}><ReedsPart /></g>
        </g>
      ))}
    </svg>
  );
});

/** A small plate in a player's colour, with how many lilies they have. */
export const Tally = ({ side, n, className }: { side: Side; n: number; className?: string }) => (
  <span className={cn('inline-flex h-8 items-center gap-1 rounded-full pr-3 pl-2 text-body font-black tabular-nums', SIDE[side].soft, SIDE[side].text, className)}>
    <svg aria-hidden viewBox="-34 -36 68 48" className="h-5 w-7"><LilyPart {...INK[side]} /></svg>{n}
  </span>
);
