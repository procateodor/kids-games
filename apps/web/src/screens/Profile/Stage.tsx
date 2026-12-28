import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Pencil, Redo2, Undo2, WandSparkles } from 'lucide-react';
import { Button, Confetti, SparkleIcon, cn } from '@poiana/ui';
import type { Look, Stance } from '@/avatar/types';
import type { Closet } from '@/avatar/useCloset';
import { WISH_MS, arrive, changedIn, dressUp, settle, shine } from './moves';
import type { ProfileStrings } from './strings';

/** The stances one can be dressed up in; out of the others (it jumps, it sleeps) the figure comes to stand while a drawer is open. */
const CALM: readonly Stance[] = ['idle', 'wave', 'think', 'point'];
/** How long a poke shows the stance that is not calm. */
const SHOW_MS = 2200;
const BEAM_MS = 900;

interface StageProps {
  closet: Closet | null; look: Look | null; name: string; described: string; titleId: string; s: ProfileStrings; still: boolean;
  /** The stance is being chosen: it is shown as it is. */
  posing: boolean;
  /** Raised each time something was won. */
  won: number;
  /** Raised each time a long wish came true: a finer moment than the small ones, once. */
  wishes?: number;
  canBack: boolean; canForward: boolean;
  /** In the name's place while something for gems is tried on. */
  tryOn?: ReactNode;
  onBack(): void; onForward(): void; onSurprise(): void; onRename(): void; onPoke(): void;
  className?: string;
}

/**
 * The child's character, large and alive in its place, with its name at its feet and three keys: a step back, a step
 * forward, a surprise. It answers whatever changed, wherever the change came from (a key, a set, a step back), because
 * it looks only at the look before and the look now.
 */
export function Stage({ closet, look, name, described, titleId, s, still, posing, won, wishes = 0, canBack, canForward, tryOn, onBack, onForward, onSurprise, onRename, onPoke, className }: StageProps) {
  const figure = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(look);
  const [beaming, setBeaming] = useState(false);
  const [pokes, setPokes] = useState(0);
  const [showing, setShowing] = useState(false);
  // the look before this one: its place stays under the new one while that comes up
  const [under, setUnder] = useState(look);
  if (look !== shown) { setUnder(shown); setShown(look); if (shown) setBeaming(true); }

  const drawn = useRef(look);
  useLayoutEffect(() => {
    const before = drawn.current;
    drawn.current = look;
    const svg = figure.current?.querySelector('svg');
    if (!before || !look || before === look || still || !svg) return;
    dressUp(svg, before, look);
    if (changedIn(before, look).includes('scene') && place.current) arrive(place.current);
  }, [look, still]);
  useEffect(() => settle, []);
  useEffect(() => {
    if (!beaming) return undefined;
    const t = window.setTimeout(() => setBeaming(false), BEAM_MS);
    return () => window.clearTimeout(t);
  }, [beaming, look]);
  useEffect(() => {
    if (!showing) return undefined;
    const t = window.setTimeout(() => setShowing(false), SHOW_MS);
    return () => window.clearTimeout(t);
  }, [showing, pokes]);

  // a long wish has come true: rays behind the figure, which jumps for joy, and the word for it in the name's place
  const [feast, setFeast] = useState(false);
  const [told, setTold] = useState(wishes);
  if (wishes !== told) { setTold(wishes); setFeast(true); }
  const rays = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => { if (feast && rays.current && !still) shine(rays.current); }, [feast, wishes, still]);
  useEffect(() => {
    if (!feast) return undefined;
    const t = window.setTimeout(() => setFeast(false), WISH_MS);
    return () => window.clearTimeout(t);
  }, [feast, wishes]);

  const calm = !!look && CALM.includes(look.stance);
  const poke = () => { setPokes((n) => n + 1); setShowing(!calm); onPoke(); };
  const step = (can: boolean) => cn('bg-card max-[19rem]:size-[52px] short:max-[35rem]:size-[52px]', !can && 'opacity-45');
  return (
    <div data-stage="" className={cn('bg-background pt-2 split:pt-0', className)}>
      <div className="relative isolate h-full overflow-hidden rounded-3xl border-2 border-border bg-info-soft [container-type:size]">
        {closet && look && (
          <>
            <div aria-hidden className="absolute inset-0 -z-20"><closet.Scene look={under ?? look} motion={false} /></div>
            <div aria-hidden ref={place} className="absolute inset-0 -z-10 origin-bottom"><closet.Scene look={look} /></div>
            {feast && (
              <svg ref={rays} data-feast="" aria-hidden focusable="false" viewBox="-100 -100 200 200" className="absolute top-1/2 left-1/2 -z-10 size-[150cqmax] -translate-1/2">
                {Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 0-13-100H13Z" fill="#fff" opacity={0.5} transform={`rotate(${i * 30})`} />)}
              </svg>
            )}
            <div ref={figure} className={cn('origin-bottom transition-[scale] duration-[90ms] has-[[data-poke]:is(:active,[data-pressed=true])]:scale-[0.97] absolute left-1/2 -translate-x-1/2', /* (over the price, which is taller than the name: it hid a friend at the feet) */ tryOn ? 'bottom-15 size-[min(100cqw,calc(100cqh-4.75rem))]' : 'bottom-11 size-[min(100cqw,calc(100cqh-3.75rem))]', 'max-[19rem]:bottom-8 max-[19rem]:size-[min(100cqw,calc(100cqh-2.5rem))] short:max-[35rem]:bottom-1 short:max-[35rem]:left-[30%] short:max-[35rem]:size-[calc(100cqh-0.75rem)]')}>
              <closet.Avatar look={look} pose={feast ? 'cheer' : posing || calm || showing ? look.stance : 'idle'} expression={beaming ? 'excited' : undefined} react={calm || still ? pokes : 0} className="size-full" />
              {/* a poke: it hops, or shows what it can do, and its name is said */}
              <button type="button" data-poke="" aria-label={described} onClick={poke} className="absolute inset-x-[18%] inset-y-0 cursor-pointer rounded-3xl focus-visible:outline-3 focus-visible:outline-ring" />
            </div>
          </>
        )}
        {!still && <Confetti fire={won} count={40} className="top-1/2 bottom-auto h-0" />}
        {!still && <Confetti fire={wishes} count={80} spread={300} className="top-1/2 bottom-auto h-0" />}
        <div className="absolute top-2 left-2 grid gap-2 max-[22rem]:gap-1">
          <Button variant="neutral" size="icon" aria-label={s.back} title={s.back} aria-disabled={!canBack || undefined} data-back="" className={step(canBack)} onClick={onBack}><Undo2 aria-hidden /></Button>
          <Button variant="neutral" size="icon" aria-label={s.forward} title={s.forward} aria-disabled={!canForward || undefined} data-forward="" className={step(canForward)} onClick={onForward}><Redo2 aria-hidden /></Button>
        </div>
        <Button variant="gold" size="icon-lg" aria-label={s.surprise} title={s.surprise} data-surprise="" data-pad-main="" className="absolute top-2 right-2 max-[19rem]:size-[60px] short:max-[35rem]:size-[60px]" onClick={onSurprise}><WandSparkles aria-hidden /></Button>
        {/* (a phone on its side with its letters twice as large: the name stands beside the character, it hid it) */}
        <div className="absolute inset-x-2 bottom-2 flex justify-center short:max-[35rem]:justify-end">
          {tryOn}
          {feast && !tryOn && <p data-come="" aria-hidden className="flex min-h-11 max-w-full items-center gap-2 rounded-2xl border-2 border-gold-500 bg-card px-4 py-1 text-center text-h3 leading-tight font-black text-balance text-heading max-[19rem]:text-small short:text-body [&_svg]:size-6 [&_svg]:shrink-0"><SparkleIcon />{s.wish.come}</p>}
          <div className={cn('relative flex min-h-11 max-w-full items-center gap-2 rounded-2xl border-2 border-border bg-card py-1 pr-3 pl-4 transition-transform has-[button:is(:active,[data-pressed=true])]:scale-[0.97]', (tryOn || feast) && 'sr-only')}>
            <h1 id={titleId} tabIndex={-1} className="min-w-0 text-h3 leading-tight font-black text-balance text-heading outline-none max-[19rem]:text-small short:text-body"><span className="sr-only">{s.title}: </span>{name}</h1>
            <button type="button" data-rename="" aria-label={s.rename} title={s.rename} onClick={onRename}
              className="shrink-0 cursor-pointer text-link after:absolute after:-inset-0.5 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-ring [&_svg]:size-5"><Pencil aria-hidden /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
