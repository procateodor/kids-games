import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useGamificationStore } from '@/platform/gamification';
import { IntroHeader, StarRows } from './Overlays';

const won = (wins: number) => act(() => useGamificationStore.setState((s) => ({ data: { ...s.data, stats: { ...s.data.stats, wins } } })));
afterEach(() => act(() => useGamificationStore.getState().reset()));

it('the rules of the stars wait for the first win of all: three lines of time and points stood on the first card a child met', () => {
  render(<StarRows title="Stele" lines={['Termină nivelul']} />);
  expect(screen.queryByText('Termină nivelul')).toBeNull();
  won(1);
  render(<StarRows title="Stele" lines={['Termină nivelul']} />);
  expect(screen.getByText('Termină nivelul')).toBeInTheDocument();
});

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
