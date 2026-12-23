import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Panel } from './Overlays';

const tab = (shiftKey = false) => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Tab', shiftKey });

describe('a panel over the game keeps the focus', () => {
  const show = () => render(
    <>
      <div data-game="x">
        <button>Sunet</button>
        <Panel labelledBy="p"><h2 id="p">Pauză</h2><button>Continuă</button><button disabled>Nu</button><button>Ieși</button></Panel>
      </div>
      <button>Altă fereastră</button>
    </>,
  );

  it('goes round from its last key to its first and back, past the ones that cannot be pressed', () => {
    show();
    screen.getByText('Ieși').focus();
    tab();
    expect(document.activeElement).toBe(screen.getByText('Continuă'));
    tab(true);
    expect(document.activeElement).toBe(screen.getByText('Ieși'));
  });

  it('brings back a focus left on a key behind it, or lost', () => {
    show();
    screen.getByText('Sunet').focus();
    tab();
    expect(document.activeElement).toBe(screen.getByText('Continuă'));
    (document.activeElement as HTMLElement).blur();
    tab(true);
    expect(document.activeElement).toBe(screen.getByText('Ieși'));
  });

  it('leaves a window over the game alone', () => {
    show();
    screen.getByText('Altă fereastră').focus();
    tab();
    expect(document.activeElement).toBe(screen.getByText('Altă fereastră'));
  });
});
