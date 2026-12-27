import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Button, IconButton } from './Button';
import { FilterChip } from './FilterChip';
import { Switch } from './Switch';
import { SegmentedControl } from './SegmentedControl';
import { ProgressBar } from './Progress';
import { ProgressDots } from './ProgressDots';
import { Modal } from './overlays/Modal';
import { ToastHost } from './Toast';
import { showToast, useToasts } from './toastStore';
import { ICON_NAMES } from './icons/paths';
import { Icon } from './icons/Icon';
import { renderWithI18n } from '@/test/i18n';

describe('Button', () => {
  it('activates with click, Enter and Space, and not when disabled', async () => {
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>Pornește</Button>);
    const b = screen.getByRole('button', { name: 'Pornește' });
    await userEvent.click(b);
    b.focus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
    rerender(<Button onClick={onClick} disabled>Pornește</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(3);
  });
  it('sets data-pressed on pointerdown', async () => {
    render(<IconButton icon="settings" aria-label="Setări" />);
    const b = screen.getByRole('button', { name: 'Setări' });
    const user = userEvent.setup();
    await user.pointer({ keys: '[MouseLeft>]', target: b });
    expect(b).toHaveAttribute('data-pressed', 'true');
    await user.pointer({ keys: '[/MouseLeft]', target: b });
    expect(b).not.toHaveAttribute('data-pressed');
  });
});

it('every icon renders and is hidden from assistive technology without a title', () => {
  render(<div>{ICON_NAMES.map((n) => <Icon key={n} name={n} />)}</div>);
  expect(document.querySelectorAll('svg[aria-hidden="true"]').length).toBe(ICON_NAMES.length);
  expect(ICON_NAMES.length).toBeGreaterThanOrEqual(25);
});

it('FilterChip toggles aria-pressed', async () => {
  function C() { const [s, set] = useState(false); return <FilterChip selected={s} onToggle={set}>3–6 ani</FilterChip>; }
  render(<C />);
  const chip = screen.getByRole('button', { name: /3–6 ani/ });
  expect(chip).toHaveAttribute('aria-pressed', 'false');
  await userEvent.click(chip);
  expect(chip).toHaveAttribute('aria-pressed', 'true');
});

it('Switch is a switch with a description', async () => {
  const onChange = vi.fn();
  render(<Switch checked={false} onChange={onChange} label="Mod clasă" helper="Butoane mai mari" />);
  const s = screen.getByRole('switch', { name: /Mod clasă/ });
  expect(s).toHaveAccessibleDescription('Butoane mai mari');
  await userEvent.click(s);
  expect(onChange).toHaveBeenCalledWith(true);
});

it('SegmentedControl moves with arrow keys', async () => {
  function C() {
    const [v, set] = useState<'normal' | 'slow'>('normal');
    return <SegmentedControl value={v} onChange={set} label="Viteză" options={[{ value: 'normal', label: 'Normal' }, { value: 'slow', label: 'Lent' }]} />;
  }
  render(<C />);
  screen.getByRole('radio', { name: 'Normal' }).focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(screen.getByRole('radio', { name: 'Lent' })).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByRole('radio', { name: 'Lent' })).toHaveFocus();
});

it('SegmentedControl in a form shows its label and helper and names the group with them (doc 04 §C.2)', () => {
  render(<SegmentedControl showLabel helper="Automat: pornite acasă." label="Indicii automate" value="auto" onChange={() => {}}
    options={[{ value: 'auto', label: 'Automat' }, { value: 'off', label: 'Oprite' }]} />);
  expect(screen.getByText('Indicii automate')).toBeVisible();
  const group = screen.getByRole('radiogroup', { name: 'Indicii automate' });
  expect(group).toHaveAccessibleDescription('Automat: pornite acasă.');
});

it('ProgressDots and ProgressBar expose their values', () => {
  render(<><ProgressDots total={15} done={[1, 2]} current={3} label="Nivelul 3 din 15, 2 rezolvate" /><ProgressBar value={5} max={15} label="5 din 15 rezolvate" /></>);
  expect(screen.getByRole('img', { name: 'Nivelul 3 din 15, 2 rezolvate' }).children).toHaveLength(15);
  expect(screen.getByRole('progressbar', { name: '5 din 15 rezolvate' })).toHaveAttribute('aria-valuenow', '5');
});

describe('Modal', () => {
  it('contains focus, closes on Escape and returns focus', async () => {
    function C() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Deschide</button>
          <Modal open={open} onClose={() => setOpen(false)} title="Ștergi tot progresul?" role="alertdialog"
            footer={<><Button variant="quiet" autoFocus onClick={() => setOpen(false)}>Renunță</Button><Button variant="destructive">Șterge</Button></>}>
            <p>Acțiunea nu poate fi anulată.</p>
          </Modal>
        </>
      );
    }
    await renderWithI18n(<C />);
    const opener = screen.getByRole('button', { name: 'Deschide' });
    await userEvent.click(opener);
    const dialog = await screen.findByRole('alertdialog', { name: 'Ștergi tot progresul?' });
    expect(screen.getByRole('button', { name: 'Renunță' })).toHaveFocus();
    for (let i = 0; i < 5; i++) {
      await userEvent.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  });
});

describe('Toast', () => {
  beforeEach(() => useToasts.setState({ queue: [] }));
  it('shows one at a time (sonner draws only the front) and the next when the first times out; waits while paused', async () => {
    const { rerender } = await renderWithI18n(<ToastHost paused />);
    act(() => { showToast({ text: 'Primul', durationMs: 300 }); showToast({ text: 'Al doilea' }); });
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(screen.queryByText('Primul')).not.toBeInTheDocument();
    rerender(<ToastHost />);
    expect(await screen.findByText('Primul')).toBeInTheDocument();
    expect(screen.queryByText('Al doilea')).not.toBeInTheDocument();
    expect(await screen.findByText('Al doilea', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(useToasts.getState().queue.map((q) => q.text)).toEqual(['Al doilea']);
  });

  it('the close button dismisses it and tells the sender; an action runs and dismisses', async () => {
    const onDismiss = vi.fn();
    const onAction = vi.fn();
    await renderWithI18n(<ToastHost />);
    act(() => { showToast({ text: 'Versiune nouă', action: { label: 'Actualizează', onAction }, onDismiss }); });
    fireEvent.click(await screen.findByRole('button', { name: 'Actualizează' }));
    expect(onAction).toHaveBeenCalledOnce();
    expect(useToasts.getState().queue).toEqual([]);
    act(() => { showToast({ text: 'Altă veste', onDismiss }); });
    // the previous pill may still be leaving (sonner's exit motion): find this one by its text
    const pill = (await screen.findByText('Altă veste')).closest<HTMLElement>('[data-testid="toast"]')!;
    fireEvent.click(within(pill).getByRole('button'));
    expect(onDismiss).toHaveBeenCalledOnce();
    await waitFor(() => expect(useToasts.getState().queue).toEqual([]));
    // and it leaves the page: ending while sonner's exit timer still ran threw „window is not defined” on a slow machine
    await waitFor(() => expect(document.querySelector('[data-testid="toast"]')).toBeNull());
  });
});
