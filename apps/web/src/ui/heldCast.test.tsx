import { act, render } from '@testing-library/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Character, holdCast, Rigged } from '@poiana/ui';
import { specOf } from '@/avatar/spec';
import { fitLook } from '@/avatar/dress';
import { WARDROBE } from '@/avatar/catalog';

interface Loop { at: Element; endless: boolean; playState: string }
const SPEC = specOf(fitLook(null, WARDROBE));
const loops: Loop[] = [];
const states = (where: string) => loops.filter((l) => l.endless && l.playState !== 'idle' && l.at.closest(where)).map((l) => l.playState);

function Panel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => holdCast(ref.current!.closest('main')!, ref.current!), []);
  return <div ref={ref} id="panel">{children}</div>;
}
const Scene = ({ panel, pose = 'idle' }: { panel: boolean; pose?: 'idle' | 'wave' }) => (
  <>
    <main>
      <div id="board"><Character who="tup" pose={pose} /></div>
      {panel && <Panel><Character who="ilinca" pose="wave" /></Panel>}
    </main>
    <div id="away"><Character who="mimi" /></div>
  </>
);

// jsdom has no Web Animations and nothing is ever in view: both are played here as a browser would
describe('friends behind a panel are held (D-225)', () => {
  const real = window.IntersectionObserver;
  beforeEach(() => {
    loops.length = 0;
    window.IntersectionObserver = class {
      constructor(private readonly cb: IntersectionObserverCallback) {}
      observe(target: Element) { this.cb([{ target, isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver); }
      unobserve() {} disconnect() {} takeRecords() { return []; }
    } as unknown as typeof IntersectionObserver;
    Object.assign(Element.prototype, {
      animate(this: Element, _: unknown, o: { iterations?: number }) {
        const l = { at: this, endless: o.iterations === Infinity, playState: 'running', pause() { l.playState = 'paused'; }, play() { l.playState = 'running'; }, cancel() { l.playState = 'idle'; } };
        loops.push(l);
        return l;
      },
    });
  });
  afterEach(() => { window.IntersectionObserver = real; Reflect.deleteProperty(Element.prototype, 'animate'); });
  const all = (list: string[], state: string) => { expect(list.length).toBeGreaterThan(0); expect(new Set(list)).toEqual(new Set([state])); };

  it('stops them where they are, not those on the panel or elsewhere, and lets them go on', () => {
    const { rerender } = render(<Scene panel={false} />);
    all(states('#board'), 'running');
    act(() => { rerender(<Scene panel />); });
    all(states('#board'), 'paused');
    all(states('#panel'), 'running');
    all(states('#away'), 'running');
    // a pose taken behind the panel waits too
    act(() => { rerender(<Scene panel pose="wave" />); });
    all(states('#board'), 'paused');
    const begun = loops.length;
    act(() => { rerender(<Scene panel={false} pose="wave" />); });
    all(states('#board'), 'running');
    expect(loops).toHaveLength(begun);
  });

  it('holds the parts of a drawing of its own too (a propeller, wings), and they go on, not anew', () => {
    const own = { ...SPEC, accessory: (live: boolean) => <Rigged at={[60, 20]} p={{ loop: { scaleX: [1, -1, 1] } }} animated={live}><i /></Rigged> };
    const scene = (panel: boolean) => <main><div id="board"><Character spec={own} /></div>{panel && <Panel>{null}</Panel>}</main>;
    const { rerender } = render(scene(false));
    const parts = () => loops.filter((l) => l.at.querySelector(':scope > i'));
    expect(parts().map((l) => l.playState)).toEqual(['running']);
    act(() => { rerender(scene(true)); });
    expect(parts().map((l) => l.playState)).toEqual(['paused']);
    act(() => { rerender(scene(false)); });
    expect(parts().map((l) => l.playState)).toEqual(['running']);
  });
});
