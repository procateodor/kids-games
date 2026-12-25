import { Component, type ReactNode } from 'react';
import { act, render, screen } from '@testing-library/react';
import { WordsGame } from './WordsGame';

vi.mock('./table', () => ({ tableHere: () => null, fetchTable: () => Promise.reject(new TypeError('Failed to fetch dynamically imported module')) }));

/** The app's error page stands above the game (app/router.tsx). */
class ErrorPage extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <p role="alert">pagina de eroare</p> : this.props.children; }
}

test('words that cannot be fetched give way to the error page: the screen stayed empty, without a key to leave by', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  await act(async () => { render(<ErrorPage><WordsGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} /></ErrorPage>); });
  expect(screen.getByRole('alert')).toBeInTheDocument();
});
