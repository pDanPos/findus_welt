import { store } from './store.svelte';

/** Findus spricht die Aufgabe mit der Sprachausgabe des Geräts (deutsche Stimme, wenn vorhanden) */
export function say(text: string, force = false) {
  if (!force && !store.voice) return;
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    const de = s.getVoices().find((v) => v.lang.startsWith('de'));
    if (de) u.voice = de;
    u.rate = 0.95;
    s.speak(u);
  } catch {
    // keine Sprachausgabe verfügbar
  }
}

export function hush() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // nichts
  }
}
