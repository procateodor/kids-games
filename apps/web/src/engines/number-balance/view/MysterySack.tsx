import { SackArt } from './art';

/** The sack with an unknown number; it shows its number once revealed (doc 07 §2, doc 08 §5.5 `bal/reveal`). Two sacks
 *  wear two colours (D-120). */
export const MysterySack = ({ revealed, value, tag }: { revealed: boolean; value: number; tag?: 'violet' | 'green' }) => <SackArt revealed={revealed} value={value} tag={tag} />;
