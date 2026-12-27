import { Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@poiana/ui';
import type { Locale } from '../../kit/types';
import { Camp } from '../camp/Camp';

/**
 * The camp's screens in a dialog over the start panel (D-200): the same ones the game's page shows. A file apart from
 * the play screen, fetched the first time the hangar's key is pressed: a child who just plays never loads it.
 */
export function HangarDialog({ open, onOpenChange, locale, title, about }: { open: boolean; onOpenChange(open: boolean): void; locale: Locale; title: string; about: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" data-camp-dialog="" className="dense:max-h-[calc(100dvh-16px)] dense:gap-[8px] dense:py-[12px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="dense:sr-only">{about}</DialogDescription>
        </DialogHeader>
        <DialogBody last>
          <Camp locale={locale} />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
