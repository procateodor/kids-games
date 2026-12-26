import { useLayoutEffect } from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate, type NavigateFunction } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useBack } from './useBack';

let go: NavigateFunction;
let trail: ReturnType<typeof useBack>;
const back = vi.fn();
function Match({ on, waits }: { on: boolean; waits: boolean }) { const now = useBack(on, waits, back); useLayoutEffect(() => { trail = now; }); return null; }
function Page({ on, waits }: { on: boolean; waits: boolean }) {
  const navigate = useNavigate();
  useLayoutEffect(() => { go = navigate; });
  const { pathname } = useLocation();
  return <><output>{pathname}</output><Routes><Route path="/doi" element={<Match on={on} waits={waits} />} /><Route path="*" element={null} /></Routes></>;
}
const page = (on: boolean, waits = false) => <MemoryRouter initialEntries={['/afara', '/joc', '/doi']} initialIndex={2}><Page on={on} waits={waits} /></MemoryRouter>;
const at = () => document.querySelector('output')!.textContent;
const press = () => act(async () => { await go(-1); });
const show = async (ui: ReturnType<typeof page>, seen?: ReturnType<typeof render>) => { let r = seen; await act(async () => { if (r) r.rerender(ui); else r = render(ui); });
  await act(() => new Promise((done) => { setTimeout(done, 5); })); return r!; };
afterEach(() => { cleanup(); back.mockReset(); });

describe('the browser’s own Back in a match of two', () => {
  it('asks the first time, leaves the second', async () => {
    const r = await show(page(true));
    await press();
    expect([at(), back.mock.calls.length]).toEqual(['/doi', 1]);
    await show(page(true, true), r); // (the question is up)
    await press();
    expect([at(), back.mock.calls.length]).toEqual(['/joc', 1]);
  });
  it('asks again after they have played on, with one step more and no second one', async () => {
    const r = await show(page(true));
    await press();
    await show(page(true, true), r);
    await show(page(true, false), r);
    expect(trail.steps).toBe(2);
    await press();
    expect([at(), back.mock.calls.length]).toEqual(['/doi', 2]);
    await show(page(true, true), r);
    await press();
    expect(at()).toBe('/joc');
  });
  it('leaves nothing on the trail before a match and after one', async () => {
    const r = await show(page(false));
    expect(trail.steps).toBe(1);
    await show(page(true), r);
    expect(trail.steps).toBe(2);
    await show(page(false), r);
    expect([trail.steps, back.mock.calls.length]).toEqual([1, 0]);
    await press();
    expect(at()).toBe('/joc');
  });
  it('goes on to another page without the step left behind', async () => {
    const r = await show(page(true));
    await act(async () => { trail.drop(() => void go('/altul')); });
    expect([at(), back.mock.calls.length]).toEqual(['/altul', 0]);
    await show(page(false), r); // (a new visit begins before a match)
    await press();
    expect(at()).toBe('/doi');
    await press();
    expect(at()).toBe('/joc');
  });
});
