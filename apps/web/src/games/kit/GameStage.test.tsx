import { createRef } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { GameStage } from './GameStage';
import { PauseMenu, Countdown } from './Overlays';
import { TouchPad, type PadDir } from './TouchPad';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const labels = { label: 'Săgeți', up: 'Sus', down: 'Jos', left: 'Stânga', right: 'Dreapta' };

function Stage({ onPress = () => {}, axes = 'both' as const, over = null as React.ReactNode }: { onPress?: (d: PadDir) => void; axes?: 'both' | 'horizontal'; over?: React.ReactNode }) {
  return (
    <GameStage gameId="test" hud={<div>bara</div>} wrapRef={createRef()} canvasRef={createRef()} boardLabel="Tabla" said=""
      controlsAt="split" controls={<TouchPad axes={axes} labels={labels} onPress={onPress} />}>
      {over}
    </GameStage>
  );
}

describe('GameStage and the on-screen keys (D-169)', () => {
  test('the four arrows stand in one row split between the thumbs: across under the left, up and down under the right', () => {
    const onPress = vi.fn();
    render(<Stage onPress={onPress} />);
    const pad = screen.getByRole('group', { name: 'Săgeți' });
    expect(pad.closest('[data-controls]')).toHaveAttribute('data-controls', 'split');
    const [left, right] = Array.from(pad.children);
    expect(within(left as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Stânga', 'Dreapta']);
    expect(within(right as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Sus', 'Jos']);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Sus' }));
    expect(onPress).toHaveBeenLastCalledWith('up');
  });

  test('two keys: one under each thumb', () => {
    render(<Stage axes="horizontal" />);
    const pad = screen.getByRole('group', { name: 'Săgeți' });
    expect(Array.from(pad.children).map((h) => within(h as HTMLElement).getAllByRole('button').map((b) => b.getAttribute('aria-label')))).toEqual([['Stânga'], ['Dreapta']]);
  });

  test('no keys, no room kept for them', () => {
    const { container } = render(
      <GameStage gameId="test" hud={null} wrapRef={createRef()} canvasRef={createRef()} boardLabel="Tabla" said="" controlsAt="split" controls={false}>{null}</GameStage>,
    );
    expect(container.querySelector('[data-controls]')).toBeNull();
  });

  test('the panels and the countdown are fixed to the whole screen, over the bar, not to the board', () => {
    render(<Stage over={<><PauseMenu t={t} onResume={() => {}} onRestart={() => {}} onExit={() => {}} /><Countdown n={3} t={t} still /></>} />);
    const dialog = screen.getByRole('dialog', { name: 'Pauză' });
    expect(dialog.parentElement).toHaveClass('fixed', 'inset-0');
    expect(screen.getByText('3').closest('[aria-hidden]')).toHaveClass('fixed', 'inset-0');
    // the screen contains its layout, so `fixed` is the screen the game fills, whatever page it lies in
    expect(dialog.closest('[data-game]')!.className).toContain('[contain:layout]');
    expect(screen.getByRole('button', { name: 'Continuă' })).toHaveFocus();
  });
});
