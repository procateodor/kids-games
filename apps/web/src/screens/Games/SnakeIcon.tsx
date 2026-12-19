import { cn } from '@poiana/ui';

/** The coiled body: a spiral from the tail's tip outwards, then the neck rising to the head. */
const BODY = 'M27.2 46.0 L26.7 45.5 L26.4 44.9 L26.2 44.2 L26.2 43.4 L26.4 42.7 L26.7 41.9 L27.3 41.2 L28.1 40.6 L29.1 40.0 L30.2 39.6 L31.4 39.3 L32.8 39.2 L34.2 39.4 L35.6 39.7 L36.9 40.2 L38.1 41.0 L39.2 41.9 L40.0 43.0 L40.7 44.3 L41.0 45.6 L41.0 47.0 L40.6 48.5 L39.9 49.9 L38.9 51.2 L37.6 52.4 L35.9 53.4 L34.1 54.1 L32.0 54.6 L29.8 54.9 L27.5 54.8 L25.2 54.3 L23.0 53.6 L21.0 52.5 L19.2 51.2 L17.7 49.5 L16.6 47.7 L15.9 45.7 L15.7 43.6 L16.0 41.4 L16.7 39.3 C18 31 22 27 28 25';

/**
 * Snake's icon (decoration, D-128): simple, flat and clean, in the stat icons' recipe (one colour, a darker edge under
 * it). A snake coiled on itself, its head raised over the coil with two big eyes and a small forked tongue. 64 × 64,
 * whole inside its frame.
 */
export function SnakeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn('pointer-events-none block', className)}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={BODY} transform="translate(0 2.5)" stroke="#46A302" strokeWidth="9" />
        <path d={BODY} stroke="#58CC02" strokeWidth="9" />
      </g>
      <circle cx="34" cy="22.5" r="12" fill="#46A302" />
      <circle cx="34" cy="20" r="12" fill="#58CC02" />
      <circle cx="29.5" cy="19" r="4" fill="#fff" />
      <circle cx="38.5" cy="19" r="4" fill="#fff" />
      <circle cx="30.4" cy="19.6" r="2.2" fill="#1C2A36" />
      <circle cx="37.6" cy="19.6" r="2.2" fill="#1C2A36" />
      <path d="M34 27.5v3.6m0 0-1.8 2.1m1.8-2.1 1.8 2.1" stroke="#FF4B4B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
