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
    // 46 + 5 of 40 in 182: 64 too many, 13 over each of the five; then 18, 5 over each of the four
    expect(pills.style.getPropertyValue('--lap')).toBe('13px');
    const first = pills.children[0] as HTMLElement;
    first.style.position = 'absolute';
    first.dataset.motionPopId = 'a';
    await vi.waitFor(() => expect(pills.style.getPropertyValue('--lap')).toBe('5px'));
    // the class' own rule: only what has a standing pill before it is pulled over
    const rule = /\[&(>:not[^\]]*\][^\]]*)\]:\[margin-left/.exec(pills.className)?.[1];
    expect([...pills.querySelectorAll(`:scope${rule}`)]).toEqual([...pills.children].slice(2));
  });
});
