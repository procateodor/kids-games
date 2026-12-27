import { fireEvent, render, screen } from '@testing-library/react';
import { LearningPath, RO_PATH_LABELS } from '@poiana/ui';

/* A level the child went round (D-274) keeps an open place on the path, and one tried again and again offers the way round it. */
const labels = { ...RO_PATH_LABELS, later: { state: 'te așteaptă', line: 'Te așteaptă aici' } };
const more = { label: 'Sari peste', onPress: vi.fn() };

test('a level gone round has the sprout, says so, and is played by a press like any other', () => {
  const onStart = vi.fn();
  render(<LearningPath unit={{ eyebrow: 'U1', title: 'Cer', tone: 'blue' }} labels={labels} onStart={onStart} levelText={(i) => `Nivelul ${i}`}
    items={[{ id: 'a', title: 'Zori', state: 'available', later: true }, { id: 'b', title: 'Prânz', state: 'current', more }, { id: 'c', title: 'Seară', state: 'locked' }]} />);
  expect(document.querySelectorAll('[data-sign="sprout"]')).toHaveLength(1);
  const waiting = screen.getByRole('button', { name: 'Zori, te așteaptă' });
  expect(waiting.querySelector('[data-sign="sprout"]')).not.toBeNull();
  fireEvent.click(waiting);
  expect(screen.getByText('Te așteaptă aici')).toBeInTheDocument();
  expect(document.querySelector('[data-more]')).toBeNull();
  fireEvent.click(document.querySelector('[data-start]') ?? screen.getByRole('button', { name: /^(Start|Începe)/i }));
  expect(onStart).toHaveBeenCalledWith('a');
  fireEvent.click(screen.getByRole('button', { name: /^Prânz/ }));
  fireEvent.click(screen.getByRole('button', { name: more.label }));
  expect(more.onPress).toHaveBeenCalledTimes(1);
  expect(onStart).toHaveBeenCalledTimes(1);
});
