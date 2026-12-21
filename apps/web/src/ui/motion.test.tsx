import { act, render, screen } from '@testing-library/react';
import { MotionConfig } from 'motion/react';
import { GoalBar, PathNode, flyTo } from '@poiana/ui';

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
    counts.forEach((el) => expect(el.textContent).toMatch(/^\d+ \/ 20$/));
    rerender(<GoalBar value={20} max={20} label="Ținta zilei" />);
    expect(fill.style.translate).toMatch(/^0%( 0(px)?)?$/);
    expect(bar).toHaveAttribute('aria-valuenow', '20');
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

describe('flyTo', () => {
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
});
