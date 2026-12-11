import { useMemo } from 'react';
import { encode } from 'uqr';
import css from './adult.module.css';

/**
 * The code a board shows (doc 13 Phase 16 §10): in the display type, spaced for reading across a room, with a QR code
 * of the approval address drawn here from its matrix (no image, no request), on its own white quiet zone in every theme. The QR is decorative for screen readers:
 * the code and the address are given as text.
 */
export function PairingCode({ code, url, label }: { code: string; url: string; label: string }) {
  const cells = useMemo(() => {
    const { data, size } = encode(url, { border: 4 });
    let d = '';
    data.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
    return { d, size };
  }, [url]);
  return (
    <div className={css.pairing}>
      <p className={css.code} data-testid="pairing-code" aria-label={`${label}: ${code.split('').join(' ')}`}>{code.slice(0, 3)} {code.slice(3)}</p>
      <svg className={css.qr} viewBox={`0 0 ${cells.size} ${cells.size}`} aria-hidden="true" data-testid="pairing-qr" shapeRendering="crispEdges">
        <rect width={cells.size} height={cells.size} fill="#ffffff" />
        <path d={cells.d} fill="#000000" />
      </svg>
    </div>
  );
}
