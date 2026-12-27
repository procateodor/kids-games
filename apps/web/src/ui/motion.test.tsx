import { act, fireEvent, render, screen } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import type { ReactElement } from 'react';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, Checkbox, DailyQuestCard, Dialog, DialogContent, DialogTitle, GoalBar, LearningPath, PathNode, RadioGroup, RadioGroupItem, SegmentedControl, SegmentedControlItem, Sheet, SheetContent, SheetTitle, flyTo } from '@poiana/ui';

/*
 * The app's micro motion (D-180) in the library: what it must keep whatever the motion does. The bar's fill glides by
 * transform (its width is never animated) and its count stays one line; the current level's key stands still; a
 * reward's flight does nothing when motion is off.
 */
describe('GoalBar', () => {
  it('slides its fill by transform and keeps the count in one box', () => {
    const { container, rerender } = render(<GoalBar value={3} max={20} label="Ținta zilei" />);
    const bar = screen.getByRole('progressbar', { name: 'Ținta zilei' });
    expect(bar).toHaveAttribute('aria-valuetext', '3 / 20');
    const fill = bar.querySelector<HTMLElement>(':scope > div')!;
    expect(fill.style.translate).toMatch(/^-85%( 0(px)?)?$/);
    expect(fill.style.width).toBe('');
    // the count over the track and the one on the fill are each a single box reading the whole count
    const counts = [...container.querySelectorAll('[aria-hidden] > span')].filter((el) => el.textContent?.includes('/'));
    expect(counts.length).toBeGreaterThan(0);
    counts.forEach((el) => expect(el.textContent).toMatch(/^\d+\/20$/));
    rerender(<GoalBar value={20} max={20} label="Ținta zilei" />);
    expect(fill.style.translate).toMatch(/^0%( 0(px)?)?$/);
    expect(bar).toHaveAttribute('aria-valuenow', '20');
  });

  it('writes both of its numbers with their thousands apart (D-268)', () => {
    render(<GoalBar value={7161} max={20000} label="Gustări" />);
    const bar = screen.getByRole('progressbar', { name: 'Gustări' });
    expect(bar).toHaveAttribute('aria-valuetext', '7.161 / 20.000');
    expect(bar).toHaveTextContent('7.161/20.000');
  });

  it('crosses a filled bar with light once, only when motion is on', () => {
    const { container, rerender } = render(<GoalBar value={19} max={20} label="Misiune" />);
    expect(container.querySelector('.animate-sweep')).toBeNull();
    rerender(<GoalBar value={20} max={20} label="Misiune" />);
    expect(container.querySelector('.animate-sweep')).not.toBeNull();
    const still = render(<MotionConfig reducedMotion="always"><GoalBar value={19} max={20} label="Încet" /></MotionConfig>);
    still.rerender(<MotionConfig reducedMotion="always"><GoalBar value={20} max={20} label="Încet" /></MotionConfig>);
    expect(still.container.querySelector('.animate-sweep')).toBeNull();
  });
});

describe('PathNode', () => {
  it('keeps the current level still: only its ring and its bubble move, and neither with motion off', () => {
    const { container } = render(<PathNode state="current" label="Culori" progress={0.4} />);
    const key = screen.getByRole('button', { name: /Culori/ });
    // nothing that moves wraps the key itself
    expect(key.closest('.animate-breathe, .animate-nod, [style*="transform"]')).toBeNull();
    expect(container.querySelector('.animate-breathe > svg')).not.toBeNull();
    const still = render(<MotionConfig reducedMotion="always"><PathNode state="current" label="Încet" /></MotionConfig>);
    expect(still.container.querySelector('.animate-breathe, .animate-nod')).toBeNull();
  });
});

describe('LearningPath', () => {
  const items = [{ id: 'a', state: 'completed', title: 'Gardul', stars: 2 }, { id: 'b', state: 'current', title: 'Camerele' }] as const;

  it('a finished level\'s card shows the stars won on it; the next one\'s has none to show', () => {
    render(<LearningPath unit={{ eyebrow: 'Unitatea 1', title: 'Primii pași' }} items={[...items]} />);
    fireEvent.click(screen.getByRole('button', { name: /Gardul/ }));
    expect(screen.getByRole('dialog', { name: 'Gardul' })).toHaveTextContent('2 din 3 stele');
    fireEvent.click(screen.getByRole('button', { name: /Camerele/, hidden: true }));
    expect(screen.queryByText(/din 3 stele/)).toBeNull();
  });

  it('glides the page so a card that opens under the tab bar is seen whole, at once with motion off', async () => {
    const scrollBy = vi.spyOn(window, 'scrollBy').mockImplementation(() => undefined);
    // the card's foot 100 px into the last 80 px of the screen, its head well under the header
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.dataset.slot === 'level-card' ? new DOMRect(10, 500, 300, window.innerHeight + 20 - 500) : new DOMRect();
    });
    const path = <LearningPath unit={{ eyebrow: 'Unitatea 1', title: 'Primii pași' }} items={[...items]} pinnedTop={90} pinnedBottom={80} />;
    const first = render(path);
    fireEvent.click(screen.getByRole('button', { name: /Camerele/ }));
    await vi.waitFor(() => expect(scrollBy).toHaveBeenCalledWith({ top: 112, behavior: 'smooth' }));
    first.unmount();
    scrollBy.mockClear();
    render(<MotionConfig reducedMotion="always">{path}</MotionConfig>);
    fireEvent.click(screen.getByRole('button', { name: /Camerele/ }));
    await vi.waitFor(() => expect(scrollBy).toHaveBeenCalledWith({ top: 112, behavior: 'auto' }));
    vi.restoreAllMocks();
  });
});

describe('flyTo', () => {
  it('tells once that it has landed, at once where nothing flies: a counter that waits for it always gets its number', () => {
    const from = document.body.appendChild(document.createElement('div'));
    const to = document.body.appendChild(document.createElement('div'));
    const landed = vi.fn();
    flyTo(from, to, { reduce: true, onLand: landed })();
    expect(landed).toHaveBeenCalledTimes(1);
    from.remove();
    to.remove();
  });

  it('flies nothing when motion is off, or when the counter is off the screen', () => {
    const from = document.createElement('span');
    const to = document.createElement('span');
    to.innerHTML = '<svg></svg>';
    document.body.append(from, to);
    const before = document.body.childElementCount;
    act(() => { flyTo(from, to, { reduce: true })(); });
    // (jsdom lays nothing out: every box is empty, so it is off the screen too)
    act(() => { flyTo(from, to)(); });
    expect(document.body.childElementCount).toBe(before);
    from.remove();
    to.remove();
  });

  it('goes straight to the sign: every step is nearer, and none is over the counter at the top of the page', () => {
    const from = document.createElement('span');
    const to = document.createElement('span');
    to.innerHTML = '<svg></svg>';
    document.body.append(from, to);
    from.getBoundingClientRect = () => new DOMRect(300, 600, 40, 40);
    to.getBoundingClientRect = () => new DOMRect(180, 8, 90, 40);
    to.querySelector('svg')!.getBoundingClientRect = () => new DOMRect(188, 14, 28, 28);
    const ways: Array<Array<{ x: number; y: number }>> = [];
    const was = Element.prototype.animate;
    Element.prototype.animate = function (frames) {
      ways.push((frames as Keyframe[]).map((f) => { const [, x, y] = /translate\(([-\d.e]+)px, ([-\d.e]+)px\)/.exec(String(f.transform))!; return { x: Number(x), y: Number(y) }; }));
      return { cancel() {} } as Animation;
    };
    const stop = flyTo(from, to);
    stop();
    Element.prototype.animate = was;
    expect(ways).toHaveLength(5);
    for (const way of ways) {
      const far = way.map((p) => Math.hypot(p.x - 202, p.y - 28));
      for (let i = 1; i < far.length; i++) expect(far[i]!).toBeLessThan(far[i - 1]!);
      expect(far.at(-1)).toBeCloseTo(0);
      expect(Math.min(...way.map((p) => p.y))).toBeGreaterThanOrEqual(28 - 0.01);
    }
    from.remove();
    to.remove();
  });
});

describe('a sheet or a dialog over the page', () => {
  // `body:has(> [data-slot$='-overlay'])` (poiana.css) spares the whole page a new reckoning of its styles as one opens: it holds
  // only while the veil lies straight in the body, and what hides the page from a screen reader stays
  it('lays its veil straight in the body, and hides the page from a screen reader (D-276)', () => {
    const veiled = () => document.querySelectorAll("body > [data-slot$='-overlay']").length;
    const page = (open: ReactElement) => render(<><main>the page</main>{open}</>);
    for (const open of [
      <Sheet key="s" open><SheetContent aria-describedby={undefined}><SheetTitle>a</SheetTitle></SheetContent></Sheet>,
      <Dialog key="d" open><DialogContent aria-describedby={undefined}><DialogTitle>a</DialogTitle></DialogContent></Dialog>,
      <AlertDialog key="a" open><AlertDialogContent><AlertDialogTitle>a</AlertDialogTitle><AlertDialogDescription>b</AlertDialogDescription></AlertDialogContent></AlertDialog>,
    ]) {
      const { unmount } = page(open);
      expect(veiled()).toBe(1);
      expect(screen.queryByRole('main')).toBeNull();
      unmount();
    }
  });
});

describe('a quest claimed', () => {
  it('keeps the height of its key where it was claimed, and is as low as its words where it was already (D-276)', () => {
    const row = (status: 'ready' | 'claimed') => <DailyQuestCard icon={null} title="Adună 3 stele" value={3} max={3} status={status} onClaim={() => {}} claimedLabel="Primit" />;
    const here = render(row('ready'));
    here.rerender(row('claimed'));
    expect(screen.getByText('Primit')).toHaveClass('min-h-(--control-md)');
    here.unmount();
    render(row('claimed'));
    expect(screen.getByText('Primit')).not.toHaveClass('min-h-(--control-md)');
  });
});

describe('a mark that was there already', () => {
  const tick = () => document.querySelector<HTMLElement>('[data-slot=checkbox] > span')!;
  const dot = (id: string) => document.querySelector<HTMLElement>(`[role=radio][value=${id}] > span`)!;

  it('stands as the page opens, and pops only when it is chosen there (D-276)', () => {
    render(<><Checkbox defaultChecked aria-label="Muzică" /><RadioGroup defaultValue="a" aria-label="Tema"><RadioGroupItem value="a" aria-label="Poiana" /><RadioGroupItem value="b" aria-label="Marea" /></RadioGroup></>);
    expect(tick().style.transform).toBe('none');
    expect(dot('a').style.transform).toBe('none');
    fireEvent.click(screen.getByRole('radio', { name: 'Marea' }));
    expect(dot('b').style.transform).toBe('scale(0)');
    const box = screen.getByRole('checkbox', { name: 'Muzică' });
    fireEvent.click(box);
    fireEvent.click(box);
    expect(tick().style.transform).toMatch(/scale\(0\.4\)/);
  });

  it('with motion off it is simply there, chosen or not before', () => {
    render(<MotionConfig reducedMotion="always"><Checkbox aria-label="Muzică" /></MotionConfig>);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Muzică' }));
    expect(tick().style.transform).toBe('none');
  });
});

describe('a segmented control', () => {
  it('keeps the names over the slab that slides from one to the other (D-276)', () => {
    render(<SegmentedControl defaultValue="ro" aria-label="Limba"><SegmentedControlItem value="ro">RO</SegmentedControlItem><SegmentedControlItem value="en">EN</SegmentedControlItem></SegmentedControl>);
    const [ro, en] = screen.getAllByRole('radio');
    fireEvent.click(en!);
    // the slab is drawn inside the chosen one; the one it left stands over it
    expect(en!.querySelector('[aria-hidden]')).not.toBeNull();
    expect(ro).toHaveAttribute('data-state', 'off');
    expect(ro).toHaveClass('data-[state=off]:z-1');
  });
});
