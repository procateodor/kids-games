import { act, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initI18n } from '@/platform/i18n/init';
import { GATE_LOCK_MS, useGate } from '@/platform/session/gate';
import { renderWithI18n } from '@/test/i18n';
import { Gate } from './Gate';

const press = (digits: string) => { for (const d of digits) fireEvent.click(screen.getByRole('button', { name: d })); };
const product = () => { const { a, b } = useGate.getState().question; return a * b; };

describe('the adult gate', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await initI18n('ro');
    useGate.getState().close(); useGate.getState().unlock();
    await renderWithI18n(<MemoryRouter><Gate /></MemoryRouter>);
  });
  afterEach(() => vi.useRealTimers());

  it('has no text field: a keypad, and says what it is not', () => {
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('group', { name: 'Cifre' })).toBeTruthy();
    expect(screen.getByText(/Nu verifică vârsta nimănui/)).toBeTruthy();
  });

  it('opens on the right answer, typed on the keypad', () => {
    press(String(product()));
    fireEvent.click(screen.getByRole('button', { name: 'Continuă' }));
    expect(useGate.getState().passed).toBe(true);
  });

  it('announces the tries left, then the lock as an alert, then a new question', () => {
    const wrong = String(product() + 1);
    press(wrong); fireEvent.click(screen.getByRole('button', { name: 'Continuă' }));
    expect(screen.getByTestId('gate-announcement').textContent).toBe('Răspunsul nu este corect. Mai ai 2 încercări.');
    expect(screen.getByTestId('gate-announcement').getAttribute('role')).toBe('status');
    press(wrong); fireEvent.click(screen.getByRole('button', { name: 'Continuă' }));
    expect(screen.getByTestId('gate-announcement').textContent).toBe('Răspunsul nu este corect. Mai ai o încercare.');
    press(wrong); fireEvent.click(screen.getByRole('button', { name: 'Continuă' }));
    expect(screen.getByTestId('gate-announcement').getAttribute('role')).toBe('alert');
    expect(screen.getByTestId('gate-announcement').textContent).toBe('Prea multe încercări. Poți încerca din nou peste 30 de secunde.');
    expect((screen.getByRole('button', { name: '1' }) as HTMLButtonElement).disabled).toBe(true);
    act(() => { vi.advanceTimersByTime(GATE_LOCK_MS + 1000); });
    expect(screen.getByTestId('gate-announcement').textContent).toBe('Poți încerca din nou. Iată o întrebare nouă.');
    expect((screen.getByRole('button', { name: '1' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('a wrong answer shows on the box itself until the next digit, moves no key, and leaves the focus where it was (D-276)', () => {
    const box = () => screen.getByRole('group', { name: 'Răspunsul tău' });
    const line = () => box().parentElement!.parentElement!.childElementCount;
    const lines = line();
    const send = screen.getByRole('button', { name: 'Continuă' });
    expect(send).toHaveAttribute('aria-disabled', 'true');
    press(String(product() + 1));
    expect(send).not.toHaveAttribute('aria-disabled');
    send.focus();
    fireEvent.click(send);
    expect(box()).toHaveAttribute('data-wrong');
    expect(box()).toHaveClass('animate-shake', 'border-red-500');
    expect(line()).toBe(lines);
    expect(send).toHaveFocus();
    fireEvent.click(send);                               // (pressed again with nothing written: not a try)
    expect(useGate.getState().wrong).toBe(1);
    press('1');
    expect(box()).not.toHaveAttribute('data-wrong');
  });

  it('takes the physical keyboard too', () => {
    for (const d of String(product())) fireEvent.keyDown(window, { key: d });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(useGate.getState().passed).toBe(true);
  });
});
