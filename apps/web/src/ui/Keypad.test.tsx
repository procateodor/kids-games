import { fireEvent, render, screen } from '@testing-library/react';
import { Keypad } from './Keypad';

describe('Keypad', () => {
  it('sends digits, delete and enter; keeps delete and enter off when told; turns everything off when disabled', () => {
    const onDigit = vi.fn(); const onDelete = vi.fn(); const onEnter = vi.fn();
    const props = { label: 'Cifre', onDigit, onDelete, onEnter, deleteLabel: 'Șterge ultima cifră', enterLabel: 'Continuă' };
    const { rerender } = render(<Keypad {...props} canDelete={false} canEnter={false} />);
    expect(screen.getByRole('group', { name: 'Cifre' })).toBeTruthy();
    for (const d of ['7', '0']) fireEvent.click(screen.getByRole('button', { name: d }));
    expect(onDigit.mock.calls).toEqual([['7'], ['0']]);
    expect((screen.getByRole('button', { name: 'Continuă' }) as HTMLButtonElement).disabled).toBe(true);
    rerender(<Keypad {...props} />);
    fireEvent.click(screen.getByRole('button', { name: 'Șterge ultima cifră' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continuă' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onEnter).toHaveBeenCalledTimes(1);
    rerender(<Keypad {...props} disabled />);
    expect(screen.getAllByRole('button').every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
  });
});
