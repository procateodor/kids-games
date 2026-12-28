import { act, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import * as family from '@/platform/storage/family';
import { renderWithI18n } from '@/test/i18n';
import { FootSlot } from './foot';
import { WhoSlot } from './slots';

/** What the games' pages show of all this, and when they show nothing. */
const both = (fresh = false, me = false) => renderWithI18n(<MemoryRouter><WhoSlot /><FootSlot fresh={fresh} me={me} /></MemoryRouter>);
const adults = () => screen.queryByRole('link', { name: 'Pentru adulți' });

describe('the small keys on the games’ pages', () => {
  it('one child: no face, only the quiet way for adults at the foot; on the first day not even that', async () => {
    await both();
    await waitFor(() => expect(adults()).toBeTruthy());
    expect(screen.queryByTestId('who-key')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Cine se joacă?' })).toBeNull();
    document.body.innerHTML = '';
    await both(true);
    await act(async () => { await import('./Keys'); });
    expect(adults()).toBeNull();
  });
  it('one child: on their own page the row leads to „Cine se joacă?” too, where a new child is added; not on the first day', async () => {
    await both(false, true);
    await waitFor(() => expect(screen.getByRole('link', { name: 'Cine se joacă?' }).getAttribute('href')).toBe('/cine/'));
    document.body.innerHTML = '';
    await both(true, true);
    await act(async () => { await import('./Keys'); });
    expect(document.querySelectorAll('a')).toHaveLength(0);
  });
  it('several children: the face of the one who plays, and the row, the first day too', async () => {
    family.addKid('oac');
    await both(true);
    await waitFor(() => expect(screen.getByTestId('who-key').getAttribute('aria-label')).toBe('Cine se joacă? Acum: Țup'));
    expect(screen.getByRole('link', { name: 'Cine se joacă?' }).getAttribute('href')).toBe('/cine/');
  });
  it('class mode: nothing', async () => {
    family.addKid('oac');
    act(() => useSettings.getState().set('classroomMode', true));
    await both(false, true);
    await act(async () => { await import('./Keys'); });
    expect(document.querySelectorAll('a')).toHaveLength(0);
  });
});
