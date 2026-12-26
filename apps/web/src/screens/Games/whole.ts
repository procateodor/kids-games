/**
 * A sentence as it is drawn: a word with a short tail after its hyphen („bate-ți”, „într-o”, „s-au”) stays in one piece
 * where a line ends (word joiners on both sides of the hyphen, which are neither seen nor read out).
 */
export const whole = (s: string): string => s.replace(/(\p{L})-(?=\p{L}{1,3}(?!\p{L}))/gu, '$1\u2060-\u2060');
