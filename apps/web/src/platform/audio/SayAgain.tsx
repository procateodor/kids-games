import type { ReactNode } from 'react';
import { Volume2 } from 'lucide-react';
import { cn } from '@poiana/ui';
import type { Speech } from './useSpeech';

/** The friend beside a line, as a key that says the line again; only the friend where nothing can speak. */
export function SayAgain({ voice, line, label, className, children }: { voice: Pick<Speech, 'can' | 'say'>; line: string; label: string; className?: string; children: ReactNode }) {
  if (!voice.can) return children;
  return (
    <button type="button" data-say aria-label={label} onClick={() => voice.say(line)}
      className={cn('relative shrink-0 cursor-pointer rounded-full transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring', className)}>
      {children}
      <span aria-hidden className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full border-2 border-card bg-blue-500 text-white [&_svg]:size-3.5"><Volume2 strokeWidth={3} /></span>
    </button>
  );
}
