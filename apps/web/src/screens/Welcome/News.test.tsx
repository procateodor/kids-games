import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import { News } from './News';

describe('News sign-up on the landing (D-098, restored in D-102: no gate by the product owner\'s choice; nothing sent or kept)', () => {
  beforeEach(() => useSettings.getState().set('classroomMode', false));
  afterEach(() => vi.restoreAllMocks());

  it('shows the e-mail field with its (visually hidden) label', async () => {
    await renderWithI18n(<News />);
    expect(screen.getByRole('heading', { level: 2, name: 'Vești despre jocurile noi' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Adresa de e-mail' }).getAttribute('autocomplete')).toBe('email');
  });

  it('checks the address, sends nothing, keeps nothing and says so', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await renderWithI18n(<News />);
    const field = screen.getByRole('textbox', { name: 'Adresa de e-mail' }) as HTMLInputElement;
    // D-113: the button stays disabled until the address looks whole; leaving the field says what is wrong
    expect((screen.getByRole('button', { name: 'Anunțați-mă' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(field, { target: { value: 'not-an-address' } });
    expect((screen.getByRole('button', { name: 'Anunțați-mă' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.blur(field);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Scrieți o adresă de e-mail întreagă.')).toBeTruthy();
    fireEvent.change(field, { target: { value: 'ana@example.test' } });
    expect((screen.getByRole('button', { name: 'Anunțați-mă' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Anunțați-mă' }));
    expect(screen.getByRole('status').textContent).toMatch(/nu a fost trimisă și nu a fost păstrată/);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('is not shown in classroom mode', async () => {
    useSettings.getState().set('classroomMode', true);
    const { container } = await renderWithI18n(<News />);
    expect(container.textContent).toBe('');
  });
});
