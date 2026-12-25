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
