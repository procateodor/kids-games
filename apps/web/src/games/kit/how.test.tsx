import { render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Then, drawThen } from './how';

afterEach(() => { vi.unstubAllGlobals(); });

it('the arrow between two pictures is one drawing, painted in a picture or standing between two, in the ink of the page’s words', () => {
  let painted = '';
  vi.stubGlobal('Path2D', class { constructor(d: string) { painted = d; } });
  const root = document.documentElement.style;
  root.setProperty('--foreground', '#123456');
  const g = { strokeStyle: '', lineWidth: 0, save: vi.fn(), restore: vi.fn(), translate: vi.fn(), stroke: vi.fn() };
  drawThen(g as unknown as CanvasRenderingContext2D, 40, 20);
  expect(g.translate).toHaveBeenCalledWith(40, 20);
  expect(g.strokeStyle).toBe('#123456');
  const { container } = render(<Then />);
  expect(container.querySelector('path')).toHaveAttribute('d', painted);
  expect(container.querySelector('svg')).toHaveAttribute('stroke-width', String(g.lineWidth));
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden');
  root.removeProperty('--foreground');
});
