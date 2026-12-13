import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import { News } from './News';

const renderNews = () => renderWithI18n(<RouterProvider router={createMemoryRouter([{ path: '/', element: <News /> }])} />);

describe('News on the landing (D-102: no sign-up form until sign-up is real)', () => {
  beforeEach(() => useSettings.getState().set('classroomMode', false));

  it('says where new games appear and links to the games, with no form and no address field', async () => {
    await renderNews();
    expect(screen.getByRole('heading', { level: 2, name: 'Jocurile noi apar direct în poiană' })).toBeTruthy();
    expect(screen.getByText(/Nu e nevoie de abonare/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Vezi toate jocurile' }).getAttribute('href')).toBe('/jocuri/');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(document.querySelector('form')).toBeNull();
  });

  it('is not shown in classroom mode', async () => {
    useSettings.getState().set('classroomMode', true);
    const { container } = await renderNews();
    expect(container.textContent).toBe('');
  });
});
