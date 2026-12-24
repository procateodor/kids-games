import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IntroHeader } from './Overlays';

describe('the start panel’s name', () => {
  it('does not say „Fără sfârșit” twice over, and is whole when read out', () => {
    render(<IntroHeader id="n" eyebrow="Fără sfârșit" title="Fără sfârșit · Clasic" />);
    const name = screen.getByRole('heading', { name: 'Fără sfârșit · Clasic' });
    expect([...name.childNodes].filter((n) => !(n instanceof HTMLElement && n.classList.contains('sr-only'))).map((n) => n.textContent).join('').trim()).toBe('Clasic');
  });

  it('is a level’s own name as it stands', () => {
    render(<IntroHeader id="n" eyebrow={<>Unitatea 1 · Nivelul 1</>} title="Pornim!" />);
    expect(screen.getByRole('heading', { name: 'Pornim!' }).textContent).toBe('Pornim!');
  });
});
