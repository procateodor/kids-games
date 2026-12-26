import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FIRST_FACES } from '../store';
import { ReadyKey } from './ReadyKey';

const onReady = vi.fn();
const show = (on = false, both = false) => <ReadyKey side="left" who={FIRST_FACES.left} name="Țup, ești gata?" on={on} both={both} still onReady={onReady} />;
const key = () => screen.getByRole('button');
const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const finger = { pointerType: 'touch', pointerId: 4 };
beforeEach(() => {
  vi.useFakeTimers();
  onReady.mockReset();
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 100, right: 200, bottom: 200, width: 100, height: 100, x: 100, y: 100, toJSON: () => '' });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the ready key', () => {
  it.each([60, 600, 4000])('takes a finger that lifts on it after %i ms, wherever on it', (ms) => {
    render(show());
    wait(1000);
    fireEvent.pointerDown(key(), { ...finger, clientX: 150, clientY: 150 });
    wait(ms);
    fireEvent.pointerUp(key(), { ...finger, clientX: 190, clientY: 180 });
    fireEvent.click(key(), { detail: 1, clientX: 150, clientY: 150 }); // (the browser's own, where it makes one)
    expect(onReady.mock.calls).toEqual([[true]]);
  });
  it('takes none that slid away from it, or that the browser took back', () => {
    render(show());
    wait(1000);
    fireEvent.pointerDown(key(), { ...finger, clientX: 150, clientY: 150 });
    fireEvent.pointerUp(key(), { ...finger, clientX: 260, clientY: 150 });
    fireEvent.pointerDown(key(), { ...finger, clientX: 150, clientY: 150 });
    fireEvent.pointerCancel(key(), finger);
    fireEvent.pointerUp(key(), { ...finger, clientX: 150, clientY: 150 });
    expect(onReady).not.toHaveBeenCalled();
  });
  it('a second tap to be sure takes nothing back, a later one does', () => {
    const { rerender } = render(show());
    wait(1000);
    const tap = () => { fireEvent.pointerDown(key(), { ...finger, clientX: 150, clientY: 150 }); fireEvent.pointerUp(key(), { ...finger, clientX: 150, clientY: 150 }); };
    tap();
    rerender(show(true));
    wait(250);
    tap();
    expect(onReady.mock.calls).toEqual([[true]]);
    wait(1500);
    tap();
    expect(onReady.mock.calls).toEqual([[true], [false]]);
  });
  it('a mouse and a keyboard press it as any key; once both are ready nobody takes it back', () => {
    const { rerender } = render(show());
    wait(1000);
    fireEvent.click(key(), { detail: 0 });
    fireEvent.pointerDown(key(), { pointerType: 'mouse', pointerId: 1 });
    fireEvent.pointerUp(key(), { pointerType: 'mouse', pointerId: 1 });
    fireEvent.click(key(), { detail: 1 });
    expect(onReady).toHaveBeenCalledTimes(2);
    rerender(show(true, true));
    wait(1500);
    fireEvent.click(key(), { detail: 0 });
    expect(onReady).toHaveBeenCalledTimes(2);
  });
});
