import { Component, type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { WordsGame } from './WordsGame';

vi.mock('./table', () => ({ tableHere: () => null, fetchTable: () => Promise.reject(new Error('no net')) }));

/** As the route has one: the page that says what went wrong, with a way on. */
class Page extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p role="alert">the error page</p> : this.props.children; }
}

test('words that cannot be fetched lead to the error page, not to an empty one that never ends', async () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
  render(<Page><WordsGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} /></Page>);
  expect(await screen.findByRole('alert')).toHaveTextContent('the error page');
  quiet.mockRestore();
});
