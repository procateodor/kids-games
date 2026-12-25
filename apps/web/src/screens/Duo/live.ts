/*
 * What a turn in play tells the bar, many times a second: how much of it is behind, and how many lilies are open. The
 * game runs beside it and is not drawn again for either.
 */
export interface Live {
  readonly lilies: number;
  readonly spent: number;
  /** Told after every step of the game. */
  tell(lilies: number, spent: number): void;
  /** Back to the start of a turn. */
  reset(): void;
  /** Hears of a lily that opens. */
  onLilies(hear: () => void): () => void;
  /** Hears how much of the turn is behind, each time it is a hundredth more. */
  onSpent(hear: (spent: number) => void): () => void;
}

export function createLive(): Live {
  const flowers = new Set<() => void>();
  const rings = new Set<(spent: number) => void>();
  let lilies = 1;
  let spent = 0;
  return {
    get lilies() { return lilies; },
    get spent() { return spent; },
    tell(open, behind) {
      // (a lily once open stays open: a snake that eats a bad berry loses points, not flowers)
      if (open > lilies) { lilies = open; for (const hear of flowers) hear(); }
      if (behind >= 1 ? spent < 1 : behind - spent >= 0.01) { spent = Math.min(1, behind); for (const hear of rings) hear(spent); }
    },
    reset() {
      lilies = 1;
      spent = 0;
      for (const hear of flowers) hear();
      for (const hear of rings) hear(0);
    },
    onLilies(hear) { flowers.add(hear); return () => { flowers.delete(hear); }; },
    onSpent(hear) { rings.add(hear); return () => { rings.delete(hear); }; },
  };
}
