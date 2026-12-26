import { useEffect, useState } from 'react';
import type { Picture } from './types';

/** A tip's small moving picture beside the advice on the card, in the games whose tips are drawn (kit/friend/pictures.board.tsx). */
export default function Tip({ tell, still }: { tell: string; still: boolean }) {
  const [Drawn, setDrawn] = useState<Picture | null>(null);
  useEffect(() => {
    let on = true;
    void import('./pictures.board').then((m) => { const p = m.PICTURES_BOARD[tell]; if (on && p) setDrawn(() => p); }, () => { /* the words are there */ });
    return () => { on = false; };
  }, [tell]);
  return Drawn && <div data-tip-picture="" aria-hidden className="overflow-hidden rounded-2xl border-2 border-border [&_svg]:block"><Drawn still={still} /></div>;
}
