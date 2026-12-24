import * as React from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../overlays/dialog';
import type { ChestState } from './art';
import { Confetti } from './celebrate';
import { RewardChest } from './rewards';
import { INSTANT, SPRING_POP } from './tones';

/** One thing that was inside: its art (a gem), the amount ("+20") and what it is, for screen readers ("pietre prețioase"). */
export interface RewardDialogItem {
  icon: React.ReactNode;
  amount: React.ReactNode;
  label: string;
}

export interface RewardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  /** One sentence that says what was won (read out with the title). */
  description: React.ReactNode;
  rewards: RewardDialogItem[];
  continueLabel?: string;
  closeLabel?: string;
  /** Where the focus goes as it closes, when what opened it has gone (a claimed chest's key): `preventDefault`, then focus. */
  onCloseAutoFocus?: (event: Event) => void;
}

/**
 * What a chest held (D-128): a dialog in which the chest opens by itself, a little confetti flies and the rewards pop
 * out of it, then one CONTINUE key. Under reduced motion the chest is simply open and nothing flies.
 */
export function RewardDialog({ open, onOpenChange, title, description, rewards, continueLabel = 'Continuă', closeLabel = 'Închide', onCloseAutoFocus }: RewardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" closeLabel={closeLabel} data-slot="reward-dialog" onCloseAutoFocus={onCloseAutoFocus} className="items-center text-center">
        <OpeningChest rewards={rewards} />
        <DialogHeader className="px-0">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="w-full">
          <DialogClose asChild><Button variant="gold" size="lg">{continueLabel}</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Mounted with each opening of the dialog, so every chest starts closed. */
function OpeningChest({ rewards }: { rewards: RewardDialogItem[] }) {
  const reduce = useReducedMotionConfig();
  const [state, setState] = React.useState<ChestState>(reduce ? 'open' : 'ready');
  const [fire, setFire] = React.useState(0);
  React.useEffect(() => {
    if (state !== 'ready') return;
    // a beat to see the closed chest before the lid flies
    const t = window.setTimeout(() => setState('opening'), 450);
    return () => window.clearTimeout(t);
  }, [state]);
  const done = React.useCallback(() => { setState('open'); setFire((n) => n + 1); }, []);
  return (
    <div className="relative grid justify-items-center gap-3 pt-2">
      <Confetti fire={fire} count={28} spread={150} />
      <RewardChest state={state} size="lg" onOpenComplete={done} />
      <div className="flex min-h-12 flex-wrap justify-center gap-2" aria-hidden>
        {state === 'open' && rewards.map((r, i) => (
          <motion.span
            key={r.label}
            className={cn('slab-border inline-flex items-center gap-1.5 rounded-full bg-card px-4 py-1.5 text-h2 font-black tabular-nums text-heading [&_svg]:size-7')}
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.5 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={reduce ? INSTANT : { ...SPRING_POP, delay: 0.08 * i }}
          >
            {r.icon}{r.amount}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
