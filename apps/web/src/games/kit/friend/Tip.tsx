import { useEffect, useState } from 'react';
import type { Picture } from './types';

/**
 * The small moving picture of the run's tip, under the advice on the card of a level lost, in the games whose tips are drawn
 * (kit/friend/pictures.board.tsx): 132 by 88, and not at all where the card has no room for it (a phone of 320, a low screen).
 */
export default function Tip({ tell, still }: { tell: string; still: boolean }) {
  const [Drawn, setDrawn] = useState<Picture | null>(null);
  useEffect(() => {
    let on = true;
    void import('./pictures.board').then((m) => { const p = m.PICTURES_BOARD[tell]; if (on && p) setDrawn(() => p); }, () => { /* the words are there */ });
    return () => { on = false; };
  }, [tell]);
  return Drawn && <div data-tip-picture="" aria-hidden className="w-[8.5rem] overflow-hidden rounded-2xl border-2 border-border bg-card [@media(max-height:639px)]:hidden max-[359px]:hidden short:hidden [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"><Drawn still={still} /></div>;
}
