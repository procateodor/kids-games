import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ComboChip, Hud, HudRewards } from './Hud';
import { SpareChip } from './BoostShop';
import { SHELL_STRINGS } from './strings';

/** The band on a phone on its side: 182 px for the pills, which measure what they do in the browser. */
const BAND = 182;
const widthOf = (el: HTMLElement): number => {
  const band = el.closest('[data-band]');
  if (el.hasAttribute('data-combo')) return band?.hasAttribute('data-short') ? 46 : 109;
  if (el.closest('[data-pills]')) return band?.hasAttribute('data-signs') ? 40 : 130;
  return el.hasAttribute('data-prize') ? 80 : 0;
};

/** A callout beside the pills: what holds them has so much of the band, and the band is as wide as ever. */
const boxed = (band: Element, width: () => number) =>
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (this: Element) { return this === band ? BAND : width(); });

const noop = () => {};
const bar = (earned: number) => (
  <HudRewards.Provider value={<span>{Array.from({ length: earned }, (_, i) => <b key={i} data-prize="">+30 XP</b>)}</span>}>
    <Hud t={SHELL_STRINGS.ro} title="Prima gustare" progress={null} chips={[]} muted still canPause onPause={noop} onExit={noop} onToggleSound={noop}
      extras={<><ComboChip combo={5} label="Combo x5" still /><SpareChip name="Încă o șansă" still /></>} />
  </HudRewards.Provider>
);

describe("the band's pills beside what the run earned", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return widthOf(this); });
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(BAND);
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('grow shorter for it, as for a pill of their own, and have their words back once it has gone', async () => {
    const { container, rerender } = render(bar(0));
    const band = container.querySelector('[data-band]')!;
    expect(band.hasAttribute('data-signs')).toBe(true);
    expect(band.hasAttribute('data-short')).toBe(false);
    rerender(bar(1));
    // 46 + 40 and 80 more
    await vi.waitFor(() => expect(band.hasAttribute('data-short')).toBe(true));
    expect(band.hasAttribute('data-over')).toBe(false);
    rerender(bar(0));
    await vi.waitFor(() => expect(band.hasAttribute('data-short')).toBe(false));
  });

  it('go straight to their places as the words come or go: a pill that glided there lay under the one before it, already long', async () => {
    const { container, rerender } = render(bar(1));
    const band = container.querySelector('[data-band]')!;
    const straight = () => [...container.querySelector('[data-pills]')!.children].map((e) => e.hasAttribute('data-straight'));
    await vi.waitFor(() => expect(band.hasAttribute('data-short')).toBe(true));
    await vi.waitFor(() => expect(straight()).toEqual([false, false]));
    rerender(bar(0));
    await vi.waitFor(() => expect(band.hasAttribute('data-short')).toBe(false));
    expect(straight()).toEqual([true, true]);
    // (then they glide again, as when one of them leaves)
    await vi.waitFor(() => expect(straight()).toEqual([false, false]));
  });

  it('leave the line to it where both have no room, and it gives up its own words where it is too long alone', async () => {
    const { container, rerender } = render(bar(2));
    const band = container.querySelector('[data-band]')!;
    await vi.waitFor(() => expect(band.hasAttribute('data-over')).toBe(true));
    expect(band.hasAttribute('data-earned')).toBe(false);
    rerender(bar(3));
    await vi.waitFor(() => expect(band.hasAttribute('data-earned')).toBe(true));
    rerender(bar(0));
    await vi.waitFor(() => expect(band.hasAttribute('data-over')).toBe(false));
  });

  it('lie over one another only as they stand: one that starts to leave gives its room back at once, and none lies over it', async () => {
    const { container } = render(
      <Hud t={SHELL_STRINGS.ro} title="Prima gustare" progress={null} chips={[]} muted still canPause onPause={noop} onExit={noop} onToggleSound={noop}
        extras={<><ComboChip combo={5} label="Combo x5" still />{[1, 2, 3, 4, 5].map((i) => <b key={i}>+</b>)}</>} />,
    );
    const pills = container.querySelector<HTMLElement>('[data-pills]')!;
    // 46 + 5 of 40 in 182: 64 too many, 16 over each of the four that have a power before them (the combo's number stands
    // at its end, and stays clear); then 18, 5 over each of the four
    expect(pills.style.getPropertyValue('--lap')).toBe('16px');
    const first = pills.children[0] as HTMLElement;
    first.style.position = 'absolute';
    first.dataset.motionPopId = 'a';
    await vi.waitFor(() => expect(pills.style.getPropertyValue('--lap')).toBe('5px'));
    // the class' own rule: only what has a standing pill before it is pulled over
    const rule = /\[&(>:not\(.*\)~\*)\]:\[margin-left/.exec(pills.className)?.[1];
    expect([...pills.querySelectorAll(`:scope${rule}`)]).toEqual([...pills.children].slice(2));
  });

  it('never lie over a number: not the combo’s, nor the chances’ that stand before it', async () => {
    const { container } = render(
      <Hud t={SHELL_STRINGS.ro} title="Poteca" progress={null} chips={[]} muted still canPause onPause={noop} onExit={noop} onToggleSound={noop}
        extras={<><b data-chances="2">2</b><ComboChip combo={5} label="Combo x5" still />{[1, 2, 3, 4].map((i) => <b key={i}>+</b>)}</>} />,
    );
    const pills = container.querySelector<HTMLElement>('[data-pills]')!;
    // 40 + 46 + 4 of 40 in 182: 64 too many, over the three that have a power before them
    expect(pills.style.getPropertyValue('--lap')).toBe('22px');
    const rule = /\[&(>:not\(.*\)~\*)\]:\[margin-left/.exec(pills.className)?.[1];
    expect([...pills.querySelectorAll(`:scope${rule}`)]).toEqual([...pills.children].slice(3));
  });

  it('keep the room they take from the callout, which is cut short instead', async () => {
    const { container } = render(bar(0));
    const band = container.querySelector('[data-band]')!;
    const box = container.querySelector<HTMLElement>('[data-pills]')!.parentElement!;
    expect(box.style.minWidth).toBe('');
    // (the callout leaves the box room for the combo's number and half a sign, and the band has its 182)
    boxed(band, () => 66);
    const pills = container.querySelector('[data-pills]')!;
    pills.append(document.createElement('i'));
    await vi.waitFor(() => expect(band.hasAttribute('data-stack')).toBe(true));
    // 46 + 2 of 40
    expect(box.style.minWidth).toBe('126px');
  });

  it('take the whole band and no more: what is still too much they lie over one another, not over the keys beside it', async () => {
    const { container } = render(bar(0));
    const band = container.querySelector('[data-band]')!;
    const pills = container.querySelector<HTMLElement>('[data-pills]')!;
    const box = pills.parentElement!;
    boxed(band, () => Math.max(66, parseInt(box.style.minWidth) || 0));
    for (let i = 0; i < 4; i++) pills.append(document.createElement('i'));
    // 46 + 5 of 40 in 182: 64 too many, 16 over each of the four that have a power before them
    await vi.waitFor(() => expect(pills.style.getPropertyValue('--lap')).toBe('16px'));
    expect(box.style.minWidth).toBe(`${BAND}px`);
  });

  it('go as they stood: one that leaves while the band is short does not have its words back as it fades', async () => {
    const { container, rerender } = render(bar(1));
    const band = container.querySelector('[data-band]')!;
    await vi.waitFor(() => expect(band.hasAttribute('data-short')).toBe(true));
    const combo = container.querySelector<HTMLElement>('[data-combo]')!;
    combo.dataset.motionPopId = 'a';
    rerender(bar(0));
    await vi.waitFor(() => expect(band.hasAttribute('data-short')).toBe(false));
    expect(combo.hasAttribute('data-short')).toBe(true);
    expect(combo.className).toContain('group/band');
  });
});
