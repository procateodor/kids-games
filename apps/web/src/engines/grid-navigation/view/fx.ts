/**
 * Small one-shot effects of „Drumul lui Țup” (games design P2): dust where Țup lands, stars over his head after a bump,
 * carrot crumbs while he munches, a burst of sparkles when he arrives, drops of water where he slides (D-120). Created on demand inside the scene's effect
 * layer (stage units), animated with the Web Animations API (transform and opacity only) and removed when done; the
 * director skips them under reduced motion. No React state, so an effect never re-renders the scene.
 */
export type FxKind = 'dust' | 'stars' | 'crumbs' | 'sparkle' | 'splash';

const NS = 'http://www.w3.org/2000/svg';
/** A four-pointed star, built with DOM methods (no markup strings). */
function star(): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '-10 -10 20 20');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M0 -9 L2.6 -2.6 L9 0 L2.6 2.6 L0 9 L-2.6 2.6 L-9 0 L-2.6 -2.6 Z');
  path.setAttribute('fill', 'var(--sun-400)');
  path.setAttribute('stroke', 'var(--white)');
  path.setAttribute('stroke-width', '1.6');
  path.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(path);
  return svg;
}

function piece(layer: HTMLElement, x: number, y: number, size: number, style: string, withStar = false): HTMLElement {
  const el = document.createElement('span');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;pointer-events:none;${style}`;
  if (withStar) el.appendChild(star());
  layer.appendChild(el);
  return el;
}

/** Plays one effect at (x, y) for a cell of size c; resolves when it has finished. `k` is the classroom speed factor. */
export function playFx(layer: HTMLElement | null, kind: FxKind, x: number, y: number, c: number, k = 1, few = false): Promise<void> {
  if (!layer) return Promise.resolve();
  const anims: Animation[] = [];
  const add = (el: HTMLElement, frames: Keyframe[], ms: number, delay = 0, easing = 'cubic-bezier(0.22, 1, 0.36, 1)') => {
    const a = el.animate(frames, { duration: ms * k, delay: delay * k, easing, fill: 'both' });
    anims.push(a);
  };
  if (kind === 'dust') {
    const n = few ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const dx = side * (0.16 + 0.1 * Math.floor(i / 2)) * c;
      const s = (0.13 + 0.03 * (i % 3)) * c;
      const el = piece(layer, x + dx * 0.4, y - 0.02 * c, s, 'border-radius:50%;background:radial-gradient(closest-side,var(--fur-100),var(--earth-300) 70%,transparent);');
      add(el, [{ transform: 'translate(0,0) scale(0.4)', opacity: 0.9 }, { transform: `translate(${dx}px,${-0.08 * c}px) scale(1.3)`, opacity: 0 }], 420, i * 20);
    }
  } else if (kind === 'stars') {
    for (let i = 0; i < 2; i++) {
      const el = piece(layer, x, y, 0.22 * c, '', true);
      const r = 0.32 * c;
      const a0 = i * Math.PI;
      const frames: Keyframe[] = Array.from({ length: 7 }, (_, j) => {
        const a = a0 + (j / 6) * Math.PI * 2;
        return { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * 0.35}px) rotate(${j * 60}deg) scale(${j === 0 ? 0.3 : 1})`, opacity: j === 6 ? 0 : 1 };
      });
      add(el, frames, 760, 0, 'linear');
    }
  } else if (kind === 'splash') {
    const n = few ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const dx = ((i / (n - 1)) - 0.5) * 0.7 * c;
      const el = piece(layer, x, y, 0.08 * c, 'border-radius:50% 50% 50% 0;background:var(--water-400);');
      add(el, [{ transform: 'translate(0,0) scale(0.6)', opacity: 0.95 }, { transform: `translate(${dx * 0.6}px,${-0.26 * c}px) scale(1)`, opacity: 0.9, offset: 0.45 },
        { transform: `translate(${dx}px,${0.04 * c}px) scale(0.5)`, opacity: 0 }], 460, i * 18, 'ease-out');
    }
  } else if (kind === 'crumbs') {
    const n = few ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const dx = ((i / (n - 1)) - 0.5) * 0.6 * c;
      const el = piece(layer, x, y, 0.06 * c, `border-radius:30%;background:var(${i % 3 === 2 ? '--leaf-500' : '--carrot-500'});`);
      add(el, [{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 }, { transform: `translate(${dx * 0.6}px,${-0.2 * c}px) rotate(120deg)`, opacity: 1, offset: 0.4 },
        { transform: `translate(${dx}px,${0.18 * c}px) rotate(260deg)`, opacity: 0 }], 520, i * 25, 'ease-out');
    }
  } else {
    const n = few ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const el = piece(layer, x, y, 0.18 * c, '', true);
      add(el, [{ transform: 'translate(0,0) scale(0.2)', opacity: 1 }, { transform: `translate(${Math.cos(a) * 0.6 * c}px,${Math.sin(a) * 0.45 * c}px) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${Math.cos(a) * 0.75 * c}px,${Math.sin(a) * 0.55 * c - 0.1 * c}px) scale(0.6)`, opacity: 0 }], 700, i * 15);
    }
  }
  const done = anims.map((a) => a.finished.catch(() => undefined));
  return Promise.all(done).then(() => { for (const a of anims) (a.effect as KeyframeEffect | null)?.target?.remove(); });
}
