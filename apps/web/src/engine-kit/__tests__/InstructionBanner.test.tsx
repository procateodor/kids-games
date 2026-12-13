import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Stage } from '../stage/Stage';
import { InstructionBanner } from '../hud/InstructionBanner';
import { renderWithI18n } from '@/test/i18n';

/** jsdom does no layout: a line „overflows” when its text is longer than 20 characters. */
const proto = HTMLElement.prototype;
const saved = { sw: Object.getOwnPropertyDescriptor(proto, 'scrollWidth'), cw: Object.getOwnPropertyDescriptor(proto, 'clientWidth') };

describe('InstructionBanner fit', () => {
  beforeEach(() => {
    Object.defineProperty(proto, 'scrollWidth', { configurable: true, get() { return (this as HTMLElement).textContent!.length * 10; } });
    Object.defineProperty(proto, 'clientWidth', { configurable: true, get() { return 200; } });
  });
  afterEach(() => {
    if (saved.sw) Object.defineProperty(proto, 'scrollWidth', saved.sw);
    if (saved.cw) Object.defineProperty(proto, 'clientWidth', saved.cw);
  });

  const banner = (text: string) => (
    <Stage label="test"><InstructionBanner mode="instruction" text={text} speaking={false} voiceOn onReplay={() => {}} fontPx={50} /></Stage>
  );
  const size = () => screen.getByTestId('instruction-banner').querySelector('[data-truncate]')!.getAttribute('style');

  it('shrinks every overflowing line, also two in a row, and restores a short one', async () => {
    const { rerender } = await renderWithI18n(banner('A very long first instruction line'));
    expect(size()).toContain('font-size: 41px');
    rerender(banner('Another very long instruction line'));
    expect(size()).toContain('font-size: 41px');
    rerender(banner('Short line'));
    expect(size()).toContain('font-size: 50px');
  });
});
