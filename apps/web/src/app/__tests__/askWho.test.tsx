import { act, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import * as family from '@/platform/storage/family';
import { App, askWho } from '../App';
import { initI18n } from '@/platform/i18n/init';

const code = vi.hoisted(() => { let come = () => {}; const coming = new Promise<void>((r) => { come = r; }); return { coming, come: () => come() }; });
vi.mock('@/screens/Family/route', async (real) => { await code.coming; return real(); });

it('from an open page to the question on a slow net: the page’s own ground with its leaf, never an empty one, and back to normal once it is there', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 3, 1).getTime() });
  family.addKid('oac');
  window.history.replaceState(null, '', '/nicaieri');
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);
  await initI18n('ro', { all: true });
  render(<App />, { container: root });
  vi.setSystemTime(Date.now() + 3_600_000);
  const n = window.history.length;
  let going!: Promise<void>;
  act(() => { going = askWho('/jocuri/misiuni/'); void askWho('/jocuri/'); });     // (pressed twice: once)
  await new Promise((r) => setTimeout(r, 30));
  expect([root.style.visibility, document.body.classList.contains('boot')]).toEqual(['hidden', true]);
  code.come();
  await act(() => going);
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Cine se joacă?' })).toBeVisible());
  expect([root.style.visibility, document.body.classList.contains('boot'), window.history.length]).toEqual(['', false, n]);
  expect(window.location.search).toBe('?spre=%2Fjocuri%2Fmisiuni%2F');
  vi.useRealTimers();
});
