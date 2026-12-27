import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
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

  test('two fingers on two keys, one lifting just after the other: each key is pressed once, whoever sends the click', () => {
    const other = document.createElement('button');
    const second = vi.fn();
    other.addEventListener('click', second);
    other.getBoundingClientRect = () => new DOMRect(300, 100, 80, 60);
    document.body.append(other);
    const click = (el: Element) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    const two = { pointerId: 2, isPrimary: false };
    send(key, 'pointerdown', 120, 120); send(other, 'pointerdown', 320, 120, two);
    send(key, 'pointerup', 120, 120); click(key);
    vi.advanceTimersByTime(10);
    send(other, 'pointerup', 320, 120, two);
    vi.advanceTimersByTime(100);
    expect(pressed).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    // the second key's click comes from elsewhere (games/kit/guards.ts), after the one sent for the first
    send(key, 'pointerdown', 120, 120); send(other, 'pointerdown', 320, 120, two);
    send(key, 'pointerup', 120, 120); vi.advanceTimersByTime(15);
    send(other, 'pointerup', 320, 120, two); vi.advanceTimersByTime(30);
    click(other); vi.advanceTimersByTime(100);
    expect(pressed).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(2);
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

    test('the key is measured as the finger lands, once: a half that is told of as if it stood upright (screens/Duo/both/turned.ts) turns it afterwards', () => {
      send(key, 'pointerdown', 120, 120);
      key.getBoundingClientRect = () => new DOMRect(600, 500, 80, 60);
      send(key, 'pointermove', 140, 126); send(key, 'pointercancel', 0, 0); end(141, 126);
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

describe('every press answers a finger as it answers a mouse (D-276)', () => {
  // `active:` knows both (design/ui.css); a rule written out by hand, `has-[button:active]`, knew only the mouse, and the
  // hub's cards stood dead under a finger
  it('no class asks for `:active` alone', () => {
    const files = { ...import.meta.glob<string>('../**/*.tsx', { query: '?raw', import: 'default', eager: true }), ...import.meta.glob<string>('../../../../packages/ui/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) };
    expect(Object.keys(files).length).toBeGreaterThan(200);
    const alone = Object.entries(files).filter(([name]) => !name.includes('.test.')).flatMap(([name, text]) => [...text.matchAll(/(?:has-)?\[[^\s\]]*:active(?!,\[data-pressed)[^\s]*/g)].map((m) => `${name}: ${m[0]}`));
    expect(alone).toEqual([]);
  });

  // the foot of a key is a shadow (`pressable`, `slab-key`): one made of border is laid out anew at each press, and moved
  // what stands below
  it('no key takes its foot out of its border as it goes down', () => {
    const files = { ...import.meta.glob<string>('../{app,album,avatar,games,medals,screens,ui}/**/*.tsx', { query: '?raw', import: 'default', eager: true }), ...import.meta.glob<string>('../../../../packages/ui/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) };
    expect(Object.keys(files).length).toBeGreaterThan(100);
    expect(Object.entries(files).filter(([, text]) => /active:(?:border-b-|mb-|h-|p[btxy]?-)/.test(text)).map(([name]) => name)).toEqual([]);
  });

  // two names a letter apart: `--border-strong` is the old styles' line, a dark violet; the keys' rim is `--line-strong`.
  // Every white key turned violet when the new foot took the wrong one
  it('the shared styles draw no line in the old styles’ colour', () => {
    // (from the disk: vitest hands over a stylesheet as an empty text)
    const dir = join(import.meta.dirname, '../../../../packages/ui/src/styles');
    const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n');
    expect(css).toContain('@utility slab-key');
    expect(css).not.toMatch(/var\(--border-strong/);
  });
});
