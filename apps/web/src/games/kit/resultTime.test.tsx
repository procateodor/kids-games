import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Won } from './Results';
import { SHELL_STRINGS } from './strings';

/* A star of time missed: the card says what it asks, and beside it how long the child took. */
describe('the card of a level won, where the star missed was a time', () => {
  const t = SHELL_STRINGS.ro;
  const card = (kept: [boolean, boolean], over: object = {}) => {
    const view = render(<Won t={t} title="Trambulina" stars={2} rules={[t.starTime(99), t.starTime(20), 'Fă 300 de puncte']} kept={kept} score={120} xp={25} ms={20_300} still hasNext
      extra={{ label: 'Lungime', value: 9, tone: 'green' }} onNext={() => {}} onRetry={() => {}} {...over} />);
    return within(view.container.ownerDocument.body);
  };
  it('shows the child’s own time, never as if it had been enough', () => {
    const c = card([false, true]);
    expect(c.getAllByText(/Termină în cel mult 20 de secunde/).length).toBeGreaterThan(0);
    expect(c.getByText(t.stats.time)).toBeInTheDocument();
    expect(c.getByText('21 s')).toBeInTheDocument();
    expect(c.queryByText('Lungime')).toBeNull();
  });
  it('keeps the game’s own number where another star was missed, none was, or there is news', () => {
    for (const [kept, over] of [[[true, false], {}], [[true, true], {}], [[false, true], { news: 'Un aspect nou!' }]] as const) {
      const c = card([...kept], over);
      expect(c.getByText('Lungime')).toBeInTheDocument();
      expect(c.queryByText(t.stats.time)).toBeNull();
      document.body.innerHTML = '';
    }
    expect(screen.queryByText('21 s')).toBeNull();
  });
});
