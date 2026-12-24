import { firstKey, mainKey, nearest, steer } from './steer';

/** Keys laid out by hand, as jsdom lays nothing out: name -> [left, top, width, height]. */
function lay(boxes: Record<string, [number, number, number, number]>, html = ''): HTMLElement {
  document.body.innerHTML = `<div id="scope">${html || Object.keys(boxes).map((id) => `<button id="${id}">${id}</button>`).join('')}</div>`;
  for (const [id, [x, y, w, h]] of Object.entries(boxes)) document.getElementById(id)!.getBoundingClientRect = () => new DOMRect(x, y, w, h);
  return document.getElementById('scope')!;
}
const from = (id: string, scope: HTMLElement, dx: number, dy: number): string => {
  document.getElementById(id)!.focus();
  steer(scope, dx, dy);
  return document.activeElement!.id;
};
const GRID: Record<string, [number, number, number, number]> = {
  a: [0, 0, 100, 50], b: [110, 0, 100, 50], c: [220, 0, 100, 50],
  d: [0, 60, 100, 50], e: [110, 60, 100, 50], f: [220, 60, 100, 50],
  done: [0, 130, 320, 50],
};

afterEach(() => { document.body.innerHTML = ''; });

describe('a push goes to the nearest key that way', () => {
  test('by rows and columns, whatever the order in the page', () => {
    const scope = lay(GRID);
    expect(from('a', scope, 1, 0)).toBe('b');
    expect(from('b', scope, 0, 1)).toBe('e');
    expect(from('f', scope, 0, 1)).toBe('done');
    expect(from('e', scope, -1, 0)).toBe('d');
    expect(from('e', scope, 0, -1)).toBe('b');
  });

  test('to the side means to the side: at the end of a row the focus stays', () => {
    const scope = lay(GRID);
    expect(from('c', scope, 1, 0)).toBe('c');
    expect(from('done', scope, 1, 0)).toBe('done');
  });

  test('a small key on a card corner is passed going down and reached from the side', () => {
    const scope = lay({ one: [0, 100, 300, 50], mark: [250, 200, 50, 50], two: [0, 260, 300, 50] },
      '<button id="one"></button><button id="mark" data-pad-side=""></button><button id="two"></button>');
    expect(from('one', scope, 0, 1)).toBe('two');
    expect(from('two', scope, 0, -1)).toBe('mark');
  });

  test('what floats over the page comes after what is in it', () => {
    const scope = lay({ one: [0, 100, 300, 50], tab: [0, 200, 100, 50], two: [0, 400, 300, 50] },
      '<button id="one"></button><nav style="position:fixed"><button id="tab"></button></nav><button id="two"></button>');
    const keys = [...scope.querySelectorAll('button')];
    expect(nearest(keys, keys[0]!, keys[0]!.getBoundingClientRect(), 0, 1, scope)?.id).toBe('two');
    expect(nearest(keys.slice(0, 2), keys[0]!, keys[0]!.getBoundingClientRect(), 0, 1, scope)?.id).toBe('tab');
  });

  test('a game\'s own panel goes round from its last key to its first', () => {
    const scope = lay({ start: [0, 0, 200, 50], leave: [210, 0, 90, 50] });
    document.getElementById('leave')!.focus();
    steer(scope, 1, 0, { round: true });
    expect(document.activeElement!.id).toBe('start');
  });
});

describe('where a window starts, and its main key', () => {
  test('a question that deletes starts on its way out; a list of choices on the one that is on', () => {
    document.body.innerHTML = '<div role="alertdialog"><button id="del"></button><button id="no"></button></div><div role="dialog"><button role="radio" aria-checked="false"></button><button id="on" role="radio" aria-checked="true"></button></div>';
    expect(firstKey(document.querySelector('[role=alertdialog]')!)?.id).toBe('no');
    expect(firstKey(document.querySelector('[role=dialog]')!)?.id).toBe('on');
  });

  test('Start never buys: in a window only the key at its foot is its main one', () => {
    document.body.innerHTML = '<div role="dialog"><button class="face-primary">Buy</button></div>';
    expect(mainKey(document.querySelector('[role=dialog]')!)).toBeNull();
  });
});
