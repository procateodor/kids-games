import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { Button, cn } from '@poiana/ui';
import type { Locale } from '../../kit/types';
import { HEROES, TEAM_SIZE } from '../engine/data';
import { FAMILY_NAMES, HERO_NAMES, ROLE_NAMES } from '../engine/names';
import type { HeroId } from '../engine/types';
import type { HeroesStrings } from '../strings';
import { HeroArt } from './Art';
import { FamSign, FamilyWheel } from './Family';

const RING = 'focus:shadow-[0_0_0_3px_var(--color-background),0_0_0_7px_var(--color-ring)]';
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Placing the team (D-197): a see-through card over the picture's lower part (its left side on a screen wider than
 * tall) with the grid of three by three, the heroes who have joined, the families' wheel, the „best team” key and
 * „Go!”. A hero is dragged on to a cell, or tapped and then the cell; a hero on the grid is tapped to pick it up and
 * tapped again to take it off (the heroes' list holds only those who are not on the grid); every cell and hero is a real key, so the arrows, Enter and a gamepad's cross and A do
 * the same. The picture beside the card shows the rivals and the team as it stands; on a small upright phone the
 * grid and the heroes stand side by side, so the card is low enough to leave the field in sight.
 */
export function PlaceBoard({ t, locale, grid, roster, picked, side, tight = false, byKeys, boxRef, onPick, onCell, onDrop, onBest, onGo }: {
  t: HeroesStrings; locale: Locale; grid: readonly (HeroId | '')[]; roster: readonly HeroId[]; picked: HeroId | null;
  /** At the picture's left side (a screen wider than tall) instead of under it. */
  side: boolean;
  /** Under the picture on a small upright screen: the grid and the heroes side by side, so the card is low and the field above it is still seen. */
  tight?: boolean;
  byKeys: boolean;
  boxRef: RefObject<HTMLDivElement | null>;
  onPick(id: HeroId | null): void;
  onCell(cell: number): void;
  /** A hero let go over a cell, or off the grid (`cell` -1). */
  onDrop(id: HeroId, cell: number): void;
  onBest(): void; onGo(): void;
}) {
  const count = grid.reduce((n, id) => n + (id ? 1 : 0), 0);
  // a drag: begun on a hero's key, shown as its portrait under the finger, ended over a cell (or anywhere else)
  const drag = useRef<{ id: HeroId; pointer: number; x: number; y: number; far: boolean; from: number } | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<HeroId | null>(null);
  const swallow = useRef(false);
  // (with every hero in sight there is nothing to scroll: the browser is not to take a drag that starts along the row)
  const row = useRef<HTMLDivElement>(null);
  const waits = roster.reduce((n, id) => n + (grid.includes(id) ? 0 : 1), 0);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => { el.style.touchAction = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1 ? '' : 'none'; };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [waits, side, tight]);
  // the places left free that somebody on the bench could take
  const room = count ? Math.min(TEAM_SIZE - count, waits) : 0;
  const down = (id: HeroId, from: number) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button > 0) return;
    drag.current = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, far: false, from };
    swallow.current = false;
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (!d.far) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) return;
      d.far = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
      setDragging(d.id);
    }
    // (the ghost is placed within the card: the stage contains its layout, so a fixed box would not be the screen's)
    const b = boxRef.current?.getBoundingClientRect();
    if (ghost.current && b) ghost.current.style.transform = `translate(${e.clientX - b.left - 28}px, ${e.clientY - b.top - 44}px)`;
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    if (!d.far) return;
    setDragging(null);
    // (the press that ended the drag is not also a tap on the key it began on)
    swallow.current = true;
    window.setTimeout(() => { swallow.current = false; }, 0);
    if (e.type === 'pointercancel' || typeof document.elementFromPoint !== 'function') return;
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]');
    const cell = over ? Number(over.dataset.cell) : -1;
    if (cell >= 0 || d.from >= 0) onDrop(d.id, cell);
  };
  const tap = (act: () => void) => () => { if (swallow.current) { swallow.current = false; return; } act(); };

  const cells = (
    <div data-grid className="shrink-0">
      <div role="group" aria-label={t.place.grid} className="grid grid-cols-3 gap-1.5 [@media(max-height:340px)]:gap-1">
        {grid.map((id, i) => {
          const col = i % 3;
          const lane = Math.floor(i / 3);
          const mine = !!id && id === picked;
          return (
            <Button key={i} type="button" variant="neutral" data-nav data-cell={i} data-hero={id || undefined}
              aria-label={t.place.cell(cap(t.columns[col]!), t.rows[lane]!, id ? HERO_NAMES[id][locale] : t.place.empty)} aria-pressed={id ? mine : undefined}
              className={cn('relative size-14 touch-none rounded-2xl p-0 short:size-13 [@media(max-height:340px)]:size-12 lg:size-16 [@media(orientation:portrait)_and_(max-height:700px)]:size-11', !id && 'border-dashed bg-transparent! shadow-none!', !id && picked && 'border-green-500', mine && 'outline-4 outline-gold-500', byKeys && RING)}
              onPointerDown={id ? down(id, i) : undefined} onPointerMove={id ? move : undefined} onPointerUp={id ? up : undefined} onPointerCancel={id ? up : undefined}
              onClick={tap(() => onCell(i))}>
              {id && <HeroArt id={id} size={44} className={cn('absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2', dragging === id && 'opacity-30')} />}
              {id && <FamSign fam={HEROES[id].fam} className="absolute top-0.5 right-0.5 size-3.5" />}
            </Button>
          );
        })}
      </div>
      <p aria-hidden className="mt-1 grid grid-cols-3 gap-1.5 text-center text-caption leading-tight font-extrabold text-muted-foreground [@media(max-height:340px)]:gap-1 [@media(max-height:340px)]:text-[calc(var(--text-xs)*5/6)] [@media(orientation:portrait)_and_(max-height:700px)]:text-[calc(var(--text-xs)*5/6)]">
        {t.columns.map((c) => <span key={c}>{cap(c)}</span>)}
      </p>
    </div>
  );
  // (whoever stands on the grid is picked up there: the bench shows who else could come, and seldom has to be scrolled)
  const waiting = roster.filter((id) => !grid.includes(id));
  const bench = (
    <div ref={row} role="group" aria-label={t.place.bench} data-bench
      className={cn('flex min-h-0 gap-1.5', side ? 'flex-1 flex-wrap content-start overflow-y-auto overscroll-contain' : tight ? 'max-h-41 flex-1 flex-wrap content-start overflow-y-auto overscroll-contain' : 'min-h-21 overflow-x-auto overscroll-contain pb-1')}>
      {waiting.length === 0 && <p data-bench-empty className="self-center text-caption font-bold text-muted-foreground">{t.place.allIn}</p>}
      {waiting.map((id) => {
        const d = HEROES[id];
        return (
          <Button key={id} type="button" variant="neutral" data-nav data-chip={id} aria-pressed={picked === id}
            className={cn('relative h-auto shrink-0 flex-col gap-0 rounded-2xl px-0.5 pt-0.5 pb-1 tracking-normal normal-case', tight ? 'w-[--spacing(15.6)]' : 'w-17 [@media(max-height:340px)]:w-[--spacing(14.4)]', side || tight ? 'touch-pan-y' : 'touch-pan-x', picked === id && 'outline-4 outline-gold-500', byKeys && RING)}
            onPointerDown={down(id, -1)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            onClick={tap(() => onPick(picked === id ? null : id))}>
            <HeroArt id={id} size={40} className={cn(dragging === id && 'opacity-30')} />
            <FamSign fam={d.fam} className="absolute top-0.5 right-0.5 size-3.5" />
            <span className="max-w-full truncate text-caption leading-tight font-extrabold text-heading">{HERO_NAMES[id][locale]}</span>{' '}
            <span className="max-w-full truncate text-[calc(var(--text-xs)*5/6)] leading-tight font-bold text-muted-foreground [@media(max-height:340px)]:hidden [@media(orientation:portrait)_and_(max-height:700px)]:hidden">{ROLE_NAMES[d.role][locale]}</span>
            <span className="sr-only">, {t.place.chip(FAMILY_NAMES[d.fam]![locale])}</span>
          </Button>
        );
      })}
    </div>
  );
  const head = (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <h2 className={cn('text-body leading-tight font-black text-heading', side && 'dense:text-[15px]')}><span className={cn(side && '[@media(max-width:700px)]:sr-only')}>{t.place.title} ·</span>{' '}<span className="font-extrabold whitespace-nowrap text-muted-foreground tabular-nums">{t.place.count(count)}</span></h2>
        {/* (on the smallest screens only what a child would miss: a place left free while a hero waits) */}
        <p data-place-hint className={cn('text-caption leading-tight font-bold', room && !picked ? 'text-info-text' : ['text-muted-foreground [@media(orientation:portrait)_and_(max-height:700px)]:hidden', side && 'short:hidden'])}>
          {picked ? t.place.picked(HERO_NAMES[picked][locale]) : count >= TEAM_SIZE ? t.place.full : room ? t.place.room(room) : t.place.hint}
        </p>
      </div>
      <FamilyWheel locale={locale} title={t.wheel.title} cheers={t.wheel.cheers} className="size-12 short:size-9 [@media(orientation:portrait)_and_(max-height:700px)]:size-9" />
    </div>
  );
  const keys = (
    <div className="flex gap-2">
      <Button type="button" variant="secondary" size="sm" data-nav data-best aria-keyshortcuts="B" className={cn('h-11 min-w-0 flex-1 px-2 text-center leading-tight tracking-normal whitespace-normal normal-case dense:text-[15px]', byKeys && RING)} onClick={onBest}>{t.place.best}</Button>
      <Button type="button" variant="primary" size="sm" data-nav="first" data-go aria-disabled={count === 0 || undefined} className={cn('h-11 min-w-24 flex-1 px-3 text-body', byKeys && RING)} onClick={onGo}>{t.place.go}</Button>
    </div>
  );
  return (
    <div ref={boxRef} data-place={side ? 'side' : 'bottom'} data-tight={(!side && tight) || undefined}
      className={cn('pointer-events-auto absolute flex flex-col gap-2 bg-card/90 backdrop-blur-sm', side
        ? 'top-0 bottom-0 left-0 w-[min(58%,--spacing(124))] rounded-r-3xl pt-2 pr-3 pb-[max(--spacing(2),env(safe-area-inset-bottom))] pl-[max(--spacing(3),env(safe-area-inset-left))] [@media(min-height:521px)]:top-6 [@media(min-height:521px)]:bottom-auto [@media(min-height:521px)]:left-3 [@media(min-height:521px)]:max-h-[calc(100%-3rem)] [@media(min-height:521px)]:rounded-3xl [@media(min-height:521px)]:p-4'
        : 'right-0 bottom-0 left-0 rounded-t-3xl px-[max(--spacing(3),env(safe-area-inset-left))] pt-3 pb-[max(--spacing(3),env(safe-area-inset-bottom))] [@media(orientation:portrait)_and_(max-height:700px)]:gap-1.5 [@media(orientation:portrait)_and_(max-height:700px)]:pt-2')}>
      {side ? (
        <>
          <div className="flex min-h-0 flex-1 gap-3">
            {cells}
            <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">{head}{bench}</div>
          </div>
          {keys}
        </>
      ) : tight ? (
        <>
          {head}
          <div className="flex min-h-0 gap-3">{cells}{bench}</div>
          {keys}
        </>
      ) : (
        <>
          {head}
          <div className="flex justify-center">{cells}</div>
          {bench}
          {keys}
        </>
      )}
      {dragging && (
        <div ref={ghost} aria-hidden className="pointer-events-none absolute top-0 left-0 z-50 size-14 rounded-2xl bg-card/80 shadow-lg">
          <HeroArt id={dragging} size={56} />
        </div>
      )}
    </div>
  );
}
