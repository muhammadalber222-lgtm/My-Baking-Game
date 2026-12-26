// Instant Offline Realistic Spoken Voice & Dialogue Coordinator
// Prioritizes fast local natural system voices (zero cloud-TTS lag!) with distinct
// Head Chef Fafa & per-customer voice profiles, plus seamless Chef -> Customer phone conversations.

import { CustomerProfile } from './types';

export type VoiceRole = 'customer' | 'chef' | 'phone';

interface SpeechStep {
  text: string;
  pitch: number;
  rate: number;
  voice: SpeechSynthesisVoice | null;
  onStart?: () => void;
}

class VoiceEngine {
  private muted = false;
  private voices: SpeechSynthesisVoice[] = [];
  private activeTimer: number | null = null;
  private sequenceToken = 0;
  private warmedUp = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.refreshVoices();
      try {
        window.speechSynthesis.addEventListener?.('voiceschanged', () => this.refreshVoices());
      } catch {
        // Ignore on browsers that don't support addEventListener on speechSynthesis
      }
    }
  }

  private refreshVoices(): void {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length > 0) {
        this.voices = list;
      }
    } catch {
      // Ignore synthesis access errors
    }
  }

  /** Call on first user click/tap so voices are cached and speechSynthesis is awake with zero lag. */
  public unlock(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.refreshVoices();
    try {
      window.speechSynthesis.resume();
      if (!this.warmedUp) {
        this.warmedUp = true;
        // Silent 0-volume warm-up pulse wakes up Android/Chrome speech engine immediately
        const prime = new SpeechSynthesisUtterance(' ');
        prime.volume = 0;
        prime.rate = 2;
        window.speechSynthesis.speak(prime);
      }
    } catch {
      // Ignore in restricted environments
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
    this.sequenceToken++;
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

  private getRankedEnglishVoices(): SpeechSynthesisVoice[] {
    if (this.voices.length === 0) {
      this.refreshVoices();
    }
    const enVoices = this.voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
    const pool = enVoices.length > 0 ? enVoices : this.voices;

    // Strongly prefer localService voices first so speech begins instantly (<60ms)
    // without waiting 2-4 seconds for cloud TTS audio streaming!
    const naturalScore = (v: SpeechSynthesisVoice): number => {
      let score = v.localService ? 100 : 10;
      const n = v.name.toLowerCase();
      if (/natural|neural|enhanced|premium|siri/.test(n)) score += 45;
      if (/samantha|ava|allison|karen|moira|tessa|victoria|aria|jenny|daniel|alex|oliver|arthur|guy|libby|sonia/.test(n)) {
        score += 32;
      }
      if (/en-us|en_us|en-gb|en_gb/.test(v.lang.toLowerCase())) score += 12;
      if (/compact|espeak|festival|robot/.test(n)) score -= 40;
      return score;
    };

    return [...pool].sort((a, b) => naturalScore(b) - naturalScore(a));
  }

  private pickVoice(
    gender: 'female' | 'male',
    isChef: boolean,
    excludeName?: string
  ): SpeechSynthesisVoice | null {
    const ranked = this.getRankedEnglishVoices();
    if (ranked.length === 0) return null;

    const femaleHint =
      /female|samantha|ava|allison|victoria|karen|zira|aria|jenny|natasha|susan|moira|tessa|serena|sonia|libby|emma|heather|fiona|kate|claire|linda|michelle|joanna|salli|kendra/i;
    const maleHint =
      /male|daniel|alex|david|mark|guy|george|arthur|oliver|ryan|matthew|james|tom|nathan|aaron|gordon|lee|rishi|brian|christopher|eric/i;

    if (isChef) {
      const chefPick =
        ranked.find((v) => femaleHint.test(v.name) && v.localService) ||
        ranked.find((v) => femaleHint.test(v.name)) ||
        ranked[0];
      return chefPick ?? null;
    }

    const candidates = excludeName
      ? ranked.filter((v) => v.name !== excludeName)
      : ranked;
    const searchPool = candidates.length > 0 ? candidates : ranked;

    const preferredLocal = searchPool.find(
      (v) => v.localService && (gender === 'female' ? femaleHint.test(v.name) : maleHint.test(v.name))
    );
    if (preferredLocal) return preferredLocal;

    const preferredAny = searchPool.find((v) =>
      gender === 'female' ? femaleHint.test(v.name) : maleHint.test(v.name)
    );
    if (preferredAny) return preferredAny;

    return searchPool[0] ?? ranked[0] ?? null;
  }

  private getCustomerVoiceParams(
    customer: CustomerProfile,
    urgent: boolean
  ): { pitch: number; rate: number } {
    const isChild = customer.ageGroup === 'child';
    const isSenior = customer.ageGroup === 'senior';
    const isFemale = customer.gender === 'female';

    // Realistic, natural human voice range (never squeaky cartoon helium!)
    let pitch = isFemale ? 1.07 : 0.89;
    let rate = urgent ? 1.08 : 1.01;
    if (isChild) {
      pitch = 1.24;
      rate = 1.05;
    } else if (isSenior) {
      pitch = isFemale ? 0.96 : 0.82;
      rate = urgent ? 1.0 : 0.94;
    }
    return { pitch, rate };
  }

  public speakCustomer(customer: CustomerProfile, text: string, urgent = false): void {
    if (this.muted || !text) return;
    const chefVoice = this.pickVoice('female', true);
    const { pitch, rate } = this.getCustomerVoiceParams(customer, urgent);
    const customerVoice = this.pickVoice(customer.gender, false, chefVoice?.name);
    this.speakSequence([{ text, pitch, rate, voice: customerVoice }]);
  }

  public speakChef(text: string, delayMs = 0): void {
    if (this.muted || !text) return;
    const chefVoice = this.pickVoice('female', true);
    if (delayMs > 0) {
      const token = ++this.sequenceToken;
      if (this.activeTimer !== null) {
        window.clearTimeout(this.activeTimer);
      }
      this.activeTimer = window.setTimeout(() => {
        this.activeTimer = null;
        if (token !== this.sequenceToken || this.muted) return;
        this.speakSequence([{ text, pitch: 1.03, rate: 1.03, voice: chefVoice }]);
      }, delayMs);
      return;
    }
    this.speakSequence([{ text, pitch: 1.03, rate: 1.03, voice: chefVoice }]);
  }

  /**
   * Instant phone-call or shop conversation:
   * Chef Fafa greets IMMEDIATELY ("Hello, Fafa Bakery here!"), then the customer
   * responds seamlessly right when Chef finishes — zero awkward delay!
   */
  public speakChefThenCustomer(
    chefText: string,
    customer: CustomerProfile,
    customerText: string,
    urgent: boolean,
    onChefStart?: () => void,
    onCustomerStart?: () => void
  ): void {
    const token = ++this.sequenceToken;
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }

    // Even if muted, drive the dialogue banner callbacks smoothly in real time
    if (this.muted) {
      onChefStart?.();
      this.activeTimer = window.setTimeout(() => {
        this.activeTimer = null;
        if (token !== this.sequenceToken) return;
        onCustomerStart?.();
      }, 1750);
      return;
    }

    const chefVoice = this.pickVoice('female', true);
    const customerVoice = this.pickVoice(customer.gender, false, chefVoice?.name);
    const { pitch, rate } = this.getCustomerVoiceParams(customer, urgent);

    this.speakSequence([
      {
        text: chefText,
        pitch: 1.03,
        rate: 1.04,
        voice: chefVoice,
        onStart: onChefStart,
      },
      {
        text: customerText,
        pitch,
        rate,
        voice: customerVoice,
        onStart: onCustomerStart,
      },
    ]);
  }

  public speakStaff(gender: 'male' | 'female', text: string, pitchOffset = 0): void {
    if (this.muted || !text) return;
    const chefVoice = this.pickVoice('female', true);
    const staffVoice = this.pickVoice(gender, false, chefVoice?.name);
    const basePitch = gender === 'female' ? 1.05 : 0.89;
    this.speakSequence([
      {
        text,
        pitch: basePitch + pitchOffset,
        rate: 1.02,
        voice: staffVoice,
      },
    ]);
  }

  public speakChefThenStaff(
    chefText: string,
    staffGender: 'male' | 'female',
    staffText: string,
    pitchOffset = 0,
    onChefStart?: () => void,
    onStaffStart?: () => void
  ): void {
    const token = ++this.sequenceToken;
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }

    if (this.muted) {
      onChefStart?.();
      this.activeTimer = window.setTimeout(() => {
        this.activeTimer = null;
        if (token !== this.sequenceToken) return;
        onStaffStart?.();
      }, 1650);
      return;
    }

    const chefVoice = this.pickVoice('female', true);
    const staffVoice = this.pickVoice(staffGender, false, chefVoice?.name);
    const staffPitch = (staffGender === 'female' ? 1.05 : 0.89) + pitchOffset;

    this.speakSequence([
      {
        text: chefText,
        pitch: 1.03,
        rate: 1.04,
        voice: chefVoice,
        onStart: onChefStart,
      },
      {
        text: staffText,
        pitch: staffPitch,
        rate: 1.02,
        voice: staffVoice,
        onStart: onStaffStart,
      },
    ]);
  }

  private speakSequence(steps: SpeechStep[]): void {
    const token = ++this.sequenceToken;
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }

    const runStep = (idx: number) => {
      if (token !== this.sequenceToken || idx >= steps.length) return;
      const step = steps[idx];
      step.onStart?.();

      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (idx + 1 < steps.length) {
          this.activeTimer = globalThis.setTimeout(() => runStep(idx + 1), 1650) as unknown as number;
        }
        return;
      }

      try {
        const synth = window.speechSynthesis;
        if (idx === 0) {
          synth.cancel();
        }
        synth.resume();

        const utter = new SpeechSynthesisUtterance(step.text);
        utter.lang = step.voice?.lang || 'en-US';
        utter.pitch = Math.max(0.7, Math.min(1.38, step.pitch));
        utter.rate = Math.max(0.86, Math.min(1.22, step.rate));
        utter.volume = 0.96;
        if (step.voice) {
          utter.voice = step.voice;
        }

        let advanced = false;
        const advanceNext = () => {
          if (advanced || token !== this.sequenceToken) return;
          advanced = true;
          if (this.activeTimer !== null) {
            window.clearTimeout(this.activeTimer);
            this.activeTimer = null;
          }
          if (idx + 1 < steps.length) {
            // Brief natural 180ms conversational pause between Chef and Customer
            this.activeTimer = window.setTimeout(() => {
              this.activeTimer = null;
              runStep(idx + 1);
            }, 180);
          }
        };

        utter.onend = advanceNext;
        utter.onerror = advanceNext;

        // Safety timer so Android/WebView never hangs if onend fails to fire
        if (idx + 1 < steps.length) {
          const wordCount = step.text.trim().split(/\s+/).length;
          const fallbackMs = Math.max(1500, Math.min(4200, wordCount * 380 + 550));
          this.activeTimer = window.setTimeout(advanceNext, fallbackMs);
        }

        synth.speak(utter);
      } catch {
        if (idx + 1 < steps.length) {
          this.activeTimer = window.setTimeout(() => runStep(idx + 1), 1600);
        }
      }
    };

    runStep(0);
  }
}

export const voice = new VoiceEngine();
