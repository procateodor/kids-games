import { useSettings } from '@/platform/settings/settingsStore';

/**
 * Safari on an iPhone or an iPad lets a page speak only once a press has made it speak: every `speak()` outside a press
 * is dropped without a word or an event until then (WebKit's SpeechSynthesis::speak). The games say their lines by
 * themselves, a moment after a panel opens, so a child who cannot read heard nothing until it found the friend that says
 * a line again. The first press with the sound on therefore says an empty line, which nobody hears and which opens the
 * way for the rest of the visit. It listens after the app's own keys: the press that turns the sound on counts at once.
 */
export function openSpeech(): void {
  // (`GestureEvent` is Safari's alone: no other browser needs this, or is touched by it)
  if (!('speechSynthesis' in window) || !('GestureEvent' in window)) return;
  const press = () => {
    const { muted, voiceEnabled } = useSettings.getState();
    if (muted || !voiceEnabled) return;
    if (!speechSynthesis.speaking) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
    // (a press the browser does not count as one, a gamepad's, is refused: the next is tried)
    if (speechSynthesis.speaking) window.removeEventListener('click', press);
  };
  window.addEventListener('click', press);
}
