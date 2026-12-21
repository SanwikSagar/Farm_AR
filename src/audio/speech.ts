/**
 * Read-aloud using the browser's built-in speech synthesis (free, offline on most devices),
 * so children who are still learning to read can play on their own.
 */
let enabled = true;
let voice: SpeechSynthesisVoice | null = null;

function pickVoice() {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  voice =
    voices.find((v) => /en[-_](GB|US|IN|AU)/i.test(v.lang) && /female|samantha|google|natural/i.test(v.name)) ??
    voices.find((v) => v.lang?.toLowerCase().startsWith('en')) ??
    null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export const speechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function setVoiceEnabled(on: boolean) {
  enabled = on;
  if (!on) stopSpeaking();
}

export function speak(text: string, force = false) {
  if ((!enabled && !force) || !speechSupported()) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[–—]/g, ', '));
    u.rate = 0.92;
    u.pitch = 1.15;
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? 'en-US';
    window.speechSynthesis.speak(u);
  } catch {
    /* speech is a nice-to-have */
  }
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}
