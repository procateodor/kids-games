import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export interface DropZone {
  id: string;
  rect: { x: number; y: number; w: number; h: number };
  magnet: number;
  accepts(itemId: string): boolean;
  look: 'slot' | 'pan' | 'plate';
  label: string;
}
export interface Selection { id: string; onDrop(zoneId: string | null): boolean | void; deselect(): void }

interface DragApi {
  setZones(owner: symbol, zones: DropZone[]): void;
  /** The nearest accepting zone whose rect, grown by its magnet, contains the point. */
  candidateAt(p: { x: number; y: number }, itemId: string): string | null;
  /** A zone that refuses the item and whose plain rect contains the point. */
  refusingAt(p: { x: number; y: number }, itemId: string): string | null;
  candidate: string | null;
  setCandidate(id: string | null): void;
  selected: Selection | null;
  select(s: Selection | null): void;
  zones(): DropZone[];
}
const Ctx = createContext<DragApi | null>(null);

const inside = (p: { x: number; y: number }, r: DropZone['rect'], m: number) =>
  p.x >= r.x - m && p.x <= r.x + r.w + m && p.y >= r.y - m && p.y <= r.y + r.h + m;
const distance = (p: { x: number; y: number }, r: DropZone['rect']) =>
  Math.hypot(p.x - (r.x + r.w / 2), p.y - (r.y + r.h / 2));

/** Zone hit-testing is pure geometry in stage units; `elementFromPoint` is never used (doc 05 §8.3). */
export function DragProvider({ children }: { children: ReactNode }) {
  const byOwner = useRef(new Map<symbol, DropZone[]>());
  const [candidate, setCandidate] = useState<string | null>(null);
  const [selected, setSelected] = useState<Selection | null>(null);
  const zones = useCallback(() => [...byOwner.current.values()].flat(), []);
  const select = useCallback((s: Selection | null) => setSelected(s), []);
  const api = useMemo<DragApi>(() => ({
    setZones: (owner, z) => { byOwner.current.set(owner, z); },
    candidateAt: (p, itemId) => {
      let best: DropZone | null = null;
      for (const z of zones()) {
        if (!z.accepts(itemId) || !inside(p, z.rect, z.magnet)) continue;
        if (!best || distance(p, z.rect) < distance(p, best.rect)) best = z;
      }
      return best?.id ?? null;
    },
    refusingAt: (p, itemId) => zones().find((z) => !z.accepts(itemId) && inside(p, z.rect, 0))?.id ?? null,
    candidate, setCandidate, selected, select, zones,
  }), [candidate, selected, select, zones]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useDragContext(): DragApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('drag outside <Stage>');
  return c;
}
