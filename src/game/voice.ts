// Offline Spoken Voice & Dialogue Coordinator
// Uses Web Speech API (window.speechSynthesis) with per-character voice profiling
// and graceful silent fallback so 100% offline play works on every browser/WebView.

import { CustomerProfile } from './types';

export type VoiceRole = 'customer' | 'chef' | 'phone';

class VoiceEngine {
  private muted = false;
  private voices: SpeechSynthesisVoice[] = [];
  private activeTimer: number | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        try {
          this.voices = window.speechSynthesis.getVoices() || [];
        } catch {
          this.voices = [];
        }
      };
      loadVoices();
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
      } catch {
        // Ignore on browsers that don't support addEventListener on speechSynthesis
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stop(): void {
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore synthesis cancel errors in restricted iframes
    }
  }

  private pickVoice(gender: 'female' | 'male', isChef: boolean): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) return null;
    const enVoices = this.voices.filter((v) => /^en/i.test(v.lang));
    const pool = enVoices.length > 0 ? enVoices : this.voices;

    const femaleHint = /female|samantha|victoria|karen|zira|aria|jenny|natasha|susan|moira|tessa|google us english/i;
    const maleHint = /male|daniel|alex|david|mark|guy|george|arthur|fred|google uk english male/i;

    if (isChef) {
      const warm = pool.find((v) => femaleHint.test(v.name)) || pool[0];
      return warm ?? null;
    }

    const preferred = pool.find((v) =>
      gender === 'female' ? femaleHint.test(v.name) : maleHint.test(v.name)
    );
    return preferred ?? pool[gender === 'female' ? 0 : Math.min(1, pool.length - 1)] ?? null;
  }

  public speakCustomer(customer: CustomerProfile, text: string, urgent = false): void {
    if (this.muted || !text) return;
    const isChild = customer.ageGroup === 'child';
    const isSenior = customer.ageGroup === 'senior';
    const isFemale = customer.gender === 'female';

    let pitch = isFemale ? 1.14 : 0.88;
    let rate = urgent ? 1.12 : 1.02;
    if (isChild) {
      pitch = 1.42;
      rate = 1.08;
    } else if (isSenior) {
      pitch = isFemale ? 1.0 : 0.78;
      rate = urgent ? 1.02 : 0.93;
    }

    this.speakRaw(text, pitch, rate, this.pickVoice(customer.gender, false));
  }

  public speakChef(text: string, delayMs = 0): void {
    if (this.muted || !text) return;
    if (delayMs > 0) {
      if (this.activeTimer !== null) {
        window.clearTimeout(this.activeTimer);
      }
      this.activeTimer = window.setTimeout(() => {
        this.activeTimer = null;
        this.speakRaw(text, 1.08, 1.04, this.pickVoice('female', true), false);
      }, delayMs);
      return;
    }
    this.speakRaw(text, 1.08, 1.04, this.pickVoice('female', true), true);
  }

  private speakRaw(
    text: string,
    pitch: number,
    rate: number,
    voice: SpeechSynthesisVoice | null,
    cancelPrev = true
  ): void {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (cancelPrev) {
        window.speechSynthesis.cancel();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.pitch = Math.max(0.6, Math.min(1.6, pitch));
      utter.rate = Math.max(0.8, Math.min(1.3, rate));
      utter.volume = 0.9;
      if (voice) {
        utter.voice = voice;
      }
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech errors when blocked by autoplay/iframe policies
    }
  }
}

export const voice = new VoiceEngine();
