import type { CSSProperties, ReactNode } from 'react';
import { useTilt } from './motion';

/** A list item that leans towards the pointer and carries a soft spotlight (--_rx/--_ry, --_px/--_py from useTilt). */
export function TiltCard({ className, style, children }: { className?: string; style?: CSSProperties; children: ReactNode }) {
  const ref = useTilt<HTMLLIElement>(5);
  return <li ref={ref} className={className} style={style}>{children}</li>;
}
