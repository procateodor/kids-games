import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SOUND_ASKS, defaultSettings, useSettings } from '@/platform/settings/settingsStore';
import { IntroButtons, loadSoundAsk } from './Overlays';
import { SHELL_STRINGS } from './strings';

const t = SHELL_STRINGS.ro;
const panel = () => render(<IntroButtons t={t} onStart={() => {}} onExit={() => {}} />);
const asked = () => screen.queryByText(t.sound.ask) !== null;

describe('„Vrei sunet?” on the first starts (D-217)', () => {
  beforeAll(loadSoundAsk);
  beforeEach(() => useSettings.setState({ ...defaultSettings }));
  afterEach(() => useSettings.setState({ ...defaultSettings }));

  it('yes turns the sound on, says so in the same place, gives START the focus, and is not asked again', () => {
    const first = panel();
    fireEvent.click(screen.getByRole('button', { name: t.sound.turnOn }));
    expect(useSettings.getState().muted).toBe(false);
    expect(screen.getByText(t.sound.yes)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.start })).toHaveFocus();
    first.unmount();
    useSettings.getState().set('muted', true);
    panel();
    expect(asked()).toBe(false);
  });

  it('no keeps it off, for good', () => {
    const first = panel();
    fireEvent.click(screen.getByRole('button', { name: t.sound.notNow }));
    expect(useSettings.getState().muted).toBe(true);
    expect(screen.getByText(t.sound.no)).toBeInTheDocument();
    first.unmount();
    panel();
    expect(asked()).toBe(false);
  });

  it('START takes the focus and is no answer: the question comes three times, then never', () => {
    for (let i = 0; i < SOUND_ASKS; i++) {
      const { unmount } = panel();
      expect(asked()).toBe(true);
      expect(screen.getByRole('button', { name: t.start })).toHaveFocus();
      fireEvent.click(screen.getByRole('button', { name: t.start }));
      expect(useSettings.getState().muted).toBe(true);
      unmount();
    }
    panel();
    expect(asked()).toBe(false);
  });

  it('is not asked in a classroom, nor where the sound is on', () => {
    for (const s of [{ classroomMode: true }, { muted: false }]) {
      useSettings.setState({ ...defaultSettings, ...s });
      const { unmount } = panel();
      expect(asked()).toBe(false);
      unmount();
    }
  });
});
