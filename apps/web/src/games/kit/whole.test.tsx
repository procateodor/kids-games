import { render } from '@testing-library/react';
import { GoalTile } from './Overlays';
import { whole } from './whole';

const tied = (text: string) => {
  const { container } = render(<p>{whole(text)}</p>);
  expect(container.textContent).toBe(text);
  return [...container.querySelectorAll('.whitespace-nowrap')].map((e) => e.textContent);
};

it.each([
  ['Mergi lângă rival, apoi împinge-l. Nu-i da drumul!', ['împinge-l', 'Nu-i']],
  ['Prinde-le dintr-o săritură', ['Prinde-le', 'dintr-o']],
  // (long words on both sides may part, and what has no letters round it is no such word)
  ['O floarea-soarelui, 3-2-1, sus - jos', []],
])('„%s”: the little word stays with its own, and the words are as they were', (text, words) => { expect(tied(text)).toEqual(words); });

it('is so in the goal of a level', () => {
  const { container } = render(<GoalTile lines={[{ icon: null, text: 'Ajută-l pe Țup' }]} />);
  expect(container.querySelector('.whitespace-nowrap')).toHaveTextContent('Ajută-l');
});
