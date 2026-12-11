import { SackArt } from './art';

/** The sack with an unknown number; it shows its number once revealed (doc 07 §2, doc 08 §5.5 `bal/reveal`). */
export const MysterySack = ({ revealed, value }: { revealed: boolean; value: number }) => <SackArt revealed={revealed} value={value} />;
