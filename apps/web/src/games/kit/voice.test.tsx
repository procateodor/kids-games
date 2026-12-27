import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettings } from '@/platform/settings/settingsStore';
import { SayAgain } from '@/platform/audio/SayAgain';
import '@/platform/audio/speaker';
import { introLine, starLine, useVoice } from './voice';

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

  it('says a Romanian count in the gender of what is counted and every other number as a number', async () => {
    await show(<Reader line="Fă-ți prietenul curat: 2 pete." />);
    expect(spoken.at(-1)!.text).toBe('Fă-ți prietenul curat: două pete.');
    // (the whole table: platform/audio/__tests__/spoken.test.ts)
    await show(<Reader line="102 puncte, 2 prieteni, de la 1 la 2." />);
    expect(spoken.at(-1)!.text).toBe('o sută două puncte, doi prieteni, de la unu la doi.');
  });

  it('stops at a pause and says the line once more after it', async () => {
    const { rerender } = await show(<Reader line="Unu" />);
    cancel.mockClear();
    rerender(<Reader line="Unu" on={false} />);
    expect(cancel).toHaveBeenCalled();
    rerender(<Reader line="Unu" />);
    expect(spoken).toHaveLength(2);
  });

  it('a game that says words of its own has its voice before there is a line, and a pause stops them', async () => {
    const Table = ({ live = true }) => { const voice = useVoice('', false, 'ro', live); return <button type="button" onClick={() => voice.say('nasture')}>Găsit</button>; };
    const { rerender } = await show(<Table />);
    fireEvent.click(screen.getByText('Găsit'));
    expect(spoken.map((u) => u.text)).toEqual(['nasture']);
    cancel.mockClear();
    rerender(<Table live={false} />);
    expect(cancel).toHaveBeenCalled();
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
  // (a level lost says its tip itself: friend/Aid.tsx)
  expect(starLine('Aproape!', { won: false }, rules, 'Stea de câștigat:')).toBe('');
  expect(starLine('Bravo!', {}, rules, 'Stea de câștigat:')).toBe('Bravo!');
  expect(starLine('Bravo!', { kept: [true, true] }, rules, 'Stea de câștigat:')).toBe('Bravo!');
  expect(starLine('Bravo!', { kept: [true, false] }, rules, 'Stea de câștigat:')).toBe('Stea de câștigat: Fără greșeli');
  expect(starLine('Bravo!', { kept: [false, false] }, rules, 'Stea de câștigat:')).toBe('Stea de câștigat: Fă 300 de puncte');
});

it('a start panel says its name, what to do and the tip; the rest of it only where it stays short', () => {
  expect(introLine('Trosc!', ['Rupe 6 lucruri.', 'O scăpare se iartă.'])).toBe('Trosc! Rupe 6 lucruri. O scăpare se iartă.');
  const long = 'Nu e niciun ceas și nimic nu se pierde: numără în voie. Ia-o de la capăt oricând vrei tu, de câte ori vrei.';
  expect(introLine('Perechi', ['6 pași.', long], 'Numără câte două.')).toBe('Perechi. 6 pași. Numără câte două.');
  expect(introLine('Fără sfârșit', [])).toBe('Fără sfârșit.');
});
