import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { animate, useMotionValue } from 'motion/react';
import { audio } from '@/platform/audio/AudioManager';
import { SPRING } from '@/design/motion-tokens';
import { useStage } from '../stage/StageContext';
import { useDragContext } from './DragContext';
import { isPrimaryButton, pointerPolicy } from './pointer';

export const DRAG_THRESHOLD = 12;
export type DragState = 'idle' | 'held' | 'dragging' | 'selected';

export interface UseDragOptions {
  id: string;
  /** Where the item rests (stage units); a change after a drop means the item moved. */
  home: { x: number; y: number };
  disabled?: boolean;
  onPick?(): void;
  /** When given, a tap (or Enter/Space) calls this instead of selecting the item for tap-to-move. */
  onTap?(): void;
  /** Return true when the drop was accepted (the item will be re-laid out); otherwise it springs home. */
  onDrop(zoneId: string | null): boolean | void;
}

/**
 * Drag with a tap-to-move alternative (doc 05 §8.3). The sprite follows the pointer 1:1 through MotionValues;
 * the candidate zone is highlighted; a release or a cancel always ends in a zone or back home. Plays the shared
 * pick and return sounds itself (doc 09 §2.3).
 */
export function useDrag(o: UseDragOptions) {
  const stage = useStage();
  const ctx = useDragContext();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [state, setState] = useState<DragState>('idle');
  const owner = useRef(Symbol('drag')).current;
  const opts = useRef(o);
  opts.current = o;
  const homeKey = `${o.home.x},${o.home.y}`;
  const homeRef = useRef(homeKey);
  homeRef.current = homeKey;
  const g = useRef<{ start: { x: number; y: number }; pointerId: number; dragging: boolean } | null>(null);
  const isSelected = ctx.selected?.id === o.id;

  useEffect(() => {
    if (state === 'selected' && !isSelected) { setState('idle'); void animate(y, 0, { duration: 0.12 }); }
  }, [isSelected, state, y]);
  useEffect(() => { if (o.disabled && (state === 'selected' || isSelected)) ctx.select(null); }, [o.disabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const goHome = (sound = true) => {
    if (sound) audio.playSfx('sfx.return');
    void animate(x, 0, SPRING.home);
    void animate(y, 0, SPRING.home);
  };
  const finish = (zoneId: string | null) => {
    const before = homeRef.current;
    const accepted = opts.current.onDrop(zoneId);
    // The drop's `show` commit (if any) has already re-rendered synchronously.
    if (accepted === true || homeRef.current !== before) { x.set(0); y.set(0); }
    else goHome();
  };

  const select = () => {
    audio.playSfx('sfx.pick');
    setState('selected');
    void animate(y, -16, { duration: 0.12 });
    ctx.select({
      id: o.id,
      onDrop: (zoneId) => { ctx.select(null); setState('idle'); y.set(0); const r = opts.current.onDrop(zoneId); return r; },
      deselect: () => { ctx.select(null); setState('idle'); void animate(y, 0, { duration: 0.12 }); },
    });
  };
  const toggleSelect = () => { if (isSelected) ctx.selected?.deselect(); else select(); };

  const bind = useMemo(() => ({
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (opts.current.disabled || !isPrimaryButton(e)) return;
      if (!pointerPolicy.claim(e.pointerId, owner)) return;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* jsdom */ }
      g.current = { start: stage.toStage(e.clientX, e.clientY), pointerId: e.pointerId, dragging: false };
      setState((s) => (s === 'selected' ? s : 'held'));
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const d = g.current;
      if (!d || d.pointerId !== e.pointerId || !pointerPolicy.isActive(e.pointerId, owner)) return;
      pointerPolicy.touch(e.pointerId);
      const p = stage.toStage(e.clientX, e.clientY);
      const dx = p.x - d.start.x;
      const dy = p.y - d.start.y;
      if (!d.dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      if (!d.dragging) {
        d.dragging = true;
        pointerPolicy.startDrag(e.pointerId);
        if (ctx.selected) ctx.select(null);
        setState('dragging');
        audio.playSfx('sfx.pick');
        opts.current.onPick?.();
      }
      x.set(dx);
      y.set(dy);
      ctx.setCandidate(ctx.candidateAt(p, opts.current.id));
    },
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const d = g.current;
      if (d && d.pointerId !== e.pointerId) return;          // another finger lifted: the drag goes on (doc 05 §8.1)
      g.current = null;
      const active = pointerPolicy.isActive(e.pointerId, owner);
      pointerPolicy.release(e.pointerId);
      if (!d || !active) { if (d?.dragging) { ctx.setCandidate(null); setState('idle'); goHome(); } return; }
      if (!d.dragging) { setState((s) => (s === 'held' ? 'idle' : s)); if (opts.current.onTap) opts.current.onTap(); else toggleSelect(); return; }
      const p = stage.toStage(e.clientX, e.clientY);
      const zone = ctx.candidateAt(p, opts.current.id) ?? ctx.refusingAt(p, opts.current.id);
      ctx.setCandidate(null);
      setState('idle');
      finish(zone);
    },
    onPointerCancel(e: PointerEvent<HTMLElement>) {
      const d = g.current;
      if (d && d.pointerId !== e.pointerId) return;
      g.current = null;
      pointerPolicy.release(e.pointerId);
      ctx.setCandidate(null);
      if (d?.dragging) { setState('idle'); finish(null); } else setState((s) => (s === 'held' ? 'idle' : s));
    },
    onLostPointerCapture(e: PointerEvent<HTMLElement>) {
      if (g.current?.dragging && g.current.pointerId === e.pointerId) bind.onPointerCancel(e);
    },
    onClick(e: MouseEvent<HTMLElement>) {
      if (e.detail !== 0 || opts.current.disabled) return;
      if (opts.current.onTap) opts.current.onTap(); else toggleSelect();
    },
    onKeyDown(e: KeyboardEvent<HTMLElement>) { if (e.key === 'Escape' && isSelected) { e.stopPropagation(); ctx.selected?.deselect(); } },
  }), [stage, ctx, isSelected]); // eslint-disable-line react-hooks/exhaustive-deps

  return { bind, x, y, state: isSelected ? 'selected' : state === 'selected' ? 'idle' : state, selected: isSelected };
}
