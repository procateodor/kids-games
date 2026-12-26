import { useEffect, useId, useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { Button, CHARACTER_IDS, Confetti, cn } from '@poiana/ui';
import { BasketPart, BlanketPart, BuntingPart, BushPart, ButterflyPart, DuckPart, FlowerPart, TreePart, drift } from './art';
import { INK, LeafPart, LilyPart, SIDE, WHITE_LILY } from './lily';
import { PlayerFace, nameIn, playerName } from './Face';
import { SIDES, across, crowned, laid, praise, total, type Between, type Match, type Side } from './match';
import { speck, waves } from './pondPlan';
import { Tally } from './Pond';
import { helperFor, type Faces, type Who } from './store';
import { told, type DuoStrings } from './strings';
import { useSize } from './useSize';

/**
 * The end of a match: the picnic on the other side, the pond behind it in bloom with every lily the two have opened.
 * Whoever came first in a race wears the crown and is named; the other wears a flower and is told something true and
 * good of their own. After a bridge both wear crowns. Nothing here is a loss, and nothing is written down anywhere.
 */
export function End({ match, next, game, faces, s, still, twin, onAgain, onChange, onOther, onClose }: {
  /** The same page a second time, turned round for the child across: read out and reached by Tab once. */ twin?: boolean;
  match: Match; next: Between; game: string; faces: Faces; s: DuoStrings; still: boolean; onAgain(): void; onChange(): void; onOther(): void; onClose(): void;
}) {
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!twin) title.current?.focus({ preventScroll: true }); }, [twin]);
  const off = twin ? -1 : undefined;
  const race = match.way === 'race';
  const first = crowned(match);
  const good = praise(match);
  const missing = race ? 0 : Math.max(0, match.bridge - laid(match));
  const heading = race ? (first.length > 1 ? s.end.both : s.end.first(nameIn(faces, first[0]!))) : missing ? s.end.bridgeHelped : s.end.bridge;
  // (two of one kind go by their whole names: on a phone on its side every line counts)
  const long = SIDES.some((side) => nameIn(faces, side).includes(' '));
  // what the next match starts with, said now: a head start is no surprise, and no secret
  const ahead: Side = next.headStart > 0 ? 'left' : 'right';
  const nextLine = race
    ? next.headStart ? s.end.nextHeadStart(nameIn(faces, across(ahead)), nameIn(faces, ahead), Math.abs(next.headStart)) : null
    : next.bridge !== match.bridge ? s.end.nextBridge(next.bridge, next.bridge > match.bridge) : null;
  return (
    <main aria-hidden={twin || undefined} className="duo-pond grid size-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(176px,1fr)_auto] max-[359px]:grid-rows-[minmax(120px,1fr)_auto] bg-(--grass) short:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] short:grid-rows-[minmax(0,1fr)]">
      <Picnic match={match} missing={missing} first={race ? first : SIDES} faces={faces} still={still} />
      <Button variant="quiet" size="icon" tabIndex={off} aria-label={s.close} onClick={onClose}
        className="absolute top-[max(12px,env(safe-area-inset-top))] left-[max(12px,env(safe-area-inset-left))] z-10 size-[48px] [&_svg]:size-[24px] [&_svg]:stroke-[3]"><X aria-hidden /></Button>
      <section aria-labelledby={id} className="relative z-10 -mt-5 grid max-h-[72svh] max-[359px]:max-h-[calc(100svh-100px)] min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-3 rounded-t-3xl bg-card px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] max-[359px]:pb-[max(12px,env(safe-area-inset-bottom))] short:mt-0 short:-ml-5 short:max-h-none short:gap-2 short:rounded-t-none short:rounded-l-3xl short:py-2 short:pr-[max(.75rem,env(safe-area-inset-right))]">
        <div className="mx-auto grid min-h-0 w-full max-w-2xl grid-cols-[minmax(0,1fr)] content-center-safe gap-3 overflow-y-auto [scrollbar-width:thin] max-[359px]:gap-[10px] short:gap-1">
          <h1 id={id} ref={title} tabIndex={-1} className={cn('text-center text-h1 leading-[1.15] font-black text-balance text-heading outline-none [overflow-wrap:anywhere] max-[359px]:text-h2', long ? 'short:text-h3' : 'short:text-h2', !still && 'animate-pop')}>{heading}</h1>
          <ul className="grid grid-cols-2 gap-2 sm:gap-4 max-[272px]:grid-cols-1">
            {SIDES.map((side) => (
              <li key={side} data-praise={side} className={cn('@container grid min-w-0 content-start justify-items-center gap-1 rounded-[min(var(--radius-2xl),24px)] p-2.5 text-center text-small leading-tight [overflow-wrap:anywhere] short:gap-0.5 short:px-1 short:py-1.5', SIDE[side].soft)}>
                <span className="flex max-w-full flex-wrap items-center justify-center gap-x-2 short:gap-x-1.5">
                  <span className={cn('font-black text-heading short:text-caption', nameIn(faces, side).length > 10 ? 'text-[length:min(var(--text-h3),13.5cqi)]' : 'text-h3')}>{nameIn(faces, side)}</span>
                  <span role="img" aria-label={s.lilies(total(match, side))}><Tally side={side} n={total(match, side)} /></span>
                </span>
                <span className="text-small leading-snug font-bold text-foreground short:text-caption">{told(s, game, good[side])}</span>
              </li>
            ))}
          </ul>
          {(nextLine || missing > 0) && (
            <p className="text-center text-small short:text-caption leading-snug short:leading-tight font-bold text-balance text-muted-foreground">
              {missing > 0 && <>{s.end.helped(playerName(helperFor(faces)), missing)} </>}{nextLine}
            </p>
          )}
        </div>
        <div className="mx-auto flex w-full max-w-2xl flex-wrap gap-2 [&>button]:h-auto [&>button]:min-w-0 [&>button]:py-1 [&>button]:whitespace-normal">
          <Button size="lg" tabIndex={off} data-pad-main="" leading={<RotateCcw aria-hidden />} onClick={onAgain} className="min-h-[56px] basis-full short:min-h-[48px]">{s.end.again}</Button>
          <Button size="lg" tabIndex={off} variant="quiet" onClick={onChange} className="min-h-[48px] grow basis-[96px] short:px-3">{s.end.change}</Button>
          <Button size="lg" tabIndex={off} variant="ghost" data-pad-back="" onClick={onOther} className="min-h-[48px] grow basis-[96px] short:px-3">{s.end.other}</Button>
        </div>
      </section>
    </main>
  );
}

/** The bank with the picnic, the two friends large on it and the others come along, and behind them the pond they set in bloom. */
function Picnic({ match, missing, first, faces, still }: { match: Match; missing: number; first: readonly Side[]; faces: Faces; still: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, h] = useSize(box);
  const friend = Math.max(76, Math.min(w * 0.44, h * 0.46, 250));
  const u = friend / 100;
  const shore = h * 0.38;
  // every lily that was opened, in the colours of who opened it, spread over the water behind
  const blooms = [
    ...SIDES.flatMap((side) => Array<typeof INK.left>(total(match, side)).fill(INK[side])),
    ...Array<typeof WHITE_LILY>(missing).fill(WHITE_LILY),
  ];
  const cols = Math.max(4, Math.ceil(Math.sqrt((blooms.length * w) / Math.max(1, shore - 26 * u) / 1.9)));
  const rows = Math.ceil(blooms.length / cols);
  const others = CHARACTER_IDS.filter((who) => who !== faces.left && who !== faces.right);
  const lines = Array.from({ length: 14 }, (_, i) => ({ x: speck(i, 1) * w, y: 8 + speck(i, 2) * (shore - 20), l: 12 + speck(i, 3) * 22 }));
  return (
    // (`inert`: what the friends wear is put into their drawing, whose head a browser then takes for a thing to focus; a touch left a black frame round it)
    <div ref={box} aria-hidden inert className="relative size-full overflow-hidden">
      {w > 0 && (
        <>
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0">
            <rect width={w} height={h} fill="var(--water)" />
            <g stroke="var(--shine)" strokeWidth="3" strokeLinecap="round">
              {lines.map((l, i) => <path key={i} d={`M${l.x.toFixed(1)} ${l.y.toFixed(1)} h${l.l.toFixed(1)}`} opacity=".5" style={still ? undefined : drift('duo-shine', 3 + (i % 4), -i * 0.6)} />)}
            </g>
            {/* (row after row the two colours take turns, so the pond is of them both) */}
            {blooms.map((ink, i) => {
              const at = (i * 7) % blooms.length;
              const [row, col] = [Math.floor(at / cols), at % cols];
              const x = 30 * u + ((col + 0.5 + (row % 2 ? 0.22 : -0.22)) / cols) * (w - 60 * u) + (speck(i, 4) - 0.5) * 10;
              const y = 26 * u + ((row + 0.5) / rows) * (shore - 52 * u) + (speck(i, 5) - 0.5) * 6;
              const size = (0.42 + 0.16 * (row / Math.max(1, rows))) * u;
              return (
                <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(3)})`}>
                  <g className={still ? undefined : 'animate-pop'} style={{ transformOrigin: '0 0', animationDelay: `${200 + i * 45}ms` }}>
                    <LeafPart /><g transform="translate(-8 -6)"><LilyPart {...ink} /></g>
                  </g>
                </g>
              );
            })}
            <g transform={`translate(${(w * 0.8).toFixed(1)} ${(shore - 20 * u).toFixed(1)}) scale(${(0.5 * u).toFixed(3)})`}><g style={still ? undefined : drift('duo-bob', 3)}><DuckPart /><g transform="translate(-46 6) scale(.56)"><DuckPart young /></g></g></g>
            <g transform={`translate(0 ${shore.toFixed(1)})`}>
              <path d={`M0 ${-8 * u}${waves(w, false)}V${h}H0Z`} fill="var(--sand)" /><path d={`M0 0${waves(w, false)}V${h}H0Z`} fill="var(--turf)" /><path d={`M0 ${7 * u}${waves(w, false)}V${h}H0Z`} fill="var(--grass)" />
            </g>
            <g transform={`translate(${(-2 * u).toFixed(1)} ${(shore + 34 * u).toFixed(1)}) scale(${(1.35 * u).toFixed(3)})`}><TreePart /></g>
            <g transform={`translate(${(w + 2 * u).toFixed(1)} ${(shore + 30 * u).toFixed(1)}) scale(${(1.3 * u).toFixed(3)})`}><TreePart tint={1} /></g>
            <BuntingPart from={[14 * u, shore - 40 * u]} to={[w - 14 * u, shore - 42 * u]} sag={Math.min(26 * u, w * 0.05)} />
            <g transform={`translate(${(w * 0.13).toFixed(1)} ${(h * 0.94).toFixed(1)}) scale(${u.toFixed(3)})`}><BushPart /></g>
            <g transform={`translate(${(w * 0.9).toFixed(1)} ${(h * 0.9).toFixed(1)}) scale(${(0.86 * u).toFixed(3)})`}><BushPart /></g>
            {Array.from({ length: 9 }, (_, i) => (
              <g key={i} transform={`translate(${(((i + 0.5) / 9) * w + (speck(i, 7) - 0.5) * 24).toFixed(1)} ${(h * (0.62 + 0.32 * speck(i, 8))).toFixed(1)}) scale(${(1.05 * u).toFixed(3)})`}>
                <FlowerPart tint={['var(--color-pink-500)', 'var(--color-gold-500)', '#ffffff', 'var(--color-purple-500)'][i % 4]!} />
              </g>
            ))}
            <g transform={`translate(${(w / 2).toFixed(1)} ${(h * 0.84).toFixed(1)}) scale(${(1.55 * u).toFixed(3)})`}><BlanketPart /></g>
          </svg>
          {/* the other friends have come too, small, behind */}
          {others.map((who, i) => {
            const size = friend * 0.46;
            const x = w / 2 + (i - (others.length - 1) / 2) * Math.min(friend * 0.5, (w - size) / others.length);
            return (
              <div key={who} className="absolute" style={{ left: x - size / 2, top: shore + 24 * u - size * 0.8 + (i % 2) * 6 * u, width: size, ...(still ? {} : drift('duo-jump', 1.7, -i * 0.37)) }}>
                <PlayerFace who={who} size={size} still pose={i % 2 ? 'cheer' : 'wave'} />
              </div>
            );
          })}
          <Guest side="left" who={faces.left} wears={first.includes('left') ? 'crown' : 'left'} size={friend} x={w / 2 - friend * 0.58} y={h * 0.95} still={still} />
          <Guest side="right" who={faces.right} wears={first.includes('right') ? 'crown' : 'right'} size={friend} x={w / 2 + friend * 0.58} y={h * 0.95} still={still} />
          <svg viewBox="-34 -34 68 52" className="absolute overflow-visible" style={{ width: friend * 0.62, left: w / 2 - friend * 0.31, top: h * 0.86 - friend * 0.4 }}><BasketPart /></svg>
          <svg viewBox="-34 -30 68 60" className="absolute" style={{ width: friend * 0.3, left: Math.min(w - friend * 0.34, w / 2 + friend * 0.98), top: shore + 34 * u, ...(still ? {} : drift('duo-sway', 3)) }}><ButterflyPart flutter={!still} /></svg>
          <Confetti fire={1} count={44} spread={Math.min(320, w * 0.5)} />
        </>
      )}
    </div>
  );
}

function Guest({ side, who, wears, size, x, y, still }: { side: Side; who: Who; wears: 'crown' | Side; size: number; x: number; y: number; still: boolean }) {
  return (
    <div data-guest={side} className={cn('absolute', !still && 'animate-pop')} style={{ left: x - size / 2, top: y - size * 0.92, width: size, height: size, transformOrigin: '50% 90%', animationDelay: side === 'left' ? '60ms' : '160ms' }}>
      <PlayerFace who={who} size={size} still={still} pose={wears === 'crown' ? 'celebrate' : 'cheer'} expression="excited" wears={wears} flip={side === 'right'} />
    </div>
  );
}
