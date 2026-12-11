import { act, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import roAccount from '@poiana/i18n/locales/ro/platform/account.json';
import { getI18n, initI18n } from '@/platform/i18n/init';
import { GATE_LOCK_MS, useGate } from '@/platform/session/gate';
import { renderWithI18n } from '@/test/i18n';
import { AdultGate } from './AdultGate';

const press = (digits: string) => { for (const d of digits) fireEvent.click(screen.getByRole('button', { name: d })); };
const product = () => { const { a, b } = useGate.getState().question; return a * b; };

describe('AdultGate', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await initI18n('ro');
    getI18n().addResourceBundle('ro', 'account', roAccount);
    useGate.getState().close(); useGate.getState().unlock();
    await renderWithI18n(<MemoryRouter><AdultGate /></MemoryRouter>);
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

  it('takes the physical keyboard too', () => {
    for (const d of String(product())) fireEvent.keyDown(window, { key: d });
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(useGate.getState().passed).toBe(true);
  });
});
