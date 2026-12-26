import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@poiana/ui';
import { useGameSave } from '../../kit/save';
import type { Locale } from '../../kit/types';
import { Camp, FirstChampion } from '../camp/Camp';
import { readSave } from '../engine/save';

/**
 * The camp's screens in a dialog over the start panel (D-199): the same ones the game's page shows, or, before the
 * very first match, the champion's maker with a key that starts the match. A file apart from the play screen, fetched
 * the first time it is opened: a child who just plays on never loads it.
 */
export function CampDialog({ mode, open, onOpenChange, locale, title, about, done, onDone }: {
  mode: 'camp' | 'maker'; open: boolean; onOpenChange(open: boolean): void; locale: Locale; title: string; about: string; done: string; onDone(): void;
}) {
  const [, setSave] = useGameSave('turnirul', readSave);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" data-camp-dialog="" className="max-sm:px-[min(1.25rem,5vw)] dense:max-h-[calc(100dvh-16px)] dense:gap-[8px] dense:py-[12px]">
        <DialogHeader className="grid-cols-[minmax(0,1fr)] px-[min(1.5rem,10%)]">
          <DialogTitle className="[overflow-wrap:anywhere] max-sm:text-[length:min(var(--text-h2),8vw)]">{title}</DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere] max-sm:text-[length:min(var(--text-body),5.4vw)] max-sm:leading-snug dense:sr-only">{about}</DialogDescription>
        </DialogHeader>
        <DialogBody className="max-sm:-mr-[min(1rem,4vw)] max-sm:pr-[min(1rem,4vw)]">
          {mode === 'maker' ? <FirstChampion locale={locale} /> : <Camp locale={locale} />}
        </DialogBody>
        {mode === 'maker' && (
          <DialogFooter>
            <Button type="button" size="lg" block className="h-auto min-h-[min(3.5rem,17vw)] py-[min(0.5rem,2.5vw)] dense:min-h-[48px] leading-tight whitespace-normal max-sm:text-[length:min(var(--text-body),5.4vw)]" onClick={() => { setSave((prev) => ({ ...prev, made: true })); onDone(); }}>{done}</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
