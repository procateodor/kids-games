/**
 * A reward's way home (D-180): a few copies of a counter's own sign burst out of where the reward was won (a quest's
 * chest) and fly in a short arc to the counter, which bumps as the first one lands. Transform and opacity only, on
 * elements of their own fixed over the page (nothing in the page is laid out again), removed when they land. Nothing
 * flies when motion is reduced, or when the counter is off the screen (a phone's counters scroll away with the page).
 */
export interface FlyOptions {
  /** How many copies fly (default 5). */
  count?: number;
  /** Their size in px (default 28). */
  size?: number;
  /** Motion is off: nothing flies (the counter already shows its number). */
  reduce?: boolean;
}

const inView = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;

/** Fly copies of `to`'s first picture from `from` to `to`. Returns a function that stops it and takes the copies away. */
export function flyTo(from: Element, to: Element, { count = 5, size = 28, reduce = false }: FlyOptions = {}): () => void {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const art = to.querySelector('svg');
  if (reduce || !art || !inView(a) || !inView(b) || typeof Element.prototype.animate !== 'function') return () => {};
  const start = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
  const end = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  // (with the counters' white border round each copy, as on the counter itself)
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden;--sticker-border:4.2';
  document.body.append(layer);
  const runs: Animation[] = [];
  let landed = false;
  for (let i = 0; i < count; i++) {
    const sprite = art.cloneNode(true) as SVGElement;
    sprite.removeAttribute('class');
    sprite.setAttribute('width', String(size));
    sprite.setAttribute('height', String(size));
    sprite.style.cssText = `position:absolute;left:${-size / 2}px;top:${-size / 2}px;overflow:visible`;
    layer.append(sprite);
    // each copy bursts to its own spot round the chest (a fan upwards), then arcs over to the counter
    const angle = -Math.PI / 2 + (i - (count - 1) / 2) * 0.55;
    const burst = { x: start.x + Math.cos(angle) * 46, y: start.y + Math.sin(angle) * 46 };
    const lift = Math.min(120, Math.hypot(end.x - burst.x, end.y - burst.y) * 0.25);
    const mid = { x: (burst.x + end.x) / 2, y: Math.min(burst.y, end.y) - lift };
    const at = (p: { x: number; y: number }, s: number) => `translate(${p.x}px, ${p.y}px) scale(${s})`;
    const run = sprite.animate([
      { transform: at(start, 0.2), opacity: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      { transform: at(burst, 1.1), opacity: 1, offset: 0.28, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
      { transform: at(mid, 0.95), opacity: 1, offset: 0.62, easing: 'cubic-bezier(0.55, 0, 0.85, 0.4)' },
      { transform: at(end, 0.55), opacity: 0.9 },
    ], { duration: 820, delay: i * 70, fill: 'backwards' });
    run.onfinish = () => {
      sprite.remove();
      if (!landed) {
        landed = true;
        // the counter takes it: a small bump of its sign
        const icon = art.parentElement ?? art;
        icon.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 0.95 }, { scale: 1 }], { duration: 360, easing: 'ease-out' });
      }
      if (!layer.childElementCount) layer.remove();
    };
    runs.push(run);
  }
  return () => { runs.forEach((r) => r.cancel()); layer.remove(); };
}
