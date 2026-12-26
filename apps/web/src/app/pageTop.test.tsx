import { act, render } from '@testing-library/react';
import { MemoryRouter, useNavigate, type NavigateFunction } from 'react-router';
import { usePageTop } from './pageTop';

describe('usePageTop', () => {
  it('goes to the top of a page opened by a link, and stays for a filter, an anchor and the way back', () => {
    const top = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    let go!: NavigateFunction;
    function Page() { usePageTop(); go = useNavigate(); return null; }
    render(<MemoryRouter initialEntries={['/jocuri']}><Page /></MemoryRouter>);
    const goes = (move: () => void) => { top.mockClear(); act(move); return top.mock.calls.length; };
    // (the first filter after a load)
    expect(goes(() => void go('/jocuri?favorite=1', { replace: true }))).toBe(0);
    expect(goes(() => void go('/jocuri/misiuni'))).toBe(1);
    expect(goes(() => void go('/jocuri/misiuni#album'))).toBe(0);
    expect(goes(() => void go('/jocuri/misiuni'))).toBe(1);
    expect(goes(() => void go(-1))).toBe(0);
    top.mockRestore();
  });
});
