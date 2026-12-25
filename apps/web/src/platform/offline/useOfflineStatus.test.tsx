import { afterEach, describe, expect, it, vi } from 'vitest';
import { openPage, playOnce, type Page } from '@/test/pages';

const pwa = vi.hoisted(() => ({ ready: false }));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({ needRefresh: [false], offlineReady: [pwa.ready], updateServiceWorker: async () => undefined }),
}));

const ends: (() => void)[] = [];
afterEach(() => { ends.splice(0).forEach((end) => end()); localStorage.clear(); pwa.ready = false; });

/** The page's own copy of the notice: `told` lists what is on its stage, `game` opens a game over it. */
async function offline(p: Page) {
  const [{ render, act }, { useOfflineStatus }, { ToastHost }, { useToasts }, { getI18n, initI18n }, { I18nextProvider }] = await Promise.all([
    import('@testing-library/react'), import('./useOfflineStatus'), import('@/ui/Toast'), import('@/ui/toastStore'), import('@/platform/i18n/init'), import('react-i18next'),
  ]);
  await initI18n('ro');
  const App = ({ paused }: { paused: boolean }) => { useOfflineStatus(); return <I18nextProvider i18n={getI18n()}><ToastHost paused={paused} /></I18nextProvider>; };
  const view = render(<App paused={false} />);
  ends.push(() => view.unmount());
  const settle = () => act(async () => { await vi.dynamicImportSettled(); });
  await settle();
  return {
    who: p.who, told: () => useToasts.getState().queue.map((t) => t.id),
    game: async () => { view.rerender(<App paused />); await settle(); },
  };
}

describe('„works without internet”, told to the child who plays', () => {
  it('waits for a new child’s first game, though another child of the tablet has played; then is told once for all', async () => {
    const first = await openPage();
    playOnce(first);
    const kid = first.family.addKid('mimi') as { id: string };
    const before = await offline(first);
    await before.game();                               // (a game was started on the first child’s page)
    await first.family.play(kid.id);

    pwa.ready = true;
    const second = await openPage();
    const now = await offline(second);
    expect([now.who, now.told()]).toEqual([kid.id, []]);
    await now.game();
    expect(now.told()).toEqual(['offline-ready']);

    await second.family.play('');
    const again = await offline(await openPage());
    await again.game();
    expect([again.who, again.told()]).toEqual(['', []]);
  });

  it('comes at once for a child who has played, right after the switch to them', async () => {
    const first = await openPage();
    playOnce(first);
    const kid = first.family.addKid('mimi') as { id: string };
    await first.family.play(kid.id);
    await (await openPage()).family.play('');
    pwa.ready = true;
    expect((await offline(await openPage())).told()).toEqual(['offline-ready']);
  });
});
