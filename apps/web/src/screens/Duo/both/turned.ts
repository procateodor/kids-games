/*
 * The far half of a screen that lies between two children is turned round (`rotate: 180deg`), and nothing in a game
 * knows of it: its fingers, its measures, its panels are those of a half that stands upright. So what the browser tells
 * of that half is turned back before a game hears it: where a finger or the mouse is, for whatever began there, and
 * where a thing in it stands (`getBoundingClientRect`). Two frames would not have spared this one either: the page
 * itself cannot turn a finger round for them.
 */

const EVENTS = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerover', 'pointerout', 'pointerenter', 'pointerleave', 'gotpointercapture', 'lostpointercapture',
  'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'contextmenu', 'wheel'] as const;

const round = (v: number) => ({ configurable: true, value: v });

/** A place about the middle of `box`, as whoever sits across sees it. */
export const across = (box: { left: number; top: number; width: number; height: number }, x: number, y: number): readonly [number, number] => [2 * box.left + box.width - x, 2 * box.top + box.height - y];

/** From now on `half`, which is drawn turned round, is told of as if it stood upright; returns how to stop. */
export function turnBack(half: HTMLElement): () => void {
  const measure = Element.prototype.getBoundingClientRect;
  // (the half itself is as it was: turned about its own middle it covers the same place)
  const box = () => measure.call(half);
  const mine = (at: EventTarget | null): at is Node => at instanceof Node && half.contains(at);
  const seen = new WeakSet<Event>();
  // (a key's or a controller's click is at no place)
  const turns = (e: Event | undefined): e is MouseEvent => e instanceof MouseEvent && mine(e.target) && (EVENTS as readonly string[]).includes(e.type) && !(e.type === 'click' && !e.detail);
  const turn = (e: Event) => {
    if (!turns(e)) return;
    put(e);
    // the places a finger went through between two frames are events of their own, which nobody is sent
    for (const name of ['getCoalescedEvents', 'getPredictedEvents'] as const) {
      const own = (e as Partial<PointerEvent>)[name];
      if (own) Object.defineProperty(e, name, { configurable: true, value: () => own.call(e as PointerEvent).map(put) });
    }
  };
  /** One event, turned once, whoever asks for it and however often. */
  const put = <E extends MouseEvent>(e: E): E => {
    if (seen.has(e)) return e;
    seen.add(e);
    const { clientX, clientY, pageX, pageY, movementX, movementY } = e;
    const [x, y] = across(box(), clientX, clientY);
    Object.defineProperties(e, {
      clientX: round(x), clientY: round(y), x: round(x), y: round(y), pageX: round(pageX - clientX + x), pageY: round(pageY - clientY + y),
      movementX: round(-movementX), movementY: round(-movementY),
    });
    return e;
  };
  for (const type of EVENTS) window.addEventListener(type, turn, true);
  function turned(this: Element): DOMRect {
    const r = measure.call(this);
    if (this === half || !half.contains(this)) return r;
    // whoever listens to the window since before the half was turned (app/press.ts) hears a finger where it truly is:
    // the key it is on is told of in the same measure, until the event has been turned
    const now = window.event;
    if (turns(now) && !seen.has(now)) return r;
    const [x, y] = across(box(), r.right, r.bottom);
    return new DOMRect(x, y, r.width, r.height);
  }
  Element.prototype.getBoundingClientRect = turned;
  return () => {
    for (const type of EVENTS) window.removeEventListener(type, turn, true);
    if (Element.prototype.getBoundingClientRect === turned) Element.prototype.getBoundingClientRect = measure;
  };
}
