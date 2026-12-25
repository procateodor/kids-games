import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { roSpoken } from './strings';
import { SayAgain, starLine, useVoice } from './voice';

const spoken: Array<{ text: string; lang: string }> = [];
const cancel = vi.fn();
let voices: Array<{ lang: string; localService: boolean; default: boolean }> = [];

function Reader({ line, on = true }: { line: string; on?: boolean }) {
  const voice = useVoice(line, on, 'ro');
  return <SayAgain voice={voice} line={line} label="Mai spune o dată"><i>Țup</i></SayAgain>;
}
const show = async (ui: React.ReactElement) => { let r!: ReturnType<typeof render>; await act(async () => { r = render(ui); }); return r; };

describe('the voice of the games for those who cannot read yet', () => {
  beforeEach(() => {
    spoken.length = 0;
    cancel.mockClear();
    voices = [{ lang: 'ro-RO', localService: true, default: true }];
    vi.stubGlobal('speechSynthesis', { getVoices: () => voices, speak: (u: { text: string; lang: string }) => { spoken.push(u); }, cancel, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; constructor(readonly text: string) {} });
    useSettings.setState({ muted: false, voiceEnabled: true, voiceVolume: 1 });
  });
  afterEach(() => { vi.unstubAllGlobals(); useSettings.getState().reset(); });

  it('says a line when it comes, the next one over it, and says it again when its friend is pressed', async () => {
    const { rerender } = await show(<Reader line="Câte „mere” sunt?" />);
    expect(spoken.map((u) => u.text)).toEqual(['Câte mere sunt?']);
    expect(spoken[0]!.lang).toBe('ro-RO');
    cancel.mockClear();
    rerender(<Reader line="Da! Trei mere." />);
    expect(cancel).toHaveBeenCalled();
    expect(spoken).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Mai spune o dată' }));
    expect(spoken).toHaveLength(3);
  });

  it('says a Romanian count in the gender of what is counted, and leaves every other number alone', async () => {
    await show(<Reader line="Fă-ți prietenul curat: 2 pete." />);
    expect(spoken.at(-1)!.text).toBe('Fă-ți prietenul curat: două pete.');
    for (const [shown, said] of [
      ['Pune la locul lor 12 lucruri.', 'Pune la locul lor douăsprezece lucruri.'],
      ['22 de pete cu totul', '20 și două de pete cu totul'],
      ['21 de pete, 21 de lucruri', '20 și una de pete, 21 de lucruri'],
      ['102 puncte', '100 două puncte'],
      ['1 rundă și 1 lucru', 'o rundă și un lucru'],
      ['Ai grijă de 2 prieteni: 6 pete.', 'Ai grijă de 2 prieteni: 6 pete.'],
      ['Nivelul 2. Pete și numere de la 1 la 2.', 'Nivelul 2. Pete și numere de la 1 la 2.'],
      ['2 locuri, 2 locuitori', 'două locuri, 2 locuitori'],
    ]) expect(roSpoken(shown!)).toBe(said);
  });

  it('stops at a pause and says the line once more after it', async () => {
    const { rerender } = await show(<Reader line="Unu" />);
    cancel.mockClear();
    rerender(<Reader line="Unu" on={false} />);
    expect(cancel).toHaveBeenCalled();
    rerender(<Reader line="Unu" />);
    expect(spoken).toHaveLength(2);
  });

  it('is silent with the sound or the voice off, and shows no key', async () => {
    for (const off of [{ muted: true }, { muted: false, voiceEnabled: false }]) {
      useSettings.setState(off);
      const { unmount } = await show(<Reader line="Unu" />);
      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.getByText('Țup')).toBeTruthy();
      unmount();
    }
    expect(spoken).toEqual([]);
  });

  it('never uses a voice that is not on the device', async () => {
    vi.useFakeTimers();
    voices = [{ lang: 'ro-RO', localService: false, default: true }];
    await show(<Reader line="Unu" />);
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    vi.useRealTimers();
    expect(spoken).toEqual([]);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

it('over a result says the first star still to win, as the card shows it; the line of the game where none is missing (D-243)', () => {
  const rules = ['Termină', 'Fă 300 de puncte', 'Fără greșeli'];
  expect(starLine('Bravo!', null, rules, 'Stea de câștigat:')).toBe('Bravo!');
  expect(starLine('Bravo!', {}, rules, 'Stea de câștigat:')).toBe('Bravo!');
  expect(starLine('Bravo!', { kept: [true, true] }, rules, 'Stea de câștigat:')).toBe('Bravo!');
  expect(starLine('Bravo!', { kept: [true, false] }, rules, 'Stea de câștigat:')).toBe('Stea de câștigat: Fără greșeli');
  expect(starLine('Bravo!', { kept: [false, false] }, rules, 'Stea de câștigat:')).toBe('Stea de câștigat: Fă 300 de puncte');
});
