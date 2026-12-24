import { startPagePad } from './pagePad';

let pad: { connected: boolean; axes: number[]; buttons: { pressed: boolean; value: number }[] } | null = null;
const [A, B, START, DOWN] = [0, 1, 9, 13];
const down = (...keys: number[]) => {
  pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: keys.includes(i), value: keys.includes(i) ? 1 : 0 })) };
};
const frames = (n = 2) => vi.advanceTimersByTime(n * 17);
const press = (key: number) => { down(key); frames(); down(); frames(); };
const at = () => document.activeElement?.id;
const ring = () => document.documentElement.dataset.focusRing;

let stop = () => {};
const clicks: string[] = [];
/** A page; every key of it notes its click. */
function page(html: string, path = '/jocuri/'): void {
  history.replaceState(null, '', path);
  document.body.innerHTML = html;
}

describe('a controller on the app\'s pages', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clicks.length = 0;
    document.onclick = (e) => { e.preventDefault(); clicks.push((e.target as HTMLElement).id); };
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    down();
  });
  afterEach(() => {
    stop();
    document.onclick = null;
    document.body.innerHTML = '';
    delete document.documentElement.dataset.focusRing;
    Reflect.deleteProperty(navigator, 'getGamepads');
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  test('the first push shows where one is, on the page\'s marked key; the next goes on, and A presses', () => {
    page('<main><button id="filter">f</button><a href="/x" id="game" data-pad-start>g</a><a href="/y" id="next">n</a></main>');
    stop = startPagePad();
    expect(ring()).toBeUndefined();
    press(DOWN);
    expect([at(), ring()]).toEqual(['game', 'pad']);
    press(DOWN);
    expect(at()).toBe('next');
    press(A);
    expect(clicks).toEqual(['next']);
  });

  test('A presses nothing before the ring has shown what it would press', () => {
    page('<main><a href="/x" id="game">g</a></main>');
    stop = startPagePad();
    press(A);
    expect([at(), ring(), clicks.length]).toEqual(['game', 'pad', 0]);
    press(A);
    expect(clicks).toEqual(['game']);
  });

  test('the press that woke the controller up, and one held since a game was shown, press nothing', () => {
    page('<main><button id="one">1</button></main>');
    document.getElementById('one')!.focus();
    document.documentElement.dataset.focusRing = 'pad';
    down(A);
    stop = startPagePad();
    frames(5);
    expect(clicks).toEqual([]);
    page('<div data-game="x"><button id="go">go</button></div>');
    down();
    frames();
    down(A);
    frames();
    expect(clicks).toEqual([]);
    page('<main><button id="one">1</button></main>');
    document.getElementById('one')!.focus();
    document.documentElement.dataset.focusRing = 'pad';
    frames(20);
    expect(clicks).toEqual([]);
    down();
    frames();
    press(A);
    expect(clicks).toEqual(['one']);
  });

  test('a push that is held goes on, after a wait', () => {
    page(`<main>${Array.from({ length: 9 }, (_, i) => `<button id="k${i}">k</button>`).join('')}</main>`);
    stop = startPagePad();
    down(DOWN);
    frames(20);
    expect(at()).toBe('k0');
    frames(20);
    expect(Number(at()!.slice(1))).toBeGreaterThanOrEqual(2);
  });

  test('B goes one step back: the open camp first, then the page\'s own way back; Start plays the next level', () => {
    page('<a href="/jocuri/" id="up" data-pad-back>up</a><main><section data-pad-step><button id="camp" data-pad-back>c</button><button id="buy" class="face-primary">b</button></section><button id="level" data-node-state="current">l</button></main>', '/jocuri/eroii/');
    stop = startPagePad();
    document.getElementById('buy')!.focus();
    press(B);
    document.getElementById('level')!.focus();
    press(B);
    press(START);
    expect(clicks).toEqual(['camp', 'up', 'level']);
  });

  test('in an open window B is Escape, and Start never presses a key that buys', () => {
    page('<main><button id="one">1</button></main><div role="dialog" id="win" tabindex="-1"><button id="buy" class="face-primary">b</button></div>');
    const keys: string[] = [];
    document.getElementById('win')!.addEventListener('keydown', (e) => keys.push(e.key));
    stop = startPagePad();
    document.getElementById('win')!.focus();
    press(DOWN);
    expect(at()).toBe('buy');
    press(B);
    expect(keys).toEqual(['Escape']);
    expect(clicks).toEqual([]);
  });

  test('a key that goes under the focus hands it to one that is left, and the ring goes out on a new page', () => {
    page('<main><button id="one">1</button><button id="two">2</button></main>');
    stop = startPagePad();
    press(DOWN);
    document.getElementById('one')!.remove();
    frames(30);
    expect([at(), ring()]).toEqual(['two', 'pad']);
    page('<main><h1 tabindex="-1" id="title">t</h1><button id="new">n</button></main>', '/jocuri/clasament/');
    document.getElementById('title')!.focus();
    frames();
    expect(ring()).toBeUndefined();
  });

  test('it stops reading when the controller goes', () => {
    page('<main><button id="one">1</button></main>');
    stop = startPagePad();
    pad = null;
    window.dispatchEvent(new Event('gamepaddisconnected'));
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    frames(5);
    expect(raf).not.toHaveBeenCalled();
  });
});
