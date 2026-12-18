import { useId, type ReactNode } from 'react';

/*
 * The slab (D-120): the app's 3D tile, for the games' own art. A painted face, an edge in a darker paint under it
 * (the face sits `depth` above the ground), a soft light from the top left and a ground shadow, the same recipe as the
 * shell's slab cards and buttons (ui/Card `slab`, ui/Button). Colours are CSS custom properties, so the slab follows
 * the theme; a pressed slab sinks onto its edge.
 *
 * In SVG art: <SlabShape> in a viewBox. On HTML pieces over the stage: the `slab` class of slab.module.css.
 */
export interface SlabShapeProps {
  x?: number; y?: number; width: number; height: number;
  /** Corner radius, in viewBox units. */
  r?: number;
  /** The face and edge paints: CSS custom property names (`--grass-300`) or any CSS colour. */
  face: string; edge: string;
  /** How far the face stands above the ground, in viewBox units (about a tenth of the height reads as a tile). */
  depth?: number;
  /** Sunk onto its edge (pressed, placed, chosen). */
  pressed?: boolean;
  /** No ground shadow (a slab on a slab). */
  flat?: boolean;
  children?: ReactNode;
}

const paint = (c: string) => (c.startsWith('--') ? `var(${c})` : c);

export function SlabShape({ x = 0, y = 0, width, height, r = 14, face, edge, depth, pressed = false, flat = false, children }: SlabShapeProps) {
  const id = useId().replace(/:/g, '');
  const d = depth ?? Math.max(3, Math.round(height * 0.1));
  const lift = pressed ? Math.round(d * 0.25) : d;
  const top = y + (d - lift);
  const faceH = height - d;
  return (
    <g data-slab={pressed ? 'pressed' : ''}>
      <defs>
        <radialGradient id={`${id}l`} cx="0.28" cy="0" r="1.05" fx="0.28" fy="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {!flat && <ellipse cx={x + width / 2} cy={y + height + 2} rx={width * 0.46} ry={Math.max(2, d * 0.7)} fill="rgba(36,31,71,0.2)" />}
      <rect x={x} y={top + lift} width={width} height={faceH} rx={r} fill={paint(edge)} />
      <rect x={x} y={top} width={width} height={faceH} rx={r} fill={paint(face)} />
      <rect x={x} y={top} width={width} height={faceH} rx={r} fill={`url(#${id}l)`} />
      <g transform={`translate(0 ${top - y})`}>{children}</g>
    </g>
  );
}
