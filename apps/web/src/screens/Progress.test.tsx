import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { useProgress } from '@/platform/progress/progressStore';
import { renderWithI18n } from '@/test/i18n';
import { Progress } from './Progress';

const renderProgress = async () => {
  const router = createMemoryRouter([{ path: '/progres', element: <Progress /> }, { path: '/jocuri', element: <p>library</p> }], { initialEntries: ['/progres'] });
  await renderWithI18n(<RouterProvider router={router} />);
  return router;
};

describe('Progress: home or class wording (review round 1)', () => {
  afterEach(() => useSettings.getState().set('classroomMode', false));

  it('at home (class mode off) speaks of the child and shows no class name field', async () => {
    useSettings.getState().set('classroomMode', false);
    useProgress.setState({ levels: {}, history: [] });
    await renderProgress();
    expect(screen.getByRole('heading', { level: 1, name: 'Progresul copilului' })).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: 'Numele clasei' })).toBeNull();
    expect(screen.getByText('Încă nu s-a jucat niciun nivel pe acest dispozitiv.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hai la joacă' })).toBeTruthy();   // the album's empty-state button
    expect(document.title).toBe('Progres | Poiana');
  });

  it('in class mode keeps „Progresul clasei” and the class name field', async () => {
    useSettings.getState().set('classroomMode', true);
    await renderProgress();
    expect(screen.getByRole('heading', { level: 1, name: 'Progresul clasei' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Numele clasei' })).toBeTruthy();
  });
});
