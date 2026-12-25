import { act, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { renderWithI18n } from '@/test/i18n';
import Below from './Below';

const show = () => renderWithI18n(<MemoryRouter><Below onOpen={() => {}} onEnter={() => {}} still /></MemoryRouter>);

it('the part for grown-ups says that several children can play here, and leads there; not in class mode', async () => {
  const { unmount } = await show();
  const card = screen.getByRole('link', { name: /Mai mulți copii pe acest dispozitiv/ });
  expect([card.getAttribute('href'), !!card.closest('#adulti')]).toEqual(['/cont', true]);
  unmount();
  act(() => useSettings.getState().set('classroomMode', true));
  await show();
  expect(screen.queryByRole('link', { name: /Mai mulți copii/ })).toBeNull();
});
