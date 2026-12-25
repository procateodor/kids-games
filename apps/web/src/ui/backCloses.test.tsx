import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AlertDialog, AlertDialogContent, AlertDialogTitle, Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  Popover, PopoverContent, PopoverTrigger, Select, SelectContent, SelectItem, SelectTrigger, Sheet, SheetContent, SheetTitle,
} from '@poiana/ui';

/** The browser's close watcher, as Chrome on Android has it: `back()` is the phone's back key. */
const watching: Array<{ onclose: (() => void) | null; destroy(): void }> = [];
class CloseWatcher {
  onclose: (() => void) | null = null;
  constructor() { watching.push(this); }
  destroy() { const i = watching.indexOf(this); if (i >= 0) watching.splice(i, 1); }
}
const back = () => act(() => { const w = watching.at(-1)!; const close = w.onclose; w.destroy(); close?.(); });

describe('a phone’s back key', () => {
  afterEach(() => { vi.unstubAllGlobals(); watching.length = 0; });

  const windows = {
    dialog: (onOpenChange: (o: boolean) => void) => <Dialog open onOpenChange={onOpenChange}><DialogContent aria-describedby={undefined}><DialogTitle>Ghid</DialogTitle></DialogContent></Dialog>,
    sheet: (onOpenChange: (o: boolean) => void) => <Sheet open onOpenChange={onOpenChange}><SheetContent aria-describedby={undefined}><SheetTitle>Ghid</SheetTitle></SheetContent></Sheet>,
    confirm: (onOpenChange: (o: boolean) => void) => <AlertDialog open onOpenChange={onOpenChange}><AlertDialogContent aria-describedby={undefined}><AlertDialogTitle>Ghid</AlertDialogTitle></AlertDialogContent></AlertDialog>,
    card: (onOpenChange: (o: boolean) => void) => <Popover open onOpenChange={onOpenChange}><PopoverTrigger>Cheie</PopoverTrigger><PopoverContent>Ghid</PopoverContent></Popover>,
    menu: (onOpenChange: (o: boolean) => void) => <DropdownMenu open onOpenChange={onOpenChange}><DropdownMenuTrigger>Cheie</DropdownMenuTrigger><DropdownMenuContent><DropdownMenuItem>Ghid</DropdownMenuItem></DropdownMenuContent></DropdownMenu>,
    select: (onOpenChange: (o: boolean) => void) => <Select open onOpenChange={onOpenChange}><SelectTrigger>Cheie</SelectTrigger><SelectContent><SelectItem value="a">Ghid</SelectItem></SelectContent></Select>,
  };
  for (const [name, draw] of Object.entries(windows)) {
    it(`closes an open ${name}, and lets go once it is closed`, () => {
      vi.stubGlobal('CloseWatcher', CloseWatcher);
      const change = vi.fn();
      const view = render(draw(change));
      expect(screen.getByText('Ghid')).toBeInTheDocument();
      expect(watching).toHaveLength(1);
      back();
      expect(change).toHaveBeenCalledExactlyOnceWith(false);
      view.unmount();
      expect(watching).toHaveLength(0);
    });
  }

  it('changes nothing in a browser without the watcher', () => {
    render(windows.dialog(() => {}));
    expect(screen.getByRole('dialog', { name: 'Ghid' })).toBeInTheDocument();
  });
});
