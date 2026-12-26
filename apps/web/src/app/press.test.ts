import { watchPresses } from './press';

const p = (x: number, y: number, more: object = {}) => ({ pointerId: 1, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: x, clientY: y, ...more });
const send = (el: Element, type: string, x: number, y: number, more: object = {}) => el.dispatchEvent(new PointerEvent(type, p(x, y, more)));

describe('a finger on a key (D-273)', () => {
  let stop = () => {};
  let key: HTMLButtonElement;
  const pressed = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<button><span>Joacă</span></button><p>nimic</p>';
    key = document.querySelector('button')!;
    key.getBoundingClientRect = () => new DOMRect(100, 100, 80, 60);
    pressed.mockClear();
    key.addEventListener('click', pressed);
    stop = watchPresses();
  });
  afterEach(() => { stop(); vi.useRealTimers(); document.body.innerHTML = ''; });
  const sign = () => key.hasAttribute('data-pressed');

  test('it shows its press at once, long enough to be seen, and not when the finger has left it', () => {
    send(key.firstElementChild!, 'pointerdown', 120, 120);
    expect(sign()).toBe(true);
    send(key, 'pointermove', 120, 200);
    expect(sign()).toBe(false);
    send(key, 'pointermove', 120, 130);
    expect(sign()).toBe(true);
    send(key, 'pointerup', 120, 130);
    expect(sign()).toBe(true);
    vi.advanceTimersByTime(100);
    expect(sign()).toBe(false);
  });

  test('a key that keeps the finger to itself shows its press until the finger lifts, and is not marked again by a move', () => {
    key.style.touchAction = 'none';
    send(key, 'pointerdown', 120, 120);
    send(key, 'pointermove', 120, 300);
    expect(sign()).toBe(true);
    // (a pad has given the sign to its next arrow)
    key.removeAttribute('data-pressed');
    send(key, 'pointermove', 120, 130);
    expect(sign()).toBe(false);
    key.setAttribute('data-pressed', 'true');
    send(key, 'pointercancel', 120, 300);
    expect(sign()).toBe(false);
  });

  test('a page that scrolls under the finger takes the press away, and no click follows', () => {
    send(key, 'pointerdown', 120, 120);
    send(key, 'pointercancel', 120, 130);
    expect(sign()).toBe(false);
    vi.advanceTimersByTime(100);
    expect(pressed).not.toHaveBeenCalled();
  });

  test('a finger that slid on its way up still presses, once, whether or not the browser says so', () => {
    send(key, 'pointerdown', 120, 120); send(key, 'pointerup', 140, 126);
    vi.advanceTimersByTime(100);
    expect(pressed).toHaveBeenCalledTimes(1);
    send(key, 'pointerdown', 120, 120); send(key, 'pointerup', 122, 120);
    key.firstElementChild!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    vi.advanceTimersByTime(100);
    expect(pressed).toHaveBeenCalledTimes(2);
  });

  test('a click of the browser that comes late, after the one sent in its place, is the same press; the next press is its own', () => {
    const late = () => key.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    send(key, 'pointerdown', 120, 120); send(key, 'pointerup', 121, 120);
    vi.advanceTimersByTime(60);
    expect(pressed).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(300);
    late();
    expect(pressed).toHaveBeenCalledTimes(1);
    send(key, 'pointerdown', 120, 120); send(key, 'pointerup', 121, 120);
    late();
    vi.advanceTimersByTime(100);
    expect(pressed).toHaveBeenCalledTimes(2);
  });

  test('that late click presses nothing else either, though the key has made room for another', () => {
    const other = document.createElement('button');
    other.addEventListener('click', pressed);
    key.addEventListener('click', () => key.replaceWith(other), { once: true });
    send(key, 'pointerdown', 120, 120); send(key, 'pointerup', 121, 120);
    vi.advanceTimersByTime(60);
    expect(pressed).toHaveBeenCalledTimes(1);
    other.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    expect(pressed).toHaveBeenCalledTimes(1);
    // (a keyboard's press, at no place, is its own)
    other.click();
    expect(pressed).toHaveBeenCalledTimes(2);
  });

  describe('a slide the browser takes for a pan', () => {
    const end = (x: number, y: number, more: { type?: string; left?: number } = {}) => key.dispatchEvent(Object.assign(new Event(more.type ?? 'touchend', { bubbles: true }), { changedTouches: [{ clientX: x, clientY: y }], touches: Array(more.left ?? 0) }));
    const slide = (x: number, y: number) => { send(key, 'pointerdown', 120, 120); send(key, 'pointermove', x, y); send(key, 'pointercancel', 0, 0); };
    const after = () => { vi.advanceTimersByTime(100); return pressed.mock.calls.length; };

    test('sideways, on a page that did not move, is a press all the same, once', () => {
      slide(140, 126); end(141, 126);
      expect(after()).toBe(1);
      end(141, 126);
      expect(after()).toBe(1);
    });

    test('is none when anything scrolled, when it went down more than sideways, went far, or another finger is there', () => {
      slide(140, 126); window.dispatchEvent(new Event('scroll')); end(141, 126);
      slide(140, 126); end(141, 126); document.body.dispatchEvent(new Event('scroll'));
      slide(126, 140); end(126, 141);
      slide(140, 126); end(170, 126);
      slide(140, 126); end(141, 126, { left: 1 });
      slide(140, 126); end(141, 126, { type: 'touchcancel' });
      expect(after()).toBe(0);
      slide(140, 126); vi.advanceTimersByTime(600); end(141, 126);
      expect(after()).toBe(0);
    });

    test('is none in a row that scrolls sideways', () => {
      const row = document.createElement('div');
      row.style.overflowX = 'auto';
      Object.defineProperties(row, { scrollWidth: { value: 900 }, clientWidth: { value: 300 } });
      key.replaceWith(row); row.append(key);
      slide(140, 126); end(141, 126);
      expect(after()).toBe(0);
    });
  });

  test('held long it opens no menu of the browser, and a paragraph or a mouse still does', () => {
    const menu = (el: Element, pointerType: string) => el.dispatchEvent(new PointerEvent('contextmenu', { bubbles: true, cancelable: true, pointerType }));
    expect(menu(key, 'touch')).toBe(false);
    expect(menu(key, 'mouse')).toBe(true);
    expect(menu(document.querySelector('p')!, 'touch')).toBe(true);
  });

  test('one that went far, left the key, or drags it presses nothing; a key that is off shows nothing', () => {
    send(key, 'pointerdown', 120, 120); send(key, 'pointerup', 150, 120);
    send(key, 'pointerdown', 120, 104); send(key, 'pointerup', 120, 84);
    key.style.touchAction = 'none';
    send(key, 'pointerdown', 120, 120); send(key, 'pointerup', 140, 120);
    vi.advanceTimersByTime(100);
    expect(pressed).not.toHaveBeenCalled();
    key.disabled = true;
    send(key, 'pointerdown', 120, 120);
    expect(sign()).toBe(false);
  });
});
