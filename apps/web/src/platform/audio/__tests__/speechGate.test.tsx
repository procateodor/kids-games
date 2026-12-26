import { act, fireEvent, render, screen } from '@testing-library/react';
import { useVoice } from '@/games/kit/voice';
import { useSettings } from '@/platform/settings/settingsStore';
import '../speaker';
import { openSpeech } from '../speechGate';

/** Safari on an iPhone: what is said outside a press is dropped in silence, until a press has said something. */
let pressing = false;
let open = false;
let saying = '';
const heard: string[] = [];
const speech = {
  get speaking() { return saying !== ''; },
  getVoices: () => [{ lang: 'ro-RO', localService: true, default: true }],
  speak: (u: { text: string }) => { if (pressing) open = true; if (!open) return; saying = u.text || '(empty)'; if (u.text) heard.push(u.text); },
  cancel: () => { saying = ''; }, addEventListener: vi.fn(), removeEventListener: vi.fn(),
};
const press = (el: Element = document.body) => { pressing = true; fireEvent.click(el); pressing = false; };
const Panel = () => { useVoice('Câte mere sunt?', true, 'ro'); return null; };
const panel = () => act(async () => { render(<Panel />); });

describe('the voice on an iPhone, where a page may speak only after a press has', () => {
  beforeEach(() => {
    open = false; saying = ''; heard.length = 0;
    vi.stubGlobal('speechSynthesis', speech);
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
    vi.stubGlobal('GestureEvent', class {});
    useSettings.setState({ muted: false, voiceEnabled: true, voiceVolume: 1 });
  });
  // (a press that is heard takes the listener away, so none is left for the next test)
  afterEach(() => { useSettings.setState({ muted: false, voiceEnabled: true }); press(); vi.unstubAllGlobals(); useSettings.getState().reset(); });

  test('after any press a start panel reads itself out', async () => {
    openSpeech();
    press();
    await panel();
    expect(heard).toEqual(['Câte mere sunt?']);
  });

  test('the press that turns the sound on is enough', async () => {
    useSettings.setState({ muted: true });
    openSpeech();
    press();
    expect(open).toBe(false);
    render(<button onClick={() => useSettings.setState({ muted: false })}>Da</button>);
    press(screen.getByText('Da'));
    await panel();
    expect(heard).toEqual(['Câte mere sunt?']);
  });

  test('a press the browser does not count is not the last one tried, and one that is ends it', () => {
    openSpeech();
    fireEvent.click(document.body);
    expect(open).toBe(false);
    press();
    expect(open).toBe(true);
    saying = '';
    press();
    expect(saying).toBe('');
  });

  test('other browsers are left alone', () => {
    vi.stubGlobal('GestureEvent', undefined);
    Reflect.deleteProperty(window, 'GestureEvent');
    openSpeech();
    press();
    expect(open).toBe(false);
  });
});
