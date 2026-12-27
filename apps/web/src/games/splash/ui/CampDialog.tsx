import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@poiana/ui';
import type { Locale } from '../../kit/types';
import { Camp } from '../camp/Camp';

/**
 * The camp's screens in a dialog over the start panel (D-198): the same ones the game's page shows. A file apart from
 * the play screen, fetched the first time the camp's key is pressed: a child who just plays never loads it.
 */
export function CampDialog({ open, onOpenChange, locale, title, about }: { open: boolean; onOpenChange(open: boolean): void; locale: Locale; title: string; about: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" data-camp-dialog="" className="max-sm:px-[min(1.25rem,5vw)] dense:max-h-[calc(100dvh-16px)] dense:gap-[8px] dense:py-[12px]">
        <DialogHeader className="grid-cols-[minmax(0,1fr)] px-[min(1.5rem,10%)]">
          <DialogTitle className="[overflow-wrap:anywhere] max-sm:text-[length:min(var(--text-h2),8vw)]">{title}</DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere] max-sm:text-[length:min(var(--text-body),5.4vw)] max-sm:leading-snug dense:sr-only">{about}</DialogDescription>
        </DialogHeader>
        <DialogBody last className="max-sm:-mr-[min(1rem,4vw)] max-sm:pr-[min(1rem,4vw)]">
          <Camp locale={locale} />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
