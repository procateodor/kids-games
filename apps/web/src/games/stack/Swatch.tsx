import type { LookId } from './looks';

/** A wood's small picture on its key in the start panel: two planks of it. */
const SWATCH: Record<LookId, readonly [string, string]> = {
  pine: ['#EDB45C', '#EDB45C'],
  paint: ['#FF4B4B', '#1CB0F6'],
  birch: ['#F7F1E1', '#F7F1E1'],
  gold: ['#FFC800', '#FFB000'],
};
export function Swatch({ id }: { id: LookId }) {
  const [a, b] = SWATCH[id];
  const plank = (x: number, y: number, w: number, fill: string) => (
    <>
      <rect x={x} y={y + 1.8} width={w} height="7.4" rx="2" fill={fill} />
      <rect x={x} y={y + 1.8} width={w} height="7.4" rx="2" fill="#000000" opacity="0.24" />
      <rect x={x} y={y} width={w} height="7.4" rx="2" fill={fill} />
    </>
  );
  return (
    <svg viewBox="0 3 36 36" aria-hidden>
      {plank(3, 23.4, 30, a)}
      {plank(5, 13.9, 27, b)}
      {plank(9, 4.4, 20, a)}
      {id === 'pine' && <path d="M7 26h9m4 2h8M10 16.5h8m3 2h7M13 7h7" stroke="#8A5A1E" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />}
      {id === 'paint' && <path d="M6 25h9M8 15.5h7M12 6h6" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />}
      {id === 'birch' && <><path d="M8 26h4m7 2h5M10 16.5h4m8 2h4M13 7h4" stroke="#6B5A3A" strokeWidth="1.5" strokeLinecap="round" /><path d="M23 4.6c.3-2.2 1.9-3 4-2.8-.3 2-1.7 3.1-4 2.8z" fill="#58A700" /></>}
      {id === 'gold' && <path d="M6 25h10M8 15.5h8M12 6h6" stroke="#FFF6C9" strokeWidth="1.6" strokeLinecap="round" />}
    </svg>
  );
}
