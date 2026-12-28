import type { ReactNode } from 'react';
import { Rigged, type PartPose, type Pt } from '@poiana/ui';

/*
 * The few pieces that move, by the rig's own way: a loop the browser plays, still under reduced motion, off the screen
 * and wherever the character is a picture. Slow and small; most of the wardrobe only moves with the body.
 */
const moving = (p: PartPose) => (live: boolean, at: Pt, node: ReactNode) => <Rigged at={at} p={p} animated={live}>{node}</Rigged>;

/** A propeller seen from the side: its blades swap their places. */
export const spinning = moving({ loop: { scaleX: [1, -1, 1] }, duration: 1.5 });
/** A tassel, a lantern: hangs and swings. */
export const swinging = moving({ loop: { rotate: [0, 9, 0, -9, 0] }, duration: 3.6 });
/** A paper windmill in the hand. */
export const turning = moving({ loop: { rotate: [0, 360] }, duration: 7, ease: 'linear' });
/** Cloth from the shoulders. */
export const swaying = moving({ loop: { rotate: [0, 1.8, 0, -1.5, 0], scaleX: [1, 1.03, 1, 0.98, 1] }, duration: 4.8 });
/** Wings that open and close a little. */
export const fluttering = moving({ loop: { scaleX: [1, 0.9, 1] }, duration: 2.6 });
/** What floats in the air beside the character. */
export const floating = moving({ loop: { y: [0, -2.2, 0] }, duration: 3.4 });
/** A small friend's eyes, which shut now and then. */
export const blinking = moving({ loop: { scaleY: [1, 1, 0.08, 1, 1] }, times: [0, 0.9, 0.93, 0.96, 1], duration: 5.2 });
/** A flame or a light. */
export const flickering = moving({ loop: { scaleY: [1, 0.78, 1, 0.88, 1] }, duration: 1.8 });

/* What the long wishes do besides (wishes.tsx): each a slow round of its own. */
/** Small planets round their sun, the near one quicker. */
export const circling = moving({ loop: { rotate: [0, 360] }, duration: 10, ease: 'linear' });
export const circlingFar = moving({ loop: { rotate: [0, 360] }, duration: 19, ease: 'linear' });
/** The big wheel, and its cabins, which stay upright. */
export const wheeling = moving({ loop: { rotate: [0, 360] }, duration: 54, ease: 'linear' });
export const upright = moving({ loop: { rotate: [0, -360] }, duration: 54, ease: 'linear' });
/** Swims to the glass, turns, and swims back. */
export const swimming = moving({ loop: { x: [0, 13, 13, -5, -5, 0], y: [0, -1.5, -1.5, 1, 1, 0], scaleX: [1, 1, -1, -1, 1, 1] }, times: [0, 0.36, 0.42, 0.86, 0.92, 1], duration: 9 });
export const swimmingBack = moving({ loop: { x: [0, -15, -15, 4, 4, 0], y: [0, 1.5, 1.5, -1, -1, 0], scaleX: [1, 1, -1, -1, 1, 1] }, times: [0, 0.4, 0.46, 0.88, 0.94, 1], duration: 12 });
/** A long tail of feathers, its two rows against each other. */
export const fanning = moving({ loop: { rotate: [0, 1.6, 0, -1.6, 0], scale: [1, 1.025, 1, 1.025, 1] }, duration: 5.6 });
export const fanningBack = moving({ loop: { rotate: [0, -2, 0, 2, 0] }, duration: 5.6 });
/** Three heads on three necks, none in step with another. */
export const nodding = [
  moving({ loop: { rotate: [0, -7, 0, 4, 0] }, duration: 4.1 }),
  moving({ loop: { rotate: [0, 4, 0, -5, 0], scaleY: [1, 1.03, 1, 1.03, 1] }, duration: 5.3 }),
  moving({ loop: { rotate: [0, 3, 0, 3, 0], y: [0, 0.8, 0, 0.8, 0] }, duration: 6.6 }),
] as const;

/** How far to each side a horse of the merry-go-round is seen, and how long one round in front takes (s). */
const RIDE = 28;
/** The horse that stands at `x`: on to the right, away round the corner, and in again from the left to where it was. */
const riding = (x: number) => {
  const out = 1 - (x + RIDE) / (2 * RIDE);
  return moving({
    loop: { x: [0, RIDE - 7 - x, RIDE - x, -RIDE - x, 7 - RIDE - x, 0], scaleX: [1, 1, 0, 0, 1, 1] },
    times: [0, out - 0.14, out, out + 0.002, out + 0.142, 1], duration: 15, ease: 'linear',
  });
};
/** The three horses, side by side. */
export const RIDERS = [-19, 0, 19].map((x) => ({ x, ride: riding(x) }));
