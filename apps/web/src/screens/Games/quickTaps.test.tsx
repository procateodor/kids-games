import { act, render } from '@testing-library/react';
import { flushSync } from 'react-dom';
import { MemoryRouter, useSearchParams } from 'react-router';
import { expect, it } from 'vitest';
import { NO_FILTERS, useGameFilters } from './Filters';

it('two quick taps on the filters both count, though the address follows a moment later', () => {
  let filters = NO_FILTERS;
  let set: ReturnType<typeof useGameFilters>[1] = () => undefined;
  let address = '';
  let go: (to: string) => void = () => undefined;
  function Probe() {
    [filters, set] = useGameFilters();
    const [params, setParams] = useSearchParams();
    address = params.toString();
    go = setParams;
    return null;
  }
  render(<MemoryRouter initialEntries={['/jocuri/']}><Probe /></MemoryRouter>);
  act(() => {
    flushSync(() => set({ ...filters, age: ['3-6'] }));
    expect(filters.age).toEqual(['3-6']); // shown at once
    set({ ...filters, favourites: true });
  });
  expect(filters).toEqual({ ...NO_FILTERS, age: ['3-6'], favourites: true });
  expect(address).toBe('varsta=3-6&favorite=1');
  // an address from elsewhere (a link, the back key) has the last word
  act(() => go(''));
  expect(filters).toEqual(NO_FILTERS);
});
