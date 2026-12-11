import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useStage } from '../stage/StageContext';
import { AnchorLookup } from './AnchorLookup';
import type { AnchorId } from '../types';

interface Registry { set(id: AnchorId, el: HTMLElement | null): void; get(id: AnchorId): HTMLElement | null }
const Ctx = createContext<Registry | null>(null);

/** Scenes publish positions; shared UI reads them (doc 05 §6.6). Stable: registering never re-renders. */
export function AnchorRegistryProvider({ children }: { children: ReactNode }) {
  const map = useRef(new Map<AnchorId, HTMLElement>());
  const value = useMemo<Registry>(() => ({
    set: (id, el) => {
      if (el) {
        const prev = map.current.get(id);
        if (import.meta.env.DEV && prev && prev !== el && prev.isConnected) console.warn(`anchor registered twice: ${id}`);
        map.current.set(id, el);
      } else map.current.delete(id);
    },
    get: (id) => map.current.get(id) ?? null,
  }), []);
  const lookup = useCallback((id: AnchorId) => map.current.get(id) ?? null, []);
  return <Ctx.Provider value={value}><AnchorLookup.Provider value={lookup}>{children}</AnchorLookup.Provider></Ctx.Provider>;
}

/** A ref callback registering this element under `id` (no-op without an id). */
export function useAnchor(id?: AnchorId) {
  const reg = useContext(Ctx);
  const current = useRef<HTMLElement | null>(null);
  return useCallback((el: HTMLElement | null) => {
    if (!reg || !id) return;
    if (el) { current.current = el; reg.set(id, el); }
    else if (current.current) { if (reg.get(id) === current.current) reg.set(id, null); current.current = null; }
  }, [reg, id]);
}

export interface StageRect { x: number; y: number; width: number; height: number }

export function useAnchorElement(id: AnchorId | null): HTMLElement | null {
  const reg = useContext(Ctx);
  return id && reg ? reg.get(id) : null;
}

/** The anchor's rect in stage units, re-measured on every animation frame while mounted; null if unknown. */
export function useAnchorRect(id: AnchorId | null): StageRect | null {
  const reg = useContext(Ctx);
  const stage = useStage();
  const [rect, setRect] = useState<StageRect | null>(null);
  useEffect(() => {
    if (!id || !reg) { setRect(null); return; }
    let raf = 0;
    let last = '';
    const tick = () => {
      const el = reg.get(id);
      let next: StageRect | null = null;
      if (el && el.isConnected) {
        const b = el.getBoundingClientRect();
        const p = stage.toStage(b.left, b.top);
        next = { x: p.x, y: p.y, width: b.width / stage.scale, height: b.height / stage.scale };
      }
      const key = next ? `${Math.round(next.x)},${Math.round(next.y)},${Math.round(next.width)},${Math.round(next.height)}` : '';
      if (key !== last) { last = key; setRect(next); }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [id, reg, stage]);
  return rect;
}
