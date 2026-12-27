import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { storageStatus, unsaved } from '@/platform/storage/safeStorage';
import { useToasts } from '@/ui/toastStore';
import { STILL_MS, goingOn, watchHands } from './quiet';

const go = (path: string) => { history.replaceState(null, '', path); };
/** Some seconds later, with nobody touching anything. */
const later = () => { goingOn(); vi.advanceTimersByTime(STILL_MS); return goingOn(); };
const over = (html: string) => { document.body.insertAdjacentHTML('beforeend', html); };

describe('whether something is going on here', () => {
  beforeEach(() => { vi.useFakeTimers(); storageStatus.available = true; document.body.innerHTML = '<div id="root"><main></main></div>'; go('/jocuri/'); watchHands(); });
  afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; useToasts.setState({ queue: [] }); unsaved.clear(); go('/'); });

  it.each(['/', '/jocuri', '/jocuri/', '/jocuri/sarpele/', '/jocuri/misiuni', '/jocuri/clasament/', '/cine/?spre=%2Fjocuri%2F'])('nothing on %s, left alone for some seconds', (path) => {
    go(path);
    expect(later()).toBeNull();
  });
  it.each(['/joaca/sarpele/nivel/u1-1', '/joaca/sarpele/fara-sfarsit/calm', '/joaca/sarpele/in-doi', '/jocuri/in-doi',
    // two at once or in turns, from the first question to the end: one address (D-278)
    '/joaca/hopa/in-doi/', '/joaca/racheta/in-doi', '/jocuri/in-doi/', '/jocuri/profil/', '/cont', '/cont/copii', '/cont/progres', '/nimic', '/jocuri/a/b'])('something always on %s', (path) => {
    go(path);
    expect(later()).toBe('page');
  });
  it.each([
    ['a panel', '<div role="dialog"></div>'], ['a menu', '<div role="menu"></div>'], ['what is unfolded', '<button aria-expanded="true"></button>'],
    ['what says so itself', '<div data-busy></div>'], ['what is on its way', '<div aria-busy="true"></div>'],
  ])('%s holds the page', (_, html) => { over(html); expect(later()).toBe('open'); });
  it('a field in use, or with something written in it', () => {
    over('<input id="a"><input type="checkbox" checked>');
    expect(later()).toBeNull();
    const a = document.querySelector<HTMLInputElement>('#a')!;
    a.focus();
    expect(later()).toBe('writing');
    a.value = 'Ana';
    a.blur();
    expect(later()).toBe('writing');
  });
  it('the child’s hand, and a page just come to', () => {
    expect(later()).toBeNull();
    window.dispatchEvent(new Event('pointerdown'));
    expect(goingOn()).toBe('hands');
    expect(later()).toBeNull();
    go('/jocuri/racheta/');
    expect(goingOn()).toBe('hands');
    expect(later()).toBeNull();
  });
  it('what is only in this page’s memory, a notice, the voice, what still moves, a page still loading', () => {
    unsaved.set('k', 'v');
    expect(later()).toBe('unsaved');
    unsaved.clear();
    useToasts.getState().show({ id: 'offline-ready', text: 'Gata!' });
    expect(later()).toBe('notice');
    useToasts.setState({ queue: [] });
    vi.stubGlobal('speechSynthesis', { speaking: true, pending: false });
    expect(later()).toBe('voice');
    vi.unstubAllGlobals();
    const moving = (endTime: number) => { document.getAnimations = () => [{ playState: 'running', effect: { getComputedTiming: () => ({ endTime }) } } as unknown as Animation]; };
    moving(900);
    expect(later()).toBe('motion');
    moving(Infinity);
    expect(later()).toBeNull();
    // @ts-expect-error test cleanup (jsdom has none)
    delete document.getAnimations;
    over('<div class="boot" data-first></div>');       // (left in the page by scripts/prerender-hero.mjs)
    expect(later()).toBeNull();
    over('<div role="status" class="crossing"></div>');
    expect(later()).toBe('loading');
    document.querySelector('.crossing')!.remove();
    document.querySelector('#root')!.innerHTML = '';
    expect(later()).toBe('loading');
  });
});
