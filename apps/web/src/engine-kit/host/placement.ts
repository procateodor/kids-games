import type { StageApi } from '../stage/StageContext';

/** A box in stage units. */
export interface Box { x: number; y: number; w: number; h: number }
export interface Obstacle { box: Box; weight: number }

/** The scene's area below the banner (doc 05 §7): shared feedback never leaves it. */
export const SCENE: Box = { x: 24, y: 196, w: 1552, h: 692 };

export const overlapArea = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export const clampBox = (b: Box, to: Box = SCENE): Box => ({
  ...b, x: Math.max(to.x, Math.min(to.x + to.w - b.w, b.x)), y: Math.max(to.y, Math.min(to.y + to.h - b.h, b.y)),
});

/**
 * The first candidate (after clamping into `bounds`) that covers nothing, else the one that covers the least weighted
 * area: shared feedback (hint plate, retry nudge, start gate, success panel) never sits on the mascot or the objects a
 * level is about (games design P1 #2–#4).
 */
export function bestSpot(candidates: Box[], obstacles: Obstacle[], bounds: Box = SCENE): Box {
  let best: Box | null = null;
  let score = Infinity;
  for (const c of candidates) {
    const b = clampBox(c, bounds);
    const s = obstacles.reduce((n, o) => n + overlapArea(b, o.box) * o.weight, 0);
    if (s < score - 0.5) { best = b; score = s; }
    if (score === 0) break;
  }
  return best ?? clampBox(candidates[0]!, bounds);
}

/** Anchors that name the things a level is about, with how much covering them costs. */
const KEY_ANCHORS: Array<[string, number]> = [['mascot', 8], ['actor', 6], ['goal', 5], ['tray', 4], ['equation', 4], ['pan:left', 3], ['pan:right', 3], ['track', 2], ['found', 2]];

/**
 * The scene's obstacles, measured now: the key anchors, every target (`data-target`) and every button on the stage, in
 * stage units.
 * Elements inside `exclude` (the layer being placed) are skipped.
 */
export function sceneObstacles(stage: StageApi, lookup: ((id: string) => HTMLElement | null) | null, exclude?: Element | null): Obstacle[] {
  const toBox = (el: Element): Box | null => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const p = stage.toStage(r.left, r.top);
    return { x: p.x, y: p.y, w: r.width / stage.scale, h: r.height / stage.scale };
  };
  const out: Obstacle[] = [];
  for (const [id, weight] of KEY_ANCHORS) {
    const el = lookup?.(id);
    const box = el?.isConnected ? toBox(el) : null;
    if (box) out.push({ box, weight });
  }
  // every target, and every other control on the stage (slots, stones that take a tap): the places a child acts on
  stage.element()?.querySelectorAll('[data-target], button').forEach((el) => {
    if (exclude?.contains(el)) return;
    const box = toBox(el);
    if (box) out.push({ box, weight: el.hasAttribute('data-target') ? 2 : 3 });
  });
  return out;
}
