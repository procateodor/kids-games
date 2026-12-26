import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { Sticker } from './Sticker';

/** The sticker a run won, on its card: it lands beside its name as if pressed on by a thumb, and lies still. */
export default function Won({ id, still, children }: { id: string; still: boolean; children: ReactNode }): ReactNode {
  return (
    <>
      <motion.span className="grid shrink-0" initial={still ? false : { scale: 2.4, rotate: -24, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }}
        transition={still ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 15, delay: 0.9 }}><Sticker id={id} className="size-12! short:size-9!" /></motion.span>
      {children}
    </>
  );
}
