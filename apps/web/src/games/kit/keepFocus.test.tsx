import { useState, type KeyboardEvent } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { shutOnEscape, useKeepFocus } from './keepFocus';

function Shop() {
  const keep = useKeepFocus();
  const [bought, setBought] = useState<string[]>([]);
  const buy = (id: string) => setBought((b) => [...b, id]);
  return (
    <div {...keep}>
      <ul>
        <li data-testid="hat">{!bought.includes('hat') && <span><button type="button" onClick={() => buy('hat')}>Hat</button></span>}</li>
        <li data-testid="boots"><button type="button" disabled={bought.includes('boots')} onClick={() => buy('boots')}>Boots</button></li>
        <li><button type="button" onClick={() => buy('bag')}>Bag</button></li>
      </ul>
    </div>
  );
}

describe('the focus in a shop', () => {
  test('stays on the row of a key that goes, or that is off, once it was pressed', () => {
    render(<Shop />);
    for (const [name, row] of [['Hat', 'hat'], ['Boots', 'boots']] as const) {
      screen.getByText(name).focus();
      fireEvent.click(screen.getByText(name));
      expect(screen.getByTestId(row)).toHaveFocus();
    }
  });

  test('is left alone on a key that stays, and when the child has gone on elsewhere', () => {
    render(<><Shop /><button type="button">Elsewhere</button></>);
    screen.getByText('Bag').focus();
    fireEvent.click(screen.getByText('Bag'));
    expect(screen.getByText('Bag')).toHaveFocus();
    screen.getByText('Hat').focus();
    screen.getByText('Elsewhere').focus();
    fireEvent.click(screen.getByText('Hat'));
    expect(screen.getByText('Elsewhere')).toHaveFocus();
  });
});

test('Escape closes an open camp and gives the focus to its key; a closed one, or a step inside, leaves it be', () => {
  const shut = vi.fn();
  const view = (open: boolean) => (
    <section {...{ onKeyDown: shutOnEscape(open, shut) }}><button type="button" aria-expanded={open}>Camp</button><i {...{ onKeyDown: (e: KeyboardEvent) => e.preventDefault() }}><button type="button">Step</button></i><button type="button">In</button></section>
  );
  const { rerender } = render(view(false));
  fireEvent.keyDown(screen.getByText('In'), { key: 'Escape' });
  expect(shut).not.toHaveBeenCalled();
  rerender(view(true));
  fireEvent.keyDown(screen.getByText('Step'), { key: 'Escape' });
  expect(shut).not.toHaveBeenCalled();
  fireEvent.keyDown(screen.getByText('In'), { key: 'Escape' });
  expect(shut).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Camp')).toHaveFocus();
});
