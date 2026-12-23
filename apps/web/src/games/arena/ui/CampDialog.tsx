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
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{about}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {mode === 'maker' ? <FirstChampion locale={locale} /> : <Camp locale={locale} />}
        </DialogBody>
        {mode === 'maker' && (
          <DialogFooter>
            <Button type="button" size="lg" block onClick={() => { setSave((prev) => ({ ...prev, made: true })); onDone(); }}>{done}</Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
