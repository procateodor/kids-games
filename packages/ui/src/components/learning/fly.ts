/**
 * A reward's way home (D-180): a few copies of a counter's own sign come out of where the reward was won (a quest's
 * chest) and fly straight to the counter's sign, which bumps as the first one lands. Every step brings them nearer: an arc
 * went over the counter, out at the top of the page, and came back down to it (the owner's note, D-257). Transform and opacity only, on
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
  /** The first copy has landed, or none flew: a counter that waited for them takes its number now, and answers in its own way instead of the small bump. */
  onLand?: () => void;
}

/** Where on its way from the chest to the counter each keyframe stands: slow out, quick in the middle, soft in. */
const STEPS = [0, 0.1, 0.32, 0.62, 0.88, 1];

const inView = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;

/** Fly copies of `to`'s first picture from `from` to `to`. Returns a function that stops it and takes the copies away. */
export function flyTo(from: Element, to: Element, { count = 5, size = 28, reduce = false, onLand }: FlyOptions = {}): () => void {
  const a = from.getBoundingClientRect();
  const art = to.querySelector('svg');
  // (the sign itself, not the middle of the counter: that is where they are seen to go)
  const b = (art ?? to).getBoundingClientRect();
  if (reduce || !art || !inView(a) || !inView(b) || typeof Element.prototype.animate !== 'function') { onLand?.(); return () => {}; }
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
    // each copy comes out a little to its own side, towards the counter, and goes on along a slight curve of its own
    const side = i - (count - 1) / 2;
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const out = { x: start.x + Math.cos(angle + side * 0.45) * 26, y: start.y + Math.sin(angle + side * 0.45) * 26 };
    const bend = Math.min(18, Math.hypot(end.x - out.x, end.y - out.y) * 0.06) * side;
    const at = (x: number, y: number, s: number) => `translate(${x}px, ${y}px) scale(${s})`;
    const run = sprite.animate([
      { transform: at(start.x, start.y, 0.2), opacity: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      ...STEPS.map((k, n) => {
        const curve = Math.sin(k * Math.PI) * bend;
        return { transform: at(out.x + (end.x - out.x) * k - Math.sin(angle) * curve, out.y + (end.y - out.y) * k + Math.cos(angle) * curve, 1.1 - 0.4 * k), opacity: 1, offset: 0.25 + (n / (STEPS.length - 1)) * 0.75 };
      }),
    ], { duration: 780, delay: i * 70, fill: 'backwards' });
    run.onfinish = () => {
      sprite.remove();
      if (!landed) {
        landed = true;
        // the counter takes it: a small bump of its sign
        const icon = art.parentElement ?? art;
        if (onLand) onLand(); else icon.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 0.95 }, { scale: 1 }], { duration: 360, easing: 'ease-out' });
      }
      if (!layer.childElementCount) layer.remove();
    };
    runs.push(run);
  }
  return () => { runs.forEach((r) => r.cancel()); layer.remove(); };
}
