import { useState } from 'react';
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog, DialogContent, DialogTitle, Popover, PopoverContent, PopoverTrigger } from '@poiana/ui';
import { useDoubleTap } from '../doubleTap';

let now = 10_000;
/** The window hears of a press outside it a task later. */
const settled = () => act(() => new Promise<void>((r) => { setTimeout(r, 20); }));
/** A tap as a finger makes it, `ms` after the one before. */
const tap = (el: Element, ms = 1000, at = { clientX: 40, clientY: 40 }) => {
  now += ms;
  const press = (e: Event) => { Object.defineProperty(e, 'timeStamp', { value: now }); fireEvent(el, e); };
  press(createEvent.pointerDown(el, { ...at, isPrimary: true, pointerType: 'mouse', button: 0 }));
  now += 60;
  press(createEvent.click(el, { ...at, detail: 1 }));
};

function App({ onLogo, from = '/jocuri/sarpele/', to = '/jocuri/' }: { onLogo: () => void; from?: string; to?: string }) {
  const [page, setPage] = useState(from);
  const [guide, setGuide] = useState(false);
  useDoubleTap(page);
  return page === to ? <button type="button" onClick={onLogo}>Poiana</button> : (
    <>
      <button type="button" onClick={() => setPage(to)}>Înapoi</button>
      <button type="button" onClick={() => setGuide(true)}>Ghid</button>
      <Popover><PopoverTrigger>Nivelul 1</PopoverTrigger><PopoverContent>Cardul</PopoverContent></Popover>
      <Dialog open={guide} onOpenChange={setGuide}><DialogContent aria-describedby={undefined}><DialogTitle>Unitatea</DialogTitle><button type="button" onClick={onLogo}>Alege</button></DialogContent></Dialog>
    </>
  );
}

describe('the second half of a double tap', () => {
  beforeEach(() => { vi.spyOn(performance, 'now').mockImplementation(() => now); });
  afterEach(() => { vi.restoreAllMocks(); });

  it('does not press what the new page put under the finger; a tap made for it does', () => {
    const logo = vi.fn();
    render(<App onLogo={logo} />);
    tap(screen.getByText('Înapoi'));
    tap(screen.getByText('Poiana'), 180);
    tap(screen.getByText('Poiana'), 180);
    expect(logo).not.toHaveBeenCalled();
    tap(screen.getByText('Poiana'), 600);
    expect(logo).toHaveBeenCalledTimes(1);
  });

  it('takes every press on a grown-up’s form, however soon the page has come', () => {
    const send = vi.fn();
    render(<App onLogo={send} from="/cont/date" to="/planuri/scoala" />);
    tap(screen.getByText('Înapoi'));
    tap(screen.getByText('Poiana'), 60);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('waits out an impatient second tap when the page was slow to come', () => {
    const logo = vi.fn();
    render(<App onLogo={logo} />);
    // the page takes 640 ms to come; the second tap falls 60 ms after it
    const back = screen.getByText('Înapoi');
    back.addEventListener('click', () => { now += 640; });
    tap(back);
    tap(screen.getByText('Poiana'), 60);
    expect(logo).not.toHaveBeenCalled();
    tap(screen.getByText('Poiana'), 500);
    expect(logo).toHaveBeenCalledTimes(1);
  });

  it('lets a quick tap in another place through', () => {
    const logo = vi.fn();
    render(<App onLogo={logo} />);
    tap(screen.getByText('Înapoi'));
    tap(screen.getByText('Poiana'), 180, { clientX: 200, clientY: 40 });
    expect(logo).toHaveBeenCalledTimes(1);
  });

  it('does not shut the card the first half opened; a later tap does', () => {
    render(<App onLogo={() => {}} />);
    tap(screen.getByText('Nivelul 1'));
    tap(screen.getByText('Nivelul 1'), 180);
    expect(screen.getByText('Cardul')).toBeInTheDocument();
    tap(screen.getByText('Nivelul 1'), 800);
    expect(screen.queryByText('Cardul')).toBeNull();
  });

  it('does not shut a window by its backdrop; a later tap does', async () => {
    render(<App onLogo={() => {}} />);
    tap(screen.getByText('Ghid'));
    await settled();
    tap(document.querySelector('[data-slot="dialog-overlay"]')!, 180);
    await settled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    tap(document.querySelector('[data-slot="dialog-overlay"]')!, 800);
    await settled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not choose in a window that has just come up under the finger; quick taps made in it count each', async () => {
    const choose = vi.fn();
    render(<App onLogo={choose} />);
    tap(screen.getByText('Ghid'));
    await settled();
    tap(screen.getByText('Alege'), 180);
    expect(choose).not.toHaveBeenCalled();
    tap(screen.getByText('Alege'), 800);
    tap(screen.getByText('Alege'), 180);
    expect(choose).toHaveBeenCalledTimes(2);
  });
});
