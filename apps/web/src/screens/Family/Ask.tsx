import type { ReactNode } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, cn,
} from '@poiana/ui';
import { WRAPS, useWords } from './form';

/** A question taller than the screen (large text, a phone on its side) scrolls inside its panel. */
const TALL = 'overflow-y-auto max-sm:px-[min(1.25rem,4vw)] [&>*]:shrink-0';
/** Side by side only where the words of both fit on one line; else one under the other, as on a phone. */
const KEY = cn(WRAPS, 'max-sm:h-auto max-sm:px-[min(1.25rem,4vw)] sm:min-w-fit');
/** The one that deletes: a deeper red than the library's, on which its white words are read easily. */
const DELETE = cn(KEY, '[--edge:#8f1414] [--face-hover:#a81a1a] [--face:var(--color-red-700)]');

/** The question before anything is deleted here. */
export function Ask({ open, onClose, title, body, yes, onYes, children }: { open: boolean; onClose(): void; title: string; body: string; yes: string; onYes(): void; children?: ReactNode }) {
  const t = useWords();
  return (
    <AlertDialog open={open} onOpenChange={(on) => { if (!on) onClose(); }}>
      <AlertDialogContent className={TALL}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogAction variant="danger" className={DELETE} onClick={onYes}>{yes}</AlertDialogAction>
          <AlertDialogCancel className={KEY}>{t.home.keep}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
