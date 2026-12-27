import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings, defaultSettings } from '@/platform/settings/settingsStore';
import { stage } from '../stage';
import FriendLayer, { forgetTips } from './Friend';
import type { Friend, Gesture } from './types';
import { RULES } from './stuck';
import { FRIEND_WORDS } from './words';

const w = FRIEND_WORDS.ro;
interface S { status: string; busy?: boolean; score?: number }
const gestures: Gesture[] = [{ do: 'press', from: { x: 40, y: 40 } }];
let show = vi.fn(() => ({ gestures, lit: [{ x: 40, y: 40 }] }));
let knows: Friend<S, { type: string }>;
const board = (extra = {}) => {
  const load = () => Promise.resolve({ FRIEND: knows });
  return render(
    <>
      <div data-hud=""><button type="button">Ieși</button><button type="button" data-sound-key="">Sunet</button></div>
      <div data-game=""><div data-board-box="" /></div>
      <FriendLayer load={load} gameId="x" tries={0} locale="ro" still {...extra} />
    </>,
  );
};
const run: S = { status: 'playing' };
const wait = (s: S, seconds: number) => act(() => { for (let i = 0; i < seconds * 4; i++) stage.stepped!(s, 250); });
const tip = () => document.querySelector('[data-friend]');
/** (it goes out of sight in its own time) */
const gone = () => waitFor(() => expect(tip()).toBeNull());
const lights = () => document.querySelectorAll('[data-lights] span').length;

beforeEach(() => {
  forgetTips();
  useSettings.setState(defaultSettings);
  show = vi.fn(() => ({ gestures, lit: [{ x: 40, y: 40 }] }));
  knows = {
    waits: (s) => !s.busy, sign: () => [{ x: 10, y: 10 }], show, tip: () => 'a', tips: { ro: { a: { touch: 'Atinge aici, sus.', keys: 'Apasă sus.' }, b: 'Altceva.' }, en: { a: 'Up.' } },
    hear: (ev, _s, feed) => { for (const e of ev) if (e.type === 'near') feed.near(); },
  };
  stage.run = { state: () => run, live: () => true };
});
afterEach(() => { stage.run = null; });

describe('the friend who helps a child who is stuck (D-274)', () => {
  it('comes a step at a time: a light, one line, then the hand that does it; and is gone when the child comes nearer', async () => {
    board();
    await act(async () => {});
    wait(run, RULES.sign - 1);
    expect(lights()).toBe(0);
    expect(stage.step).toBe(0);
    wait(run, 2);
    expect(lights()).toBe(1);
    expect(tip()).toBeNull();
    wait(run, RULES.tip - RULES.sign);
    expect(screen.getByRole('status')).toHaveTextContent('Apasă sus.');
    expect(screen.queryByRole('button', { name: w.show })).toBeNull();
    wait(run, RULES.show - RULES.tip);
    expect(stage.step).toBe(3);
    fireEvent.click(screen.getByRole('button', { name: w.show }));
    await act(async () => {});
    expect(stage.hold).toBe(true);
    expect(document.querySelector('[data-shows]')).not.toBeNull();
    // any press sends it away; what was shown stays lit
    fireEvent.pointerDown(document.querySelector('[data-shows]')!);
    expect(stage.hold).toBe(false);
    expect(lights()).toBe(1);
    act(() => stage.heard!([{ type: 'near' }], run));
    expect(lights()).toBe(0);
    await gone();
  });

  it('is gone with the run, what it had shown too, and waits behind any card', async () => {
    board();
    await act(async () => {});
    wait(run, RULES.show + 1);
    for (const e of [tip(), document.querySelector('[data-lights]')]) expect(e).toHaveClass('[body:has([data-scrim])_&]:invisible');
    fireEvent.click(screen.getByRole('button', { name: w.show }));
    await act(async () => {});
    fireEvent.pointerDown(document.querySelector('[data-shows]')!);
    expect(lights()).toBe(1);
    // (the very step that ends it, with nothing told of it)
    run.status = 'lost';
    act(() => stage.stepped!(run, 16));
    run.status = 'playing';
    expect(lights()).toBe(0);
    await gone();
  });

  it('gives a tip once a run, and never the same one twice running', async () => {
    board();
    await act(async () => {});
    wait(run, RULES.tip + 2);
    expect(tip()).not.toBeNull();
    act(() => stage.heard!([{ type: 'near' }], run));
    await gone();
    wait(run, RULES.tip + 2);
    expect(tip()).toBeNull();
    const again: S = { status: 'playing' };
    wait(again, RULES.tip + 2);
    expect(tip()).toBeNull();
    knows.tip = () => 'b';
    const third: S = { status: 'playing' };
    wait(third, RULES.tip + 2);
    expect(screen.getByRole('status')).toHaveTextContent('Altceva.');
  });

  it('one press sends it away, and it stays away until the child comes nearer', async () => {
    board();
    await act(async () => {});
    wait(run, RULES.tip + 2);
    fireEvent.click(screen.getByRole('button', { name: w.hide }));
    await gone();
    wait(run, 60);
    expect(tip()).toBeNull();
    expect(stage.step).toBeLessThan(2);
  });

  it('does not come while the game moves by itself, and time then counts for nothing', async () => {
    board();
    await act(async () => {});
    wait({ status: 'playing', busy: true }, 90);
    expect(stage.step).toBe(0);
    expect(tip()).toBeNull();
  });

  it('is later with „Puțin”, and in class only a light comes by itself', async () => {
    useSettings.setState({ autoHints: 'off' });
    const one = board();
    await act(async () => {});
    wait(run, RULES.sign * 2.5 - 1);
    expect(stage.step).toBe(0);
    wait(run, 25);
    expect(tip()).toBeNull();
    one.unmount();
    expect(stage.stepped).toBeNull();
    useSettings.setState({ autoHints: 'on', classroomMode: true });
    board();
    await act(async () => {});
    wait({ status: 'playing' }, 90);
    expect(stage.step).toBe(1);
    expect(tip()).toBeNull();
  });

  it('is not there in „În doi”: helping one would be helping against the other', () => {
    const duo = import.meta.glob('/src/screens/Duo/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(duo).length).toBeGreaterThan(0);
    for (const [at, text] of Object.entries(duo)) if (!at.includes('.test.')) expect(text).not.toMatch(/kit\/friend\/|module\.friend\b/);
  });

  it('is quiet in an endless run once its record is passed', async () => {
    board({ best: 10 });
    await act(async () => {});
    wait({ status: 'playing', score: 11 }, 40);
    expect(stage.step).toBe(0);
  });
});
