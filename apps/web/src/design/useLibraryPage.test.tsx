import { readFileSync } from 'node:fs';
import { act, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { useLibraryPage } from './useLibraryPage';

function One() { useLibraryPage({ fluid: true }); return <p>one</p>; }
function Two() { useLibraryPage({ fluid: true }); return <p>two</p>; }
const html = document.documentElement;

afterEach(() => act(() => useSettings.setState({ brand: 'poiana' })));

it('one library page after another leaves the page’s theme alone; the last one takes it off', async () => {
  const page = render(<One key="1" />);
  await act(async () => {});
  expect([html.dataset.brand, html.hasAttribute('data-ui-page'), document.body.hasAttribute('data-ui')]).toEqual(['poiana', true, true]);
  const changes: string[] = [];
  const watch = new MutationObserver((l) => changes.push(...l.map((m) => m.attributeName!)));
  html.classList.remove('theme-switching');
  watch.observe(html, { attributes: true });
  watch.observe(document.body, { attributes: true });
  watch.takeRecords();
  page.rerender(<Two key="2" />);
  await act(async () => {});
  // (`setAttribute` with the value it has is told too; what is asked is that nothing went away and no theme was put on)
  expect(changes.filter((c) => c === 'data-brand' || c === 'class')).toEqual([]);
  expect(html.dataset.brand).toBe('poiana');
  watch.disconnect();
  page.unmount();
  await act(async () => {});
  expect([html.dataset.brand, html.hasAttribute('data-ui-page'), document.body.hasAttribute('data-ui')]).toEqual([undefined, false, false]);
});

it('the script before the first paint puts on the theme that the page asks for, so nothing is styled twice', async () => {
  // (the very text that the build writes into index.html)
  const run = new Function(readFileSync('src/design/theme-init.js', 'utf8')) as () => void;
  const was = location.pathname;
  const seen = (path: string) => { history.replaceState(null, '', path); html.removeAttribute('data-brand'); html.removeAttribute('data-ui-page'); run(); return [html.dataset.brand, html.hasAttribute('data-ui-page')]; };
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { brand: 'marea' } }));
  for (const path of ['/', '/jocuri/', '/jocuri/sarpele/', '/joaca/sarpele/nivel/u1-1', '/cine']) expect([path, ...seen(path)]).toEqual([path, 'marea', true]);
  expect(seen('/altceva')).toEqual([undefined, false]);
  // (the child whose turn it is has a theme of their own)
  localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: 'abc234' }));
  localStorage.setItem('poiana.settings.v1@abc234', JSON.stringify({ state: { brand: 'cosmos' } }));
  expect(seen('/')).toEqual(['cosmos', true]);
  localStorage.removeItem('poiana.who.v1'); localStorage.removeItem('poiana.settings.v1@abc234');
  localStorage.removeItem('poiana.settings.v1');
  expect(seen('/')).toEqual(['poiana', true]);
  html.classList.remove('theme-switching');
  const page = render(<One />);
  await act(async () => {});
  expect(html.classList.contains('theme-switching')).toBe(false);
  page.unmount();
  history.replaceState(null, '', was);
  await act(async () => {});
});
