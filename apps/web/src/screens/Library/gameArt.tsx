import { Diorama, hasDiorama, loadDioramas } from '@/screens/Welcome/Diorama';

/*
 * A game's picture in the browse screens (D-102): the landing's diorama of the real game (scenes.tsx, scenes2.tsx: all
 * five games, R5), from the same lazily loaded chunk, on the game's painted face with its darker edge. A game without a
 * diorama (a future engine) shows its mascot on the face instead. Palette names, used inline only.
 */
const EDGE: Record<string, string> = {
  // One step darker than the face, like a button's edge (D-107): the edge reads as the card's own shade, not a frame.
  '--grass-400': '--grass-500', '--grass-300': '--grass-400', '--sky-200': '--sky-400', '--sky-100': '--sky-200', '--violet-100': '--violet-300', '--retry-tint': '--retry-200',
  '--ear-pink': '--ear-pink-edge',
};

export const hasScene = (engine: string) => hasDiorama(engine);

/** The game's diorama (nothing for an engine without one; check `hasScene`). */
export function GameScene({ engine }: { engine: string }) {
  return hasDiorama(engine) ? <Diorama kind={engine} /> : null;
}
export const edgeOf = (face: string) => EDGE[face] ?? '--ink-300';
/** The progress fill: the brightest shade of the card's own colour; its track is the card's face (D-117). */
const FILL: Record<string, string> = {
  '--grass-400': '--grass-500', '--grass-300': '--grass-500', '--sky-200': '--sky-400', '--sky-100': '--sky-400',
  '--violet-100': '--violet-500', '--retry-tint': '--retry-500', '--ear-pink': '--ear-pink-edge',
};
export const fillOf = (face: string) => FILL[face] ?? edgeOf(face);

/**
 * The dioramas' loops are the landing's keyframes, installed through the CSSOM by its lazily loaded chunk (D-101);
 * until they arrive (or under reduced motion) every picture shows its solved, resting frame.
 */
export function loadSceneMotion() {
  void import('@/screens/Welcome/landingMotion').then((m) => m.installLandingMotion()).catch(() => {});
  void loadDioramas().catch(() => {});
}
