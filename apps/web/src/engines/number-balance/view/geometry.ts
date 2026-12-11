/** Fixed geometry of the scale (doc 07 §5.1), stage units. */
export const PIVOT = { x: 800, y: 376 } as const;
export const ARM = 300;
export const HANG = 170;
export const PAN_W = 420;
export const PAN_H = 40;
export const CLAMP = 17;
export const CAP_R = 18;
export const TABLE_Y = 676;
export const RIBBON = { x: 500, y: 196, w: 600, h: 68 } as const;
export const SHELF = { x: 1112, y: 196, w: 408, h: 68 } as const;
export const WEIGH = { x: 1356, y: 728, w: 144, h: 128 } as const;
export const TRAY_Y = 700;
export const TRAY_H = 184;
export const trayRect = (onRequest: boolean) => ({ x: 80, y: TRAY_Y, w: onRequest ? 1252 : 1440, h: TRAY_H });

const rad = (deg: number) => (deg * Math.PI) / 180;
export const clampAngle = (a: number) => Math.max(-CLAMP, Math.min(CLAMP, a));
/** Pan surface centre for a displayed angle (positive = right pan down). */
export function panAt(side: 'left' | 'right', deg: number) {
  const s = side === 'right' ? 1 : -1;
  return { x: PIVOT.x + s * ARM * Math.cos(rad(deg)), y: PIVOT.y + s * ARM * Math.sin(rad(deg)) + HANG };
}
/** The top of a beam end cap at the clamp and the bottom of the lower pan, for the clearance assertions. */
export const capTopAtClamp = () => PIVOT.y - ARM * Math.sin(rad(CLAMP)) - CAP_R;
export const lowerPanBottomAtClamp = () => panAt('right', CLAMP).y + PAN_H;
