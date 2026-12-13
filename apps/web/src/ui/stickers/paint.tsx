import { createContext, useContext, useId, type ComponentType, type ReactNode } from 'react';

/*
 * The stickers' shared paint (soft-3D, like the mascots of D-098): one radial gradient per drawing that lights a shape
 * from the upper left and shades it towards the lower right, laid over a part's flat palette colour, so every colour
 * gets the same light without a gradient of its own. The contrast theme turns the light, the shading, the shadows and
 * the gloss off and draws ink outlines instead, through three inherited custom properties (Sticker.module.css), which
 * also reach the copies inside a <use>.
 */

/** Inherited switches: the light (white), the shade (ink) and the outline; each falls back to the normal look. */
export const HI = 'var(--_sticker-hi, var(--white))';
export const LO = 'var(--_sticker-lo, var(--ink-900))';
export const LINE = 'var(--_sticker-line, none)';

interface PaintCtx { id: string; framed: boolean }
const Paint = createContext<PaintCtx | null>(null);

/**
 * The paint servers of one drawing, inside an <svg>: `r` lights a part (a highlight up left, a shade down right) and
 * `f` domes a sticker's background. `framed` says the motif sits on a sticker, so it gets its contact shadow.
 */
export function PaintScope({ framed = false, children }: { framed?: boolean; children: ReactNode }) {
  const id = `sp${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <Paint.Provider value={{ id, framed }}>
      <defs>
        <radialGradient id={`${id}r`} cx="0.34" cy="0.26" r="0.92">
          <stop offset="0" stopColor={HI} stopOpacity="0.62" />
          <stop offset="0.3" stopColor={HI} stopOpacity="0" />
          <stop offset="0.58" stopColor={LO} stopOpacity="0" />
          <stop offset="1" stopColor={LO} stopOpacity="0.4" />
        </radialGradient>
        {framed && (
          <radialGradient id={`${id}f`} cx="0.4" cy="0.32" r="0.72">
            <stop offset="0" stopColor={HI} stopOpacity="0.85" />
            <stop offset="0.55" stopColor={HI} stopOpacity="0" />
            <stop offset="0.86" stopColor={LO} stopOpacity="0" />
            <stop offset="1" stopColor={LO} stopOpacity="0.1" />
          </radialGradient>
        )}
      </defs>
      {children}
    </Paint.Provider>
  );
}

/** The light-and-shade paint of the nearest scope (`none` outside one, so a part stays flat rather than black). */
export const useShade = () => {
  const p = useContext(Paint);
  return p ? `url(#${p.id}r) none` : 'none';
};
/** The background dome of the nearest framed scope. */
export const useDome = () => {
  const p = useContext(Paint);
  return p?.framed ? `url(#${p.id}f) none` : 'none';
};

/**
 * A motif that brings its own paint when it is drawn outside a sticker (the landing's bubbles, pictures and footer),
 * and shares the sticker's when it is inside one.
 */
export function painted(Inner: ComponentType): ComponentType {
  const Motif = () => (useContext(Paint) ? <Inner /> : <PaintScope><Inner /></PaintScope>);
  Motif.displayName = Inner.displayName ?? Inner.name;
  return Motif;
}

/** One shaded part: the flat palette colour, outlined in the contrast theme, then the light and shade over it. */
export function Part({ d, fill, line = true }: { d: string; fill: string; line?: boolean }) {
  const shade = useShade();
  return (
    <>
      <path d={d} fill={fill} {...(line ? { stroke: LINE, strokeWidth: 2.4, strokeLinejoin: 'round' as const } : {})} />
      <path d={d} fill={shade} />
    </>
  );
}

/** The soft contact shadow under a motif; only on a sticker (a motif in a picture or a bubble stands on nothing). */
export function Ground({ cx = 50, cy, rx, ry = 4.5 }: { cx?: number; cy: number; rx: number; ry?: number }) {
  const p = useContext(Paint);
  if (!p?.framed) return null;
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={LO} opacity="0.16" />;
}

/** Path data of a circle and an ellipse, for shaded parts. */
export const circle = (cx: number, cy: number, r: number) => ellipse(cx, cy, r, r);
export const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
/** Path data of a rounded rectangle. */
export const rrect = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
