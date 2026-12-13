/**
 * The landing's motion helpers (D-101), shared by every screen (D-102): `useInView({ live: true })` gates every loop to
 * the time its picture is on screen; `useTilt` only ever answers a mouse or pen. See Hills.tsx for the re-export.
 */
export { useInView, useTilt } from '@/screens/Welcome/motion';
