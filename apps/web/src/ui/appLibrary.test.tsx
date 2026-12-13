import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Switch } from './Switch';
import { Loader } from './Loader';
import { IconTile } from './IconTile';
import { MascotDisc } from './MascotDisc';
import { Callout } from './Callout';

describe('Switch (inline, icon, hidden label)', () => {
  it('keeps the words as its name when they are hidden, and toggles', async () => {
    function C() { const [on, set] = useState(false); return <Switch inline icon="teacher" labelHidden label="Mod clasă" checked={on} onChange={set} />; }
    render(<C />);
    const sw = screen.getByRole('switch', { name: 'Mod clasă' });
    expect(sw.textContent).toBe('');
    await userEvent.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'true');
  });
});

describe('Loader glass', () => {
  it('waits 300 ms, then shows the words in a status, without the dots', () => {
    vi.useFakeTimers();
    try {
      render(<Loader variant="glass" text="Se pregătește nivelul…" art={<span>art</span>} />);
      expect(screen.queryByRole('status')).toBeNull();
      act(() => { vi.advanceTimersByTime(300); });
      expect(screen.getByRole('status').textContent).toContain('Se pregătește nivelul…');
    } finally { vi.useRealTimers(); }
  });
});

describe('IconTile', () => {
  it('alone is a decorative square; with a label and value a stat tile with its test id', () => {
    const { container } = render(<><IconTile icon="lock" size="sm" /><ul><IconTile as="li" icon="levels" tone="info" label="Jocuri" value="2" data-testid="tile" /></ul></>);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    const tile = screen.getByTestId('tile');
    expect(tile.tagName).toBe('LI');
    expect(tile.textContent).toBe('Jocuri2');
  });
});

describe('MascotDisc and Callout', () => {
  it('draws a head glyph or the fallback, hidden from assistive tech', () => {
    const { container } = render(<><MascotDisc who="tup" /><MascotDisc who="someone" fallback={<i data-testid="fb" />} /></>);
    expect(container.querySelectorAll('[aria-hidden="true"] svg').length).toBeGreaterThan(0);
    expect(screen.getByTestId('fb')).toBeTruthy();
  });
  it('a callout is a status unless it sits in a live region already', () => {
    render(<><Callout data-testid="a">Unu</Callout><Callout live={false} data-testid="b">Doi</Callout></>);
    expect(screen.getByTestId('a')).toHaveAttribute('role', 'status');
    expect(screen.getByTestId('b')).not.toHaveAttribute('role');
  });
});
