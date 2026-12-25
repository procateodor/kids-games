import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger,
  CommandDialog, CommandInput, CommandItem, CommandList, Sheet, SheetBody, SheetContent, SheetDescription, SheetTitle, SheetTrigger,
} from '@poiana/ui';

/**
 * Sheets (vaul), questions (radix-ui) and the palette (cmdk) share one stack of windows: each brings Radix's dialog, and
 * while they brought different copies of it, Escape over a question also closed the sheet under it.
 */
function Page() {
  const [palette, setPalette] = useState(false);
  return (
    <>
      <Sheet>
        <SheetTrigger>Setări</SheetTrigger>
        <SheetContent closeLabel="Închide">
          <SheetTitle>Setările</SheetTitle>
          <SheetDescription>Ale aparatului</SheetDescription>
          <SheetBody>
            <AlertDialog>
              <AlertDialogTrigger>Șterge</AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle>Ștergi progresul?</AlertDialogTitle>
                <AlertDialogDescription>Nu se mai întoarce.</AlertDialogDescription>
                <AlertDialogCancel>Nu</AlertDialogCancel>
                <AlertDialogAction>Da</AlertDialogAction>
              </AlertDialogContent>
            </AlertDialog>
            <button type="button" onClick={() => setPalette(true)}>Caută</button>
          </SheetBody>
        </SheetContent>
      </Sheet>
      <CommandDialog open={palette} onOpenChange={setPalette} title="Căutare">
        <CommandInput placeholder="Ce cauți?" />
        <CommandList><CommandItem>Șarpele</CommandItem></CommandList>
      </CommandDialog>
    </>
  );
}

const gone = (role: string, name: string) => waitFor(() => expect(screen.queryByRole(role, { name })).toBeNull());

describe('one stack of windows', () => {
  it('Escape closes the question alone, giving the focus back, and then the sheet', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(screen.getByRole('button', { name: 'Setări' }));
    await screen.findByRole('dialog', { name: 'Setările' });
    await user.click(screen.getByRole('button', { name: 'Șterge' }));
    await screen.findByRole('alertdialog', { name: 'Ștergi progresul?' });
    await user.keyboard('{Escape}');
    await gone('alertdialog', 'Ștergi progresul?');
    expect(screen.getByRole('dialog', { name: 'Setările' })).toHaveAttribute('data-state', 'open');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Șterge' })).toHaveFocus());
    await user.keyboard('{Escape}');
    // (it leaves the page once its slide has ended, and the focus goes back to the gear then: e2e/launch.spec.ts)
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Setările' })?.getAttribute('data-state') ?? 'closed').toBe('closed'));
  });

  it('the palette opened over a sheet closes alone too', async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(screen.getByRole('button', { name: 'Setări' }));
    await user.click(await screen.findByRole('button', { name: 'Caută' }));
    await waitFor(() => expect(screen.getByPlaceholderText('Ce cauți?')).toHaveFocus());
    await user.keyboard('{Escape}');
    await gone('dialog', 'Căutare');
    expect(screen.getByRole('dialog', { name: 'Setările' })).toHaveAttribute('data-state', 'open');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Caută' })).toHaveFocus());
  });
});
