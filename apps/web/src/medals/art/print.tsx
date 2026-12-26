import { Children, Fragment, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';

type Painted = { fill?: string; stroke?: string; style?: object; children?: ReactNode };
/** How light a colour is, 0 to 1. */
const light = (c: string) => { const h = c.length === 4 ? c.replace(/\w/g, '$&$&') : c; const v = parseInt(h.slice(1), 16); return (0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255)) / 255; };
const part = (c: string) => (c === 'none' ? c : light(c) > 0.86 ? 18 : light(c) > 0.62 ? 38 : light(c) > 0.42 ? 54 : 72);

/**
 * A drawing as a pale print in one colour, its light and dark kept: a medal's empty place, which shows what is won there
 * and waits for its colours, as a page to colour in does. It is mixed with the card it lies on, so it sits as softly on
 * a dark page and holds on a contrast one.
 */
export function print(node: ReactNode, hue: string): ReactNode {
  return Children.map(node, (n) => {
    if (!isValidElement(n)) return n;
    const { fill, stroke, style, children } = (n as ReactElement<Painted>).props;
    const mix = (c: string) => `color-mix(in srgb, ${hue} ${part(c)}%, var(--card))`;
    const own: Record<string, string> = {};
    if (fill && fill !== 'none') own.fill = mix(fill);
    if (stroke && stroke !== 'none') own.stroke = mix(stroke);
    const inside = children ? { children: print(children, hue) } : {};
    // (a fragment takes no style)
    return cloneElement(n as ReactElement<Painted>, n.type === Fragment ? inside : { style: { ...style, ...own }, ...inside });
  });
}
