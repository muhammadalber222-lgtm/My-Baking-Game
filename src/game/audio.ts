// Studio-Grade Cozy Patisserie Jukebox (6 Offline Songs) & Tactile Kitchen Foley Synthesizer
// 100% Offline Web Audio API — Stereo Room Reverb, Dynamics Compressor, 6 Selectable Songs, Multi-Layer Foley SFX

import { MusicTrackId } from './types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const TRACK_SEQUENCE: MusicTrackId[] = [
  'sakura_lofi',
  'parisian_morning',
  'sugar_waltz',
  'berry_swing',
  'midnight_jazz',
  'caramel_box',
];

// =============================================================================
// SONG 1: "Parisian Morning" — Sunny Café Bossa-Jazz in F Major (112 BPM)
// =============================================================================
const BOSSA_CHORDS: Array<{ bass: number; altBass: number; chord: number[]; sparkle?: number[] }> = [
  { bass: 41, altBass: 48, chord: [53, 57, 60, 64] }, // Fmaj7
  { bass: 45, altBass: 52, chord: [57, 60, 64, 67], sparkle: [79, 84] }, // Am7
  { bass: 46, altBass: 53, chord: [58, 62, 65, 69] }, // Bbmaj7
  { bass: 48, altBass: 43, chord: [55, 58, 62, 64], sparkle: [76, 79] }, // C9
  { bass: 41, altBass: 48, chord: [53, 57, 60, 64] }, // Fmaj7
  { bass: 50, altBass: 45, chord: [53, 57, 60, 62], sparkle: [81, 86] }, // Dm7
  { bass: 43, altBass: 50, chord: [55, 58, 62, 65] }, // Gm7
  { bass: 48, altBass: 55, chord: [55, 58, 62, 64], sparkle: [79, 84] }, // C9
  { bass: 46, altBass: 53, chord: [58, 62, 65, 69] }, // Bbmaj7
  { bass: 46, altBass: 53, chord: [58, 61, 65, 67], sparkle: [81, 77] }, // Bbm6
  { bass: 45, altBass: 52, chord: [57, 60, 64, 67] }, // Am7
  { bass: 50, altBass: 45, chord: [53, 57, 60, 62], sparkle: [84, 81] }, // Dm7
  { bass: 43, altBass: 50, chord: [55, 58, 62, 65] }, // Gm7
  { bass: 48, altBass: 43, chord: [55, 58, 62, 64] }, // C9
  { bass: 41, altBass: 48, chord: [53, 57, 60, 64], sparkle: [81, 84, 89] }, // Fmaj7
  { bass: 48, altBass: 43, chord: [55, 58, 60, 64] }, // C9
];

const BOSSA_MELODY: number[][] = [
  [72, 0, 74, 76, 77, 0, 76, 72],
  [76, 0, 0, 74, 72, 0, 69, 0],
  [74, 0, 76, 77, 81, 0, 77, 74],
  [76, 0, 74, 0, 72, 0, 0, 71],
  [72, 0, 74, 76, 77, 0, 79, 81],
  [84, 0, 81, 0, 77, 0, 74, 0],
  [74, 76, 77, 0, 76, 74, 72, 0],
  [72, 0, 74, 0, 76, 0, 0, 0],
  [77, 0, 79, 81, 84, 0, 81, 77],
  [79, 0, 77, 0, 73, 0, 70, 0],
  [72, 0, 76, 79, 81, 0, 79, 76],
  [74, 0, 0, 72, 69, 0, 72, 0],
  [70, 0, 74, 76, 77, 0, 76, 74],
  [76, 0, 74, 72, 74, 0, 76, 0],
  [77, 0, 0, 76, 72, 0, 69, 0],
  [72, 0, 74, 0, 76, 74, 72, 0],
];

// =============================================================================
// SONG 2: "Sugar Waltz" — Cozy Parisian 3/4 Bakery Waltz in G Major (124 BPM)
// =============================================================================
const WALTZ_CHORDS: Array<{ bass: number; chord: number[] }> = [
  { bass: 43, chord: [55, 59, 62, 66] }, // Gmaj7
  { bass: 40, chord: [55, 59, 62, 64] }, // Em7
  { bass: 45, chord: [57, 60, 64, 67] }, // Am7
  { bass: 50, chord: [57, 60, 64, 66] }, // D9
  { bass: 47, chord: [59, 62, 66, 69] }, // Bm7
  { bass: 40, chord: [55, 59, 62, 64] }, // Em7
  { bass: 45, chord: [57, 60, 64, 67] }, // Am7
  { bass: 50, chord: [57, 60, 62, 66] }, // D7
  { bass: 48, chord: [60, 64, 67, 71] }, // Cmaj7
  { bass: 48, chord: [60, 63, 67, 69] }, // Cm6
  { bass: 47, chord: [59, 62, 66, 69] }, // Bm7
  { bass: 40, chord: [56, 59, 62, 64] }, // E7
  { bass: 45, chord: [57, 60, 64, 67] }, // Am7
  { bass: 50, chord: [57, 60, 64, 66] }, // D9
  { bass: 43, chord: [55, 59, 62, 66] }, // Gmaj7
  { bass: 50, chord: [57, 60, 64, 66] }, // D9
];

const WALTZ_MELODY: number[][] = [
  [74, 0, 76, 78, 79, 0],
  [83, 0, 81, 79, 76, 0],
  [79, 0, 76, 72, 74, 0],
  [78, 0, 0, 74, 0, 0],
  [78, 0, 79, 81, 83, 0],
  [86, 0, 83, 79, 76, 0],
  [76, 79, 81, 0, 79, 76],
  [78, 0, 0, 0, 74, 0],
  [83, 0, 84, 83, 79, 0],
  [81, 0, 79, 75, 72, 0],
  [74, 0, 78, 79, 83, 0],
  [80, 0, 76, 0, 74, 0],
  [72, 0, 76, 79, 81, 0],
  [83, 0, 81, 78, 76, 0],
  [79, 0, 0, 76, 74, 0],
  [79, 0, 0, 0, 0, 0],
];

// =============================================================================
// SONG 3: "Sakura Tea Lo-Fi" — Chill Warm Tokyo Café Lo-Fi in Eb Major (88 BPM)
// 8 bars × 8 eighth-notes = 64 steps
// =============================================================================
const LOFI_CHORDS: Array<{ bass: number; chord: number[] }> = [
  { bass: 39, chord: [55, 58, 62, 65] }, // Ebmaj9
  { bass: 48, chord: [55, 58, 62, 63] }, // Cm9
  { bass: 41, chord: [53, 56, 60, 63] }, // Fm7
  { bass: 46, chord: [56, 60, 62, 65] }, // Bb13
  { bass: 44, chord: [56, 60, 63, 67] }, // Abmaj7
  { bass: 43, chord: [55, 58, 62, 65] }, // Gm7
  { bass: 41, chord: [53, 56, 60, 63] }, // Fm7
  { bass: 46, chord: [56, 58, 62, 65] }, // Bb9sus4
];

const LOFI_MELODY: number[][] = [
  [74, 0, 75, 0, 79, 0, 77, 75],
  [74, 0, 70, 0, 0, 72, 74, 0],
  [75, 0, 72, 0, 70, 0, 68, 70],
  [74, 0, 0, 72, 70, 0, 0, 0],
  [79, 0, 77, 75, 74, 0, 75, 0],
  [77, 0, 74, 0, 70, 0, 72, 74],
  [75, 0, 77, 79, 77, 0, 75, 72],
  [74, 0, 75, 0, 70, 0, 0, 0],
];

// =============================================================================
// SONG 4: "Berry Pop Swing" — Upbeat Kitchen Marimba Groove in C Major (128 BPM)
// 8 bars × 8 eighth-notes = 64 steps
// =============================================================================
const SWING_CHORDS: Array<{ bass: number; altBass: number; chord: number[] }> = [
  { bass: 48, altBass: 43, chord: [60, 64, 67, 71] }, // Cmaj7
  { bass: 45, altBass: 52, chord: [57, 60, 64, 67] }, // Am7
  { bass: 41, altBass: 48, chord: [57, 60, 64, 65] }, // Fmaj7
  { bass: 43, altBass: 50, chord: [59, 62, 65, 67] }, // G7
  { bass: 40, altBass: 47, chord: [59, 62, 64, 67] }, // Em7
  { bass: 45, altBass: 52, chord: [57, 61, 64, 67] }, // A7
  { bass: 50, altBass: 45, chord: [57, 60, 62, 65] }, // Dm7
  { bass: 43, altBass: 50, chord: [59, 62, 65, 69] }, // G9
];

const SWING_MELODY: number[][] = [
  [76, 79, 0, 84, 0, 83, 79, 0],
  [81, 0, 79, 76, 72, 0, 74, 76],
  [77, 0, 81, 0, 84, 81, 79, 77],
  [79, 0, 76, 74, 0, 72, 74, 0],
  [76, 79, 83, 0, 84, 0, 83, 79],
  [81, 0, 79, 76, 73, 0, 76, 0],
  [74, 77, 81, 0, 79, 77, 74, 72],
  [74, 0, 79, 0, 83, 0, 79, 0],
];

// =============================================================================
// SONG 5: "Midnight Cocoa Jazz" — Smooth Lounge Jazz in C/Dm (94 BPM)
// 8 bars × 8 eighth-notes = 64 steps
// =============================================================================
const JAZZ_CHORDS: Array<{ walk: number[]; chord: number[] }> = [
  { walk: [50, 53, 55, 57], chord: [60, 64, 65, 69] }, // Dm9
  { walk: [43, 47, 50, 52], chord: [59, 64, 65, 69] }, // G13
  { walk: [48, 52, 55, 54], chord: [59, 62, 64, 67] }, // Cmaj9
  { walk: [45, 49, 52, 51], chord: [58, 61, 64, 67] }, // A7b9
  { walk: [50, 53, 57, 55], chord: [60, 64, 65, 69] }, // Dm9
  { walk: [44, 48, 51, 50], chord: [58, 60, 63, 68] }, // Ab7 (tritone sub!)
  { walk: [43, 47, 50, 49], chord: [59, 62, 65, 69] }, // G9
  { walk: [48, 47, 45, 43], chord: [59, 62, 64, 67] }, // Cmaj9
];

const JAZZ_MELODY: number[][] = [
  [0, 72, 74, 76, 77, 0, 76, 72],
  [74, 0, 0, 71, 69, 0, 67, 0],
  [0, 71, 74, 76, 79, 0, 76, 74],
  [73, 0, 70, 0, 69, 0, 0, 0],
  [77, 0, 76, 74, 72, 0, 74, 76],
  [75, 0, 72, 0, 68, 0, 72, 0],
  [74, 0, 76, 79, 81, 0, 79, 76],
  [74, 0, 72, 0, 0, 0, 0, 0],
];

// =============================================================================
// SONG 6: "Caramel Music Box" — Sparkling Celesta & Guitar in A Major (102 BPM)
// 8 bars × 6 eighth-notes = 48 steps (gentle 6/8 lullaby)
// =============================================================================
const BOX_CHORDS: Array<{ bass: number; arp: number[] }> = [
  { bass: 45, arp: [57, 61, 64, 68, 64, 61] }, // Amaj7
  { bass: 42, arp: [57, 61, 64, 66, 64, 61] }, // F#m7
  { bass: 50, arp: [57, 62, 66, 69, 66, 62] }, // Dmaj7
  { bass: 40, arp: [56, 59, 64, 68, 64, 59] }, // E6
  { bass: 49, arp: [61, 64, 68, 71, 68, 64] }, // C#m7
  { bass: 42, arp: [57, 61, 66, 69, 66, 61] }, // F#m7
  { bass: 47, arp: [59, 62, 66, 69, 66, 62] }, // Bm7
  { bass: 40, arp: [56, 59, 62, 64, 62, 59] }, // E7
];

const BOX_MELODY: number[][] = [
  [81, 0, 80, 76, 0, 73],
  [76, 0, 78, 73, 0, 0],
  [78, 0, 81, 85, 0, 81],
  [80, 0, 0, 76, 0, 0],
  [83, 0, 85, 83, 80, 76],
  [78, 0, 81, 76, 0, 73],
  [74, 0, 78, 81, 0, 78],
  [80, 0, 76, 73, 0, 0],
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private granularSugarBuffer: AudioBuffer | null = null;
  private shellCrackleBuffer: AudioBuffer | null = null;
  private liquidPourBuffer: AudioBuffer | null = null;
  private paperCrinkleBuffer: AudioBuffer | null = null;
  private reverbNode: ConvolverNode | null = null;
  private musicBus: GainNode | null = null;
  private musicReverbGain: GainNode | null = null;
  private musicMasterGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;

  private muted = false;
  private musicMuted = false;

  // Jukebox & scheduler
  private musicPlaying = false;
  private schedulerId: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;
  private currentTrack: MusicTrackId = 'sakura_lofi';
  private autoCycle = false;
  private trackLoopsCompleted = 0;
  private onTrackAutoAdvance: ((nextTrack: MusicTrackId) => void) | null = null;

  // SFX rate limiters & state
  private lastWhiskTime = 0;
  private lastPipeTime = 0;
  private lastPourTime = 0;
  private whiskStrokeIndex = 0;
  private pourStrokeIndex = 0;
  private tickToggle = false;

  // Continuous realistic convection oven fan & thermal hum
  private ovenHumGain: GainNode | null = null;
  private ovenHumFilter: BiquadFilterNode | null = null;
  private ovenHumNoise: AudioBufferSourceNode | null = null;
  private ovenHumMotor: OscillatorNode | null = null;
  private ovenHumStopTimer: number | null = null;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx || !this.musicMasterGain) return;
        const now = this.ctx.currentTime;
        if (document.hidden) {
          this.musicMasterGain.gain.cancelScheduledValues(now);
          this.musicMasterGain.gain.setTargetAtTime(0.0001, now, 0.08);
          if (this.ovenHumGain) {
            this.ovenHumGain.gain.cancelScheduledValues(now);
            this.ovenHumGain.gain.setTargetAtTime(0.0001, now, 0.08);
          }
        } else if (this.musicPlaying && !this.musicMuted && !this.muted) {
          this.musicMasterGain.gain.cancelScheduledValues(now);
          this.musicMasterGain.gain.setTargetAtTime(0.32, now, 0.28);
        }
      });
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.setOvenHum(0, true);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    if (muted) {
      this.stopMusic();
    } else if (this.ctx) {
      this.startMusic();
    }
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public setTrack(trackId: MusicTrackId, startImmediately = true): void {
    if (this.currentTrack !== trackId) {
      this.currentTrack = trackId;
      this.currentStep = 0;
      this.trackLoopsCompleted = 0;
      if (this.ctx && this.musicPlaying) {
        this.nextStepTime = this.ctx.currentTime + 0.05;
      }
    }
    if (startImmediately && !this.musicMuted && !this.muted) {
      this.unlock();
      this.startMusic();
    }
  }

  public getTrack(): MusicTrackId {
    return this.currentTrack;
  }

  public setAutoCycle(enabled: boolean): void {
    this.autoCycle = enabled;
    this.trackLoopsCompleted = 0;
  }

  public setOnTrackAutoAdvance(cb: ((nextTrack: MusicTrackId) => void) | null): void {
    this.onTrackAutoAdvance = cb;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.createNoiseBuffer();
        this.setupAudioGraph();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicMuted && !this.musicPlaying && this.ctx) {
      this.startMusic();
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len2s = Math.floor(sr * 2.0);

    // 1. White noise (crisp transients & air)
    const whiteBuf = this.ctx.createBuffer(1, len2s, sr);
    const white = whiteBuf.getChannelData(0);
    for (let i = 0; i < len2s; i++) {
      white[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = whiteBuf;

    // 2. Pink noise (Paul Kellet -3dB/oct — natural liquid splash, paper rustle, flour billow)
    const pinkBuf = this.ctx.createBuffer(1, len2s, sr);
    const pink = pinkBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len2s; i++) {
      const w = white[i];
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pink[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.14;
      b6 = w * 0.115926;
    }
    this.pinkNoiseBuffer = pinkBuf;

    // 3. Brown noise (soft heavy powder mounds, muffled batter body, velvety cream)
    const brownBuf = this.ctx.createBuffer(1, len2s, sr);
    const brown = brownBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len2s; i++) {
      lastOut = (lastOut + 0.028 * white[i]) / 1.028;
      brown[i] = Math.max(-1, Math.min(1, lastOut * 3.4));
    }
    this.brownNoiseBuffer = brownBuf;

    // 4. Physical Granular Sugar Buffer (~2,400 ultra-crisp 1-3ms dry crystal micro-impacts per second!)
    const sugarLen = Math.floor(sr * 1.5);
    const sugarBuf = this.ctx.createBuffer(1, sugarLen, sr);
    const sugar = sugarBuf.getChannelData(0);
    const grainCount = Math.floor(2450 * 1.5);
    for (let g = 0; g < grainCount; g++) {
      const pos = Math.floor(Math.random() * (sugarLen - 40));
      // Power distribution: mostly tiny fine sugar grains with occasional bigger crystal ticks
      const amp = Math.pow(Math.random(), 2.6) * (Math.random() < 0.5 ? 1 : -1) * 1.25;
      const decaySamples = 3 + Math.floor(Math.random() * 11);
      // High crystalline ringing frequencies (4.5kHz - 12kHz at 44.1/48kHz)
      const ringFreq = 0.28 + Math.random() * 0.52;
      for (let k = 0; k < decaySamples && pos + k < sugarLen; k++) {
        const env = Math.exp((-k / decaySamples) * 4.2);
        sugar[pos + k] += amp * env * Math.cos(k * ringFreq * Math.PI);
      }
    }
    for (let i = 0; i < sugarLen; i++) {
      sugar[i] = Math.tanh(sugar[i] * 1.3);
    }
    this.granularSugarBuffer = sugarBuf;

    // 5. Brittle Calcium-Carbonate Eggshell Fracture Buffer (irregular snapping micro-cracks)
    const shellLen = Math.floor(sr * 0.65);
    const shellBuf = this.ctx.createBuffer(1, shellLen, sr);
    const shell = shellBuf.getChannelData(0);
    const crackClusters = 42;
    for (let c = 0; c < crackClusters; c++) {
      const basePos = Math.floor(Math.random() * (shellLen - 180));
      const subCracks = 2 + Math.floor(Math.random() * 4);
      for (let s = 0; s < subCracks; s++) {
        const pos = basePos + Math.floor(Math.random() * 90);
        const amp = (0.35 + Math.random() * 0.65) * (Math.random() < 0.5 ? 1 : -1);
        const lenS = 14 + Math.floor(Math.random() * 48);
        const f1 = 0.22 + Math.random() * 0.34;
        const f2 = 0.48 + Math.random() * 0.42;
        for (let k = 0; k < lenS && pos + k < shellLen; k++) {
          const env = Math.exp((-k / lenS) * 4.8);
          const raw =
            (Math.sin(k * f1 * Math.PI) * 0.6 +
              Math.sin(k * f2 * Math.PI) * 0.4 +
              (Math.random() * 2 - 1) * 0.35) *
            amp *
            env;
          shell[pos + k] += raw;
        }
      }
    }
    for (let i = 0; i < shellLen; i++) {
      shell[i] = Math.tanh(shell[i] * 1.25);
    }
    this.shellCrackleBuffer = shellBuf;

    // 6. Physical Liquid Pour & Minnaert Bubble Buffer (720 overlapping rising-chirp water/milk bubbles!)
    // Real pouring milk/water is a dense cloud of tiny cavity bubbles rising in pitch as they pinch off
    const liqLen = Math.floor(sr * 1.8);
    const liqBuf = this.ctx.createBuffer(1, liqLen, sr);
    const liq = liqBuf.getChannelData(0);
    const bubbleCount = 720;
    for (let b = 0; b < bubbleCount; b++) {
      const pos = Math.floor(Math.random() * (liqLen - Math.floor(sr * 0.05)));
      // Natural bubble radius distribution: many tiny high bubbles, fewer larger lower glug bubbles
      const rRoll = Math.random();
      const f0 =
        rRoll < 0.14
          ? 320 + Math.random() * 260 // larger hollow splash bubbles
          : rRoll < 0.52
          ? 620 + Math.random() * 780 // mid pouring stream bubbles
          : 1450 + Math.random() * 1950; // sparkling froth micro-bubbles
      const durSec = 0.008 + (420 / f0) * 0.016;
      const durSamples = Math.min(Math.floor(sr * 0.045), Math.max(24, Math.floor(durSec * sr)));
      const amp = (0.12 + Math.pow(Math.random(), 1.8) * 0.42) * (f0 < 600 ? 1.15 : 0.72);
      const chirp = 0.26 + Math.random() * 0.34; // Minnaert upward frequency rise!
      let phase = 0;
      for (let k = 0; k < durSamples && pos + k < liqLen; k++) {
        const u = k / durSamples;
        const instFreq = f0 * (1 + chirp * u);
        phase += (2 * Math.PI * instFreq) / sr;
        // Fast rounded attack (no digital click) + smooth exponential ringout
        const attack = Math.min(1, k / Math.max(4, durSamples * 0.12));
        const env = attack * Math.exp(-u * 4.6);
        liq[pos + k] += Math.sin(phase) * amp * env;
      }
    }
    for (let i = 0; i < liqLen; i++) {
      liq[i] = Math.tanh(liq[i] * 0.92);
    }
    this.liquidPourBuffer = liqBuf;

    // 7. Physical Kraft & Wax Paper Crinkle Buffer (irregular brittle dry paper snaps for flour bag & butter wrap)
    const papLen = Math.floor(sr * 1.0);
    const papBuf = this.ctx.createBuffer(1, papLen, sr);
    const pap = papBuf.getChannelData(0);
    const foldCount = 150;
    for (let f = 0; f < foldCount; f++) {
      const pos = Math.floor(Math.random() * (papLen - 160));
      const amp = Math.pow(Math.random(), 1.6) * (Math.random() < 0.5 ? 1 : -1) * 0.95;
      const lenS = 10 + Math.floor(Math.random() * 55);
      let lp = 0;
      for (let k = 0; k < lenS && pos + k < papLen; k++) {
        const w = Math.random() * 2 - 1;
        lp = lp * 0.35 + w * 0.65;
        const env = Math.exp((-k / lenS) * 4.0);
        pap[pos + k] += lp * amp * env;
      }
    }
    for (let i = 0; i < papLen; i++) {
      pap[i] = Math.tanh(pap[i] * 1.25);
    }
    this.paperCrinkleBuffer = papBuf;
  }

  private createWarmRoomImpulse(seconds = 1.35): AudioBuffer | null {
    if (!this.ctx) return null;
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const impulse = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const channel = impulse.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.7);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.68 + white * 0.32;
        channel[i] = lp * env * 0.55;
      }
    }
    return impulse;
  }

  private setupAudioGraph(): void {
    if (!this.ctx) return;

    const masterComp = this.ctx.createDynamicsCompressor();
    masterComp.threshold.value = -14;
    masterComp.knee.value = 18;
    masterComp.ratio.value = 3.2;
    masterComp.attack.value = 0.008;
    masterComp.release.value = 0.16;
    masterComp.connect(this.ctx.destination);

    this.reverbNode = this.ctx.createConvolver();
    const ir = this.createWarmRoomImpulse(1.35);
    if (ir) this.reverbNode.buffer = ir;

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 1.0;

    const musicWarmEQ = this.ctx.createBiquadFilter();
    musicWarmEQ.type = 'lowpass';
    musicWarmEQ.frequency.value = 4600;
    musicWarmEQ.Q.value = 0.5;

    this.musicMasterGain = this.ctx.createGain();
    this.musicMasterGain.gain.value = 0.0001;

    this.musicReverbGain = this.ctx.createGain();
    this.musicReverbGain.gain.value = 0.34;

    this.musicBus.connect(musicWarmEQ);
    musicWarmEQ.connect(this.musicMasterGain);
    musicWarmEQ.connect(this.reverbNode);
    this.reverbNode.connect(this.musicReverbGain);
    this.musicReverbGain.connect(this.musicMasterGain);
    this.musicMasterGain.connect(masterComp);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = 0.95;
    const sfxReverbSend = this.ctx.createGain();
    sfxReverbSend.gain.value = 0.14;
    this.sfxBus.connect(masterComp);
    this.sfxBus.connect(this.reverbNode);
    this.reverbNode.connect(sfxReverbSend);
    sfxReverbSend.connect(masterComp);
  }

  private connectPanned(node: AudioNode, pan: number, target: AudioNode): void {
    if (!this.ctx) return;
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      node.connect(panner).connect(target);
    } else {
      node.connect(target);
    }
  }

  public startMusic(): void {
    if (this.musicMuted || !this.ctx || !this.musicMasterGain) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    this.musicMasterGain.gain.cancelScheduledValues(now);
    this.musicMasterGain.gain.setTargetAtTime(0.32, now, 0.35);

    if (this.musicPlaying) return;
    this.musicPlaying = true;
    this.nextStepTime = now + 0.06;
    this.schedulerId = window.setInterval(() => this.scheduleMusic(), 70);
  }

  public stopMusic(): void {
    this.musicPlaying = false;
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.ctx && this.musicMasterGain) {
      const now = this.ctx.currentTime;
      this.musicMasterGain.gain.cancelScheduledValues(now);
      this.musicMasterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    }
  }

  private getTrackMeta(track: MusicTrackId): { bpm: number; totalSteps: number; swing: number } {
    switch (track) {
      case 'sakura_lofi':
        return { bpm: 88, totalSteps: 64, swing: 0.12 };
      case 'parisian_morning':
        return { bpm: 112, totalSteps: 128, swing: 0.09 };
      case 'sugar_waltz':
        return { bpm: 124, totalSteps: 96, swing: 0 };
      case 'berry_swing':
        return { bpm: 128, totalSteps: 64, swing: 0.14 };
      case 'midnight_jazz':
        return { bpm: 94, totalSteps: 64, swing: 0.18 };
      case 'caramel_box':
        return { bpm: 102, totalSteps: 48, swing: 0 };
    }
  }

  private scheduleMusic(): void {
    if (!this.ctx || !this.musicPlaying || this.musicMuted) return;
    const lookahead = 0.22;

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const meta = this.getTrackMeta(this.currentTrack);
      const eighthSec = 60 / meta.bpm / 2;
      const isOffBeat = this.currentStep % 2 === 1;
      const playTime = this.nextStepTime + (isOffBeat ? eighthSec * meta.swing : 0);

      switch (this.currentTrack) {
        case 'parisian_morning':
          this.triggerBossaStep(this.currentStep, playTime, eighthSec);
          break;
        case 'sugar_waltz':
          this.triggerWaltzStep(this.currentStep, playTime, eighthSec);
          break;
        case 'sakura_lofi':
          this.triggerLofiStep(this.currentStep, playTime, eighthSec);
          break;
        case 'berry_swing':
          this.triggerSwingStep(this.currentStep, playTime, eighthSec);
          break;
        case 'midnight_jazz':
          this.triggerJazzStep(this.currentStep, playTime, eighthSec);
          break;
        case 'caramel_box':
          this.triggerMusicBoxStep(this.currentStep, playTime, eighthSec);
          break;
      }

      this.currentStep++;
      if (this.currentStep >= meta.totalSteps) {
        this.currentStep = 0;
        this.trackLoopsCompleted++;
        // When Auto-Cycle is ON, smoothly transition to the next song after 2 loops (~35-55s)
        const loopsBeforeSwitch = meta.totalSteps >= 96 ? 1 : 2;
        if (this.autoCycle && this.trackLoopsCompleted >= loopsBeforeSwitch) {
          this.trackLoopsCompleted = 0;
          const idx = TRACK_SEQUENCE.indexOf(this.currentTrack);
          const next = TRACK_SEQUENCE[(idx + 1) % TRACK_SEQUENCE.length];
          this.currentTrack = next;
          if (this.onTrackAutoAdvance) {
            this.onTrackAutoAdvance(next);
          }
        }
      }
      this.nextStepTime += eighthSec;
    }
  }

  private triggerBossaStep(step: number, time: number, eighthSec: number): void {
    const barIdx = Math.floor(step / 8);
    const beatStep = step % 8;
    const harmony = BOSSA_CHORDS[barIdx];
    const melodyNote = BOSSA_MELODY[barIdx][beatStep];

    if (beatStep === 0 || beatStep === 3 || beatStep === 4) {
      const bassMidi = beatStep === 4 ? harmony.altBass : harmony.bass;
      this.playUprightBass(midiToFreq(bassMidi), time, beatStep === 0 ? eighthSec * 2.5 : eighthSec * 1.6);
    }

    if (beatStep === 0 || beatStep === 3 || beatStep === 6) {
      const vel = beatStep === 0 ? 0.13 : 0.095;
      harmony.chord.forEach((midi, idx) => {
        this.playNylonGuitarNote(midiToFreq(midi), time + idx * 0.018, eighthSec * 2.1, vel, 0.26);
      });
    }

    if (melodyNote > 0) {
      let sustainSteps = 1.6;
      if (beatStep < 7 && BOSSA_MELODY[barIdx][beatStep + 1] === 0) sustainSteps = 2.6;
      this.playMusetteLead(midiToFreq(melodyNote), time, eighthSec * sustainSteps, 0.21, -0.15);
    }

    if (harmony.sparkle && (beatStep === 5 || beatStep === 6)) {
      const sNote = harmony.sparkle[beatStep - 5];
      if (sNote) {
        this.playGlockenspiel(midiToFreq(sNote), time, 0.55, 0.075, beatStep === 5 ? 0.36 : -0.32);
      }
    }

    if (beatStep === 0 || beatStep === 3) {
      this.playWarmKick(time, beatStep === 0 ? 0.18 : 0.1);
    }
    if (beatStep === 2 || beatStep === 5) {
      this.playWoodClave(time, 0.065);
    }
    this.playSilkyShaker(time, beatStep % 2 === 1 ? 0.042 : 0.018);
  }

  private triggerWaltzStep(step: number, time: number, eighthSec: number): void {
    const barIdx = Math.floor(step / 6);
    const beatStep = step % 6;
    const harmony = WALTZ_CHORDS[barIdx];
    const melodyNote = WALTZ_MELODY[barIdx][beatStep];

    if (beatStep === 0) {
      this.playUprightBass(midiToFreq(harmony.bass), time, eighthSec * 2.4);
      this.playWarmKick(time, 0.14);
    }

    if (beatStep === 2 || beatStep === 4) {
      harmony.chord.forEach((midi, idx) => {
        this.playNylonGuitarNote(
          midiToFreq(midi),
          time + idx * 0.014,
          eighthSec * 1.5,
          beatStep === 2 ? 0.11 : 0.085,
          0.24
        );
      });
      this.playSilkyShaker(time, 0.035);
    }

    if (beatStep === 1 || beatStep === 3 || beatStep === 5) {
      const arpNote = harmony.chord[(beatStep >> 1) % harmony.chord.length] + 12;
      this.playGlockenspiel(midiToFreq(arpNote), time, 0.45, 0.045, beatStep === 3 ? -0.32 : 0.32);
    }

    if (melodyNote > 0) {
      let sustainSteps = 1.8;
      if (beatStep < 5 && WALTZ_MELODY[barIdx][beatStep + 1] === 0) sustainSteps = 3.2;
      this.playMusetteLead(midiToFreq(melodyNote), time, eighthSec * sustainSteps, 0.22, -0.14);
    }
  }

  private triggerLofiStep(step: number, time: number, eighthSec: number): void {
    const barIdx = Math.floor(step / 8);
    const beatStep = step % 8;
    const harmony = LOFI_CHORDS[barIdx];
    const melodyNote = LOFI_MELODY[barIdx][beatStep];

    // Warm deep sub-bass on beat 1 and syncopated 3-and
    if (beatStep === 0 || beatStep === 5) {
      this.playUprightBass(midiToFreq(harmony.bass), time, eighthSec * 3.1);
    }

    // Lush electric Rhodes chords strummed softly on beat 1 & beat 3-and
    if (beatStep === 0 || beatStep === 4) {
      const vol = beatStep === 0 ? 0.115 : 0.068;
      harmony.chord.forEach((midi, idx) => {
        this.playRhodesNote(midiToFreq(midi), time + idx * 0.022, eighthSec * 3.8, vol, -0.22 + idx * 0.15);
      });
    }

    // Airy Tokyo café flute / kalimba lead
    if (melodyNote > 0) {
      let sustain = 1.9;
      if (beatStep < 7 && LOFI_MELODY[barIdx][beatStep + 1] === 0) sustain = 3.1;
      this.playRhodesNote(midiToFreq(melodyNote), time, eighthSec * sustain, 0.18, 0.12);
      if (beatStep === 0 || beatStep === 4) {
        this.playGlockenspiel(midiToFreq(melodyNote + 12), time, 0.42, 0.036, -0.28);
      }
    }

    // Classic chill lo-fi boom-bap groove
    if (beatStep === 0 || beatStep === 5) {
      this.playWarmKick(time, beatStep === 0 ? 0.2 : 0.12);
    }
    if (beatStep === 2 || beatStep === 6) {
      this.playBrushedSnare(time, 0.078);
    }
    this.playSilkyShaker(time, beatStep % 2 === 0 ? 0.028 : 0.015);
  }

  private triggerSwingStep(step: number, time: number, eighthSec: number): void {
    const barIdx = Math.floor(step / 8);
    const beatStep = step % 8;
    const harmony = SWING_CHORDS[barIdx];
    const melodyNote = SWING_MELODY[barIdx][beatStep];

    if (beatStep === 0 || beatStep === 4) {
      const b = beatStep === 0 ? harmony.bass : harmony.altBass;
      this.playUprightBass(midiToFreq(b), time, eighthSec * 1.9);
      this.playWarmKick(time, 0.16);
    }
    if (beatStep === 2 || beatStep === 6) {
      harmony.chord.forEach((midi, idx) => {
        this.playNylonGuitarNote(midiToFreq(midi), time + idx * 0.01, eighthSec * 1.1, 0.095, 0.26);
      });
      this.playWoodClave(time, 0.08);
    }
    if (melodyNote > 0) {
      this.playMarimbaNote(midiToFreq(melodyNote), time, eighthSec * 1.7, 0.24, -0.14);
      if (beatStep === 0) {
        this.playGlockenspiel(midiToFreq(melodyNote + 12), time, 0.35, 0.045, 0.3);
      }
    }
    this.playSilkyShaker(time, beatStep % 2 === 1 ? 0.045 : 0.02);
  }

  private triggerJazzStep(step: number, time: number, eighthSec: number): void {
    const barIdx = Math.floor(step / 8);
    const beatStep = step % 8;
    const harmony = JAZZ_CHORDS[barIdx];
    const melodyNote = JAZZ_MELODY[barIdx][beatStep];

    // Smooth walking upright bass on every quarter beat (0, 2, 4, 6)
    if (beatStep % 2 === 0) {
      const walkNote = harmony.walk[(beatStep / 2) % 4];
      this.playUprightBass(midiToFreq(walkNote), time, eighthSec * 1.9);
    }

    // Jazz piano comping syncopated on 1 and 2-and
    if (beatStep === 0 || beatStep === 3) {
      harmony.chord.forEach((midi, idx) => {
        this.playRhodesNote(midiToFreq(midi), time + idx * 0.016, eighthSec * 2.6, 0.095, 0.24);
      });
    }

    // Velvety midnight lead
    if (melodyNote > 0) {
      let sustain = 2.0;
      if (beatStep < 7 && JAZZ_MELODY[barIdx][beatStep + 1] === 0) sustain = 3.2;
      this.playMusetteLead(midiToFreq(melodyNote), time, eighthSec * sustain, 0.19, -0.18);
    }

    // Swung jazz ride / brushed snare
    if (beatStep === 2 || beatStep === 6) {
      this.playBrushedSnare(time, 0.062);
    }
    if (beatStep === 0 || beatStep === 2 || beatStep === 3 || beatStep === 4 || beatStep === 6 || beatStep === 7) {
      this.playSilkyShaker(time, beatStep % 2 === 0 ? 0.036 : 0.024);
    }
  }

  private triggerMusicBoxStep(step: number, time: number, eighthSec: number): void {
    const barIdx = Math.floor(step / 6);
    const beatStep = step % 6;
    const harmony = BOX_CHORDS[barIdx];
    const melodyNote = BOX_MELODY[barIdx][beatStep];

    if (beatStep === 0) {
      this.playUprightBass(midiToFreq(harmony.bass), time, eighthSec * 4.2);
    }

    // Continuous delicate acoustic guitar arpeggio in 6/8
    const arpMidi = harmony.arp[beatStep];
    this.playNylonGuitarNote(midiToFreq(arpMidi), time, eighthSec * 2.2, 0.095, beatStep % 2 === 0 ? -0.22 : 0.22);

    // Sparkling celesta music box melody
    if (melodyNote > 0) {
      this.playGlockenspiel(midiToFreq(melodyNote), time, eighthSec * 3.8, 0.16, 0.08);
      this.playRhodesNote(midiToFreq(melodyNote - 12), time, eighthSec * 3.0, 0.07, -0.14);
    }
  }

  // --- Organic Acoustic Instruments ---

  private playUprightBass(freq: number, time: number, dur: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, time);
    filter.frequency.exponentialRampToValueAtTime(190, time + 0.14);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.32, time + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    this.connectPanned(gain, 0, this.musicBus);

    osc.start(time);
    sub.start(time);
    osc.stop(time + dur + 0.03);
    sub.stop(time + dur + 0.03);
  }

  private playNylonGuitarNote(freq: number, time: number, dur: number, vol: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2500, time);
    filter.frequency.exponentialRampToValueAtTime(620, time + 0.18);
    filter.Q.value = 1.2;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(filter).connect(gain);
    this.connectPanned(gain, pan, this.musicBus);

    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playRhodesNote(freq: number, time: number, dur: number, vol: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const body = this.ctx.createOscillator();
    const tine = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const tineGain = this.ctx.createGain();

    body.type = 'sine';
    body.frequency.setValueAtTime(freq, time);
    tine.type = 'triangle';
    tine.frequency.setValueAtTime(freq * 2, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    tineGain.gain.setValueAtTime(0.0001, time);
    tineGain.gain.linearRampToValueAtTime(vol * 0.24, time + 0.006);
    tineGain.gain.exponentialRampToValueAtTime(0.0005, time + Math.min(0.22, dur * 0.4));

    body.connect(gain);
    tine.connect(tineGain);
    this.connectPanned(gain, pan, this.musicBus);
    this.connectPanned(tineGain, pan, this.musicBus);

    body.start(time);
    tine.start(time);
    body.stop(time + dur + 0.03);
    tine.stop(time + Math.min(0.25, dur * 0.45) + 0.02);
  }

  private playMarimbaNote(freq: number, time: number, dur: number, vol: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const fund = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const hGain = this.ctx.createGain();

    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, time);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 4, time); // Woody rosewood marimba 4th harmonic

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + Math.min(0.42, dur));

    hGain.gain.setValueAtTime(0.0001, time);
    hGain.gain.linearRampToValueAtTime(vol * 0.26, time + 0.003);
    hGain.gain.exponentialRampToValueAtTime(0.0005, time + 0.055);

    fund.connect(gain);
    harm.connect(hGain);
    this.connectPanned(gain, pan, this.musicBus);
    this.connectPanned(hGain, pan, this.musicBus);

    fund.start(time);
    harm.start(time);
    fund.stop(time + Math.min(0.45, dur) + 0.02);
    harm.stop(time + 0.065);
  }

  private playMusetteLead(freq: number, time: number, dur: number, vol: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscA.type = 'triangle';
    oscB.type = 'sine';
    oscA.frequency.setValueAtTime(freq, time);
    oscB.frequency.setValueAtTime(freq, time);
    oscA.detune.setValueAtTime(-4.5, time);
    oscB.detune.setValueAtTime(4.5, time);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.1, time);
    lfoGain.gain.setValueAtTime(5.5, time);
    lfo.connect(lfoGain);
    lfoGain.connect(oscA.detune);
    lfoGain.connect(oscB.detune);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, time);
    filter.frequency.exponentialRampToValueAtTime(1150, time + dur);
    filter.Q.value = 1.1;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.028);
    gain.gain.setTargetAtTime(vol * 0.65, time + 0.06, 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    this.connectPanned(gain, pan, this.musicBus);

    oscA.start(time);
    oscB.start(time);
    lfo.start(time);
    oscA.stop(time + dur + 0.04);
    oscB.stop(time + dur + 0.04);
    lfo.stop(time + dur + 0.04);
  }

  private playGlockenspiel(freq: number, time: number, dur: number, vol: number, pan: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const oGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2.756, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0006, time + dur);

    oGain.gain.setValueAtTime(0.0001, time);
    oGain.gain.linearRampToValueAtTime(vol * 0.22, time + 0.004);
    oGain.gain.exponentialRampToValueAtTime(0.0006, time + dur * 0.35);

    osc.connect(gain);
    overtone.connect(oGain);
    this.connectPanned(gain, pan, this.musicBus);
    this.connectPanned(oGain, pan, this.musicBus);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.02);
    overtone.stop(time + dur * 0.4 + 0.02);
  }

  private playWarmKick(time: number, vol: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.085);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
    osc.connect(gain).connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.14);
  }

  private playBrushedSnare(time: number, vol: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.musicBus) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, time);
    bp.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.12);
    src.connect(bp).connect(gain);
    this.connectPanned(gain, 0.14, this.musicBus);
    src.start(time);
    src.stop(time + 0.13);
  }

  private playWoodClave(time: number, vol: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1120, time);
    osc.frequency.exponentialRampToValueAtTime(980, time + 0.035);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.045);
    this.connectPanned(gain, 0.18, this.musicBus);
    osc.connect(gain);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  private playSilkyShaker(time: number, vol: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.musicBus) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(6800, time);
    bp.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0006, time + 0.058);
    src.connect(bp).connect(gain);
    this.connectPanned(gain, -0.22, this.musicBus);
    src.start(time);
    src.stop(time + 0.065);
  }

  // ===========================================================================
  // REALISTIC MULTI-LAYER KITCHEN FOLEY SOUND EFFECTS
  // ===========================================================================
  private readySfx(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted) return null;
    this.unlock();
    if (!this.ctx || !this.sfxBus) return null;
    return { ctx: this.ctx, out: this.sfxBus };
  }

  public playClick(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Warm wooden spoon / marimba UI tap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // Subtle hollow ceramic mixing-bowl cavity resonance excited when ingredients land inside
  private triggerCeramicBowlTap(
    ctx: AudioContext,
    out: AudioNode,
    time: number,
    strength = 0.14,
    bright = false
  ): void {
    // Low ceramic hollow cavity mode (~410Hz) + glazed rim modal overtone (~1940Hz)
    const freqs = bright ? [425, 1940, 3420] : [385, 1480];
    const decays = bright ? [0.055, 0.032, 0.018] : [0.06, 0.025];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 18, time);
      const peak = strength * (idx === 0 ? 1 : idx === 1 ? 0.48 : 0.25);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(peak, time + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0005, time + decays[idx]);
      osc.connect(g).connect(out);
      osc.start(time);
      osc.stop(time + decays[idx] + 0.01);
    });
  }

  public playPickup(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Soft realistic tactile lift off marble counter (no artificial beep)
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);
    src.connect(bp).connect(g).connect(out);
    src.start(now, Math.random() * 0.8, 0.07);
    src.stop(now + 0.065);
  }

  public playEggCrack(): void {
    const s = this.readySfx();
    if (!s || !this.shellCrackleBuffer || !this.pinkNoiseBuffer || !this.brownNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Crisp porcelain bowl-rim knock (real fixed modal click — zero laser pitch sweep!)
    this.triggerCeramicBowlTap(ctx, out, now, 0.22, true);
    const knock = ctx.createBufferSource();
    knock.buffer = this.pinkNoiseBuffer;
    const kBp = ctx.createBiquadFilter();
    kBp.type = 'bandpass';
    kBp.frequency.setValueAtTime(2950, now);
    kBp.Q.value = 3.2;
    const kG = ctx.createGain();
    kG.gain.setValueAtTime(0.36, now);
    kG.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    knock.connect(kBp).connect(kG).connect(out);
    knock.start(now, Math.random() * 0.9, 0.03);
    knock.stop(now + 0.028);

    // 2. Sharp calcium-carbonate hairline shell crack on impact (t = 0.014s)
    const crack1 = ctx.createBufferSource();
    crack1.buffer = this.shellCrackleBuffer;
    const hp1 = ctx.createBiquadFilter();
    hp1.type = 'highpass';
    hp1.frequency.setValueAtTime(1900, now + 0.014);
    const peak1 = ctx.createBiquadFilter();
    peak1.type = 'peaking';
    peak1.frequency.setValueAtTime(4800, now + 0.014);
    peak1.gain.value = 7;
    const c1G = ctx.createGain();
    c1G.gain.setValueAtTime(0.001, now + 0.012);
    c1G.gain.linearRampToValueAtTime(0.62, now + 0.018);
    c1G.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
    crack1.connect(hp1).connect(peak1).connect(c1G).connect(out);
    crack1.start(now + 0.012, Math.random() * 0.25, 0.08);
    crack1.stop(now + 0.075);

    // 3. Pulling the two eggshell halves apart (t = 0.082s–0.195s: ragged dry brittle snaps)
    const crack2 = ctx.createBufferSource();
    crack2.buffer = this.shellCrackleBuffer;
    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(3800, now + 0.082);
    bp2.frequency.linearRampToValueAtTime(5200, now + 0.185);
    bp2.Q.value = 1.1;
    const c2G = ctx.createGain();
    c2G.gain.setValueAtTime(0.001, now + 0.082);
    c2G.gain.linearRampToValueAtTime(0.48, now + 0.105);
    c2G.gain.linearRampToValueAtTime(0.32, now + 0.155);
    c2G.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    crack2.connect(bp2).connect(c2G).connect(out);
    crack2.start(now + 0.082, 0.18 + Math.random() * 0.2, 0.16);
    crack2.stop(now + 0.22);

    // 4. Viscous raw egg-white & yolk sliding out and wet SPLAT into the bowl (t = 0.20s–0.35s)
    // Wet surface slap (filtered pink noise — NO cartoon sine boing!)
    const wetSlap = ctx.createBufferSource();
    wetSlap.buffer = this.pinkNoiseBuffer;
    const wBp = ctx.createBiquadFilter();
    wBp.type = 'bandpass';
    wBp.frequency.setValueAtTime(620, now + 0.205);
    wBp.frequency.exponentialRampToValueAtTime(1450, now + 0.245);
    wBp.frequency.exponentialRampToValueAtTime(420, now + 0.31);
    wBp.Q.value = 2.2;
    const wG = ctx.createGain();
    wG.gain.setValueAtTime(0.001, now + 0.20);
    wG.gain.linearRampToValueAtTime(0.42, now + 0.22);
    wG.gain.exponentialRampToValueAtTime(0.001, now + 0.33);
    wetSlap.connect(wBp).connect(wG).connect(out);
    wetSlap.start(now + 0.20, Math.random() * 0.8, 0.15);
    wetSlap.stop(now + 0.34);

    // Soft heavy yolk thud onto bowl floor
    const yolkThud = ctx.createBufferSource();
    yolkThud.buffer = this.brownNoiseBuffer;
    const yLp = ctx.createBiquadFilter();
    yLp.type = 'lowpass';
    yLp.frequency.setValueAtTime(320, now + 0.21);
    const yG = ctx.createGain();
    yG.gain.setValueAtTime(0.001, now + 0.208);
    yG.gain.linearRampToValueAtTime(0.5, now + 0.222);
    yG.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    yolkThud.connect(yLp).connect(yG).connect(out);
    yolkThud.start(now + 0.208, Math.random() * 0.8, 0.12);
    yolkThud.stop(now + 0.31);

    // Two tiny soft albumen settle bubbles
    [0.265, 0.305].forEach((offset, i) => {
      const b = ctx.createOscillator();
      const bg = ctx.createGain();
      b.type = 'sine';
      const f = 540 + i * 240;
      b.frequency.setValueAtTime(f, now + offset);
      b.frequency.exponentialRampToValueAtTime(f * 1.45, now + offset + 0.02);
      bg.gain.setValueAtTime(0.04, now + offset);
      bg.gain.exponentialRampToValueAtTime(0.0006, now + offset + 0.024);
      b.connect(bg).connect(out);
      b.start(now + offset);
      b.stop(now + offset + 0.028);
    });
  }

  public playFlourPoof(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.brownNoiseBuffer || !this.paperCrinkleBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Real stiff kraft paper flour sack rustle as it tilts (organic paper crackles, zero static!)
    const sack = ctx.createBufferSource();
    sack.buffer = this.paperCrinkleBuffer;
    const sackHp = ctx.createBiquadFilter();
    sackHp.type = 'bandpass';
    sackHp.frequency.setValueAtTime(1650, now);
    sackHp.frequency.linearRampToValueAtTime(1150, now + 0.14);
    sackHp.Q.value = 1.1;
    const sackG = ctx.createGain();
    sackG.gain.setValueAtTime(0.001, now);
    sackG.gain.linearRampToValueAtTime(0.24, now + 0.018);
    sackG.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    sack.connect(sackHp).connect(sackG).connect(out);
    sack.start(now, Math.random() * 0.6, 0.16);
    sack.stop(now + 0.15);

    // 2. Soft pillowy flour mound landing ("pfff-whoomph" — heavily cushioned low-mid air displacement)
    const mound = ctx.createBufferSource();
    mound.buffer = this.brownNoiseBuffer;
    const mLp = ctx.createBiquadFilter();
    mLp.type = 'lowpass';
    mLp.frequency.setValueAtTime(520, now + 0.045);
    mLp.frequency.exponentialRampToValueAtTime(155, now + 0.38);
    mLp.Q.value = 0.65;
    const mG = ctx.createGain();
    mG.gain.setValueAtTime(0.001, now + 0.045);
    mG.gain.linearRampToValueAtTime(0.76, now + 0.1);
    mG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    mound.connect(mLp).connect(mG).connect(out);
    mound.start(now + 0.045, Math.random() * 0.8, 0.42);
    mound.stop(now + 0.44);

    // 3. Whisper-soft velvety airborne flour dust puff (deep warm low-pass pink noise — never harsh!)
    const puff = ctx.createBufferSource();
    puff.buffer = this.pinkNoiseBuffer;
    const pLp = ctx.createBiquadFilter();
    pLp.type = 'lowpass';
    pLp.frequency.setValueAtTime(980, now + 0.055);
    pLp.frequency.exponentialRampToValueAtTime(340, now + 0.48);
    pLp.Q.value = 0.55;
    const pG = ctx.createGain();
    pG.gain.setValueAtTime(0.001, now + 0.055);
    pG.gain.linearRampToValueAtTime(0.28, now + 0.125);
    pG.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    puff.connect(pLp).connect(pG).connect(out);
    puff.start(now + 0.055, Math.random() * 0.8, 0.5);
    puff.stop(now + 0.52);

    // 4. Tiny cushioned bowl floor settling weight
    this.triggerCeramicBowlTap(ctx, out, now + 0.095, 0.055, false);
  }

  public playCocoaScoop(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.brownNoiseBuffer || !this.granularSugarBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Crisp metal/cardboard cocoa scoop tap on rim
    this.triggerCeramicBowlTap(ctx, out, now, 0.14, true);

    // 2. Dense, silky dark cocoa powder tumble (warmer & finer than flour)
    const tumble = ctx.createBufferSource();
    tumble.buffer = this.brownNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now + 0.02);
    bp.frequency.exponentialRampToValueAtTime(210, now + 0.34);
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now + 0.02);
    g.gain.linearRampToValueAtTime(0.55, now + 0.075);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    tumble.connect(bp).connect(g).connect(out);
    tumble.start(now + 0.02, Math.random() * 0.8, 0.4);
    tumble.stop(now + 0.4);

    // Fine dry cocoa dust sift texture
    const dust = ctx.createBufferSource();
    dust.buffer = this.pinkNoiseBuffer;
    const dBp = ctx.createBiquadFilter();
    dBp.type = 'bandpass';
    dBp.frequency.setValueAtTime(1750, now + 0.03);
    dBp.frequency.exponentialRampToValueAtTime(720, now + 0.36);
    dBp.Q.value = 1.1;
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.001, now + 0.03);
    dg.gain.linearRampToValueAtTime(0.24, now + 0.08);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    dust.connect(dBp).connect(dg).connect(out);
    dust.start(now + 0.03, Math.random() * 0.8, 0.4);
    dust.stop(now + 0.4);
  }

  public playSugarPour(): void {
    const s = this.readySfx();
    if (!s || !this.granularSugarBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Pure dry sparkling granulated sugar crystals pouring onto porcelain (zero noisy hiss!)
    const grains = ctx.createBufferSource();
    grains.buffer = this.granularSugarBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3400, now);
    hp.frequency.exponentialRampToValueAtTime(2400, now + 0.42);
    const peak = ctx.createBiquadFilter();
    peak.type = 'peaking';
    peak.frequency.setValueAtTime(6800, now);
    peak.frequency.exponentialRampToValueAtTime(4800, now + 0.42);
    peak.Q.value = 0.9;
    peak.gain.value = 4.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.64, now + 0.04);
    g.gain.setValueAtTime(0.54, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    grains.connect(hp).connect(peak).connect(g).connect(out);
    grains.start(now, Math.random() * 0.5, 0.46);
    grains.stop(now + 0.47);

    // 2. Subtle glazed-ceramic resonance excited by the first stream of sugar crystals
    const ceramicGrains = ctx.createBufferSource();
    ceramicGrains.buffer = this.granularSugarBuffer;
    const cBp = ctx.createBiquadFilter();
    cBp.type = 'bandpass';
    cBp.frequency.setValueAtTime(2650, now);
    cBp.Q.value = 4.2;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.2, now + 0.025);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    ceramicGrains.connect(cBp).connect(cg).connect(out);
    ceramicGrains.start(now, Math.random() * 0.5, 0.22);
    ceramicGrains.stop(now + 0.23);

    // 3. Individual stray trailing sugar crystals skittering onto the bowl at the tail (real detail!)
    [0.36, 0.405, 0.44, 0.475, 0.515].forEach((offset, idx) => {
      const t = now + offset + Math.random() * 0.012;
      const tick = ctx.createBufferSource();
      tick.buffer = this.granularSugarBuffer!;
      const tHp = ctx.createBiquadFilter();
      tHp.type = 'highpass';
      tHp.frequency.setValueAtTime(4800, t);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.22 - idx * 0.032, t);
      tg.gain.exponentialRampToValueAtTime(0.0008, t + 0.018);
      tick.connect(tHp).connect(tg).connect(out);
      tick.start(t, Math.random() * 0.9, 0.022);
      tick.stop(t + 0.024);
    });
  }

  public playMilkPour(): void {
    const s = this.readySfx();
    if (!s || !this.liquidPourBuffer || !this.pinkNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const dur = 0.64;

    // 1. Pre-rendered dense physical Minnaert bubble stream (authentic pouring liquid, zero synth LFO!)
    const bubbles = ctx.createBufferSource();
    bubbles.buffer = this.liquidPourBuffer;
    // Slight rising playback rate simulates the bowl cavity filling up!
    bubbles.playbackRate.setValueAtTime(0.92, now);
    bubbles.playbackRate.exponentialRampToValueAtTime(1.18, now + dur);

    const bBp = ctx.createBiquadFilter();
    bBp.type = 'bandpass';
    bBp.frequency.setValueAtTime(1050, now);
    bBp.frequency.exponentialRampToValueAtTime(1950, now + dur);
    bBp.Q.value = 0.65;

    const bG = ctx.createGain();
    bG.gain.setValueAtTime(0.001, now);
    bG.gain.linearRampToValueAtTime(0.68, now + 0.045);
    bG.gain.setValueAtTime(0.62, now + dur - 0.14);
    bG.gain.exponentialRampToValueAtTime(0.001, now + dur);
    bubbles.connect(bBp).connect(bG).connect(out);
    bubbles.start(now, Math.random() * 0.7, dur + 0.04);
    bubbles.stop(now + dur + 0.02);

    // 2. Organic milk-carton spout "glug-glug-glug-glug" air-intake pulses (hollow carton body + wet gulp)
    const glugTimes = [0.03, 0.165, 0.305, 0.45];
    glugTimes.forEach((offset, i) => {
      const t = now + offset;
      const glug = ctx.createBufferSource();
      glug.buffer = this.liquidPourBuffer!;
      const gBp = ctx.createBiquadFilter();
      gBp.type = 'bandpass';
      const baseF = 340 + i * 52;
      gBp.frequency.setValueAtTime(baseF, t);
      gBp.frequency.exponentialRampToValueAtTime(baseF * 1.48, t + 0.085);
      gBp.Q.value = 3.2;
      const gG = ctx.createGain();
      gG.gain.setValueAtTime(0.001, t);
      gG.gain.linearRampToValueAtTime(0.42 - i * 0.04, t + 0.024);
      gG.gain.exponentialRampToValueAtTime(0.001, t + 0.105);
      glug.connect(gBp).connect(gG).connect(out);
      glug.start(t, Math.random() * 0.8, 0.12);
      glug.stop(t + 0.115);
    });

    // 3. Soft frothy milk surface splash & gentle liquid settle at the end
    const froth = ctx.createBufferSource();
    froth.buffer = this.pinkNoiseBuffer;
    const fBp = ctx.createBiquadFilter();
    fBp.type = 'bandpass';
    fBp.frequency.setValueAtTime(2200, now);
    fBp.frequency.linearRampToValueAtTime(3200, now + dur);
    fBp.Q.value = 1.4;
    const fG = ctx.createGain();
    fG.gain.setValueAtTime(0.001, now);
    fG.gain.linearRampToValueAtTime(0.14, now + 0.05);
    fG.gain.exponentialRampToValueAtTime(0.001, now + dur - 0.02);
    froth.connect(fBp).connect(fG).connect(out);
    froth.start(now, Math.random() * 0.7, dur + 0.03);
    froth.stop(now + dur + 0.01);
  }

  public playButterPlop(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.brownNoiseBuffer || !this.paperCrinkleBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Real crisp wax-paper butter wrapper peel as the stick slides off (t = 0.00s)
    const wax = ctx.createBufferSource();
    wax.buffer = this.paperCrinkleBuffer;
    const wHp = ctx.createBiquadFilter();
    wHp.type = 'bandpass';
    wHp.frequency.setValueAtTime(3100, now);
    wHp.Q.value = 1.2;
    const wG = ctx.createGain();
    wG.gain.setValueAtTime(0.001, now);
    wG.gain.linearRampToValueAtTime(0.24, now + 0.014);
    wG.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    wax.connect(wHp).connect(wG).connect(out);
    wax.start(now, Math.random() * 0.5, 0.1);
    wax.stop(now + 0.095);

    // 2. Heavy, dead, creamy solid-butter weight THUMP onto porcelain (pure damped low-end — NO cartoon boing!)
    const hitT = now + 0.068;
    const weight = ctx.createBufferSource();
    weight.buffer = this.brownNoiseBuffer;
    const wLp = ctx.createBiquadFilter();
    wLp.type = 'lowpass';
    wLp.frequency.setValueAtTime(220, hitT);
    wLp.frequency.exponentialRampToValueAtTime(85, hitT + 0.09);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.001, hitT);
    wg.gain.linearRampToValueAtTime(0.88, hitT + 0.006);
    wg.gain.exponentialRampToValueAtTime(0.001, hitT + 0.1);
    weight.connect(wLp).connect(wg).connect(out);
    weight.start(hitT, Math.random() * 0.8, 0.12);
    weight.stop(hitT + 0.11);

    // 3. Soft sticky creamy fat squelch/suction pat ("schlup") as softened butter flattens against the bowl
    const squelch = ctx.createBufferSource();
    squelch.buffer = this.pinkNoiseBuffer;
    const sBp = ctx.createBiquadFilter();
    sBp.type = 'bandpass';
    sBp.frequency.setValueAtTime(920, hitT);
    sBp.frequency.exponentialRampToValueAtTime(380, hitT + 0.052);
    sBp.Q.value = 2.4;
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.001, hitT);
    sG.gain.linearRampToValueAtTime(0.36, hitT + 0.007);
    sG.gain.exponentialRampToValueAtTime(0.001, hitT + 0.058);
    squelch.connect(sBp).connect(sG).connect(out);
    squelch.start(hitT, Math.random() * 0.8, 0.07);
    squelch.stop(hitT + 0.065);

    // 4. Tiny dull ceramic bowl resting settle (no woody knock or ring)
    this.triggerCeramicBowlTap(ctx, out, hitT + 0.004, 0.085, false);
  }

  public playVanillaDrop(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.liquidPourBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Subtle wooden/rubber dropper-cap untwist & soft pop (t = 0.00s — zero wind-chime pings!)
    const pop = ctx.createOscillator();
    const popG = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(290, now);
    pop.frequency.exponentialRampToValueAtTime(640, now + 0.018);
    popG.gain.setValueAtTime(0.001, now);
    popG.gain.linearRampToValueAtTime(0.085, now + 0.004);
    popG.gain.exponentialRampToValueAtTime(0.0005, now + 0.024);
    pop.connect(popG).connect(out);
    pop.start(now);
    pop.stop(now + 0.028);

    // 2. Four authentic crisp single vanilla extract liquid droplets ("plip... plip... plip.. plip")
    const dropSchedule = [
      { t: 0.055, f0: 860, amp: 0.16 },
      { t: 0.155, f0: 980, amp: 0.18 },
      { t: 0.255, f0: 1120, amp: 0.15 },
      { t: 0.34, f0: 1240, amp: 0.11 },
    ];
    dropSchedule.forEach(({ t: offset, f0, amp }) => {
      const t = now + offset;
      // 4ms crisp surface-tension impact tick
      const hit = ctx.createBufferSource();
      hit.buffer = this.pinkNoiseBuffer!;
      const hBp = ctx.createBiquadFilter();
      hBp.type = 'bandpass';
      hBp.frequency.setValueAtTime(2600, t);
      hBp.Q.value = 1.6;
      const hG = ctx.createGain();
      hG.gain.setValueAtTime(amp * 0.9, t);
      hG.gain.exponentialRampToValueAtTime(0.0008, t + 0.011);
      hit.connect(hBp).connect(hG).connect(out);
      hit.start(t, Math.random() * 0.8, 0.018);
      hit.stop(t + 0.015);

      // Authentic tight 22ms Minnaert rising water-drop resonance (starts 2ms after impact!)
      const drop = ctx.createOscillator();
      const dG = ctx.createGain();
      drop.type = 'sine';
      const jitter = (Math.random() - 0.5) * 45;
      drop.frequency.setValueAtTime(f0 + jitter, t + 0.002);
      drop.frequency.exponentialRampToValueAtTime((f0 + jitter) * 1.92, t + 0.024);
      dG.gain.setValueAtTime(0.0006, t + 0.002);
      dG.gain.linearRampToValueAtTime(amp, t + 0.005);
      dG.gain.exponentialRampToValueAtTime(0.0005, t + 0.029);
      drop.connect(dG).connect(out);
      drop.start(t + 0.002);
      drop.stop(t + 0.032);
    });
  }

  public playPowderScoop(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.granularSugarBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Crisp stainless measuring spoon tap against the bowl rim (real metallic modal click)
    [2580, 4290, 6120].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.1 - i * 0.025, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.038 - i * 0.008);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + 0.044);
    });
    this.triggerCeramicBowlTap(ctx, out, now, 0.13, true);

    // 2. Light airy baking-powder sift falling off the spoon (soft granular + dusty pink air)
    const grains = ctx.createBufferSource();
    grains.buffer = this.granularSugarBuffer;
    const gBp = ctx.createBiquadFilter();
    gBp.type = 'bandpass';
    gBp.frequency.setValueAtTime(3200, now + 0.02);
    gBp.Q.value = 1.2;
    const gg = ctx.createGain();
    gg.gain.setValueAtTime(0.001, now + 0.02);
    gg.gain.linearRampToValueAtTime(0.24, now + 0.05);
    gg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    grains.connect(gBp).connect(gg).connect(out);
    grains.start(now + 0.02, Math.random() * 0.4, 0.3);
    grains.stop(now + 0.3);

    const sift = ctx.createBufferSource();
    sift.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now + 0.025);
    bp.frequency.exponentialRampToValueAtTime(680, now + 0.32);
    bp.Q.value = 1.0;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now + 0.025);
    sg.gain.linearRampToValueAtTime(0.25, now + 0.07);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    sift.connect(bp).connect(sg).connect(out);
    sift.start(now + 0.025, Math.random() * 0.8, 0.35);
    sift.stop(now + 0.36);
  }

  public playCreamPour(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.brownNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const dur = 0.56;

    // 1. Thick velvety cream ribbon pouring (lower, slower, richer than milk!)
    const thick = ctx.createBufferSource();
    thick.buffer = this.brownNoiseBuffer;
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(270, now);
    bp1.frequency.linearRampToValueAtTime(520, now + dur);
    bp1.Q.value = 1.8;

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.62, now + 0.07);
    g1.gain.exponentialRampToValueAtTime(0.001, now + dur);

    // Slow thick ribbon fold LFO (~10.5Hz)
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(10.5, now);
    lfoG.gain.value = 0.16;
    lfo.connect(lfoG).connect(g1.gain);

    thick.connect(bp1).connect(g1).connect(out);
    thick.start(now, Math.random() * 0.7, dur + 0.04);
    lfo.start(now);
    thick.stop(now + dur + 0.02);
    lfo.stop(now + dur + 0.02);

    // 2. Smooth creamy wet surface sheen
    const sheen = ctx.createBufferSource();
    sheen.buffer = this.pinkNoiseBuffer;
    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.setValueAtTime(880, now);
    bp2.frequency.linearRampToValueAtTime(1380, now + dur);
    bp2.Q.value = 1.6;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(0.24, now + 0.08);
    g2.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sheen.connect(bp2).connect(g2).connect(out);
    sheen.start(now, Math.random() * 0.7, dur + 0.04);
    sheen.stop(now + dur + 0.02);

    // 3. Soft low viscous creamy glops blended quietly inside the ribbon
    [0.08, 0.19, 0.31, 0.42].forEach((offset, i) => {
      const t = now + offset;
      const glop = ctx.createOscillator();
      const gg = ctx.createGain();
      glop.type = 'sine';
      const f = 220 + i * 38 + Math.random() * 22;
      glop.frequency.setValueAtTime(f, t);
      glop.frequency.exponentialRampToValueAtTime(f * 1.28, t + 0.038);
      gg.gain.setValueAtTime(0.0005, t);
      gg.gain.linearRampToValueAtTime(0.055, t + 0.008);
      gg.gain.exponentialRampToValueAtTime(0.0005, t + 0.045);
      glop.connect(gg).connect(out);
      glop.start(t);
      glop.stop(t + 0.05);
    });
  }

  public playBerryDrop(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.brownNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // Authentic irregular scatter of 8 fresh berries tumbling & bouncing into the ceramic bowl
    const times = [0, 0.036, 0.072, 0.115, 0.152, 0.202, 0.254, 0.312];
    times.forEach((offset, i) => {
      const t = now + offset;
      const weight = i < 5 ? 1.0 : 0.65; // Later bounces are softer

      // Soft fleshy berry impact thud
      const thud = ctx.createBufferSource();
      thud.buffer = this.brownNoiseBuffer!;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480 + (i % 3) * 90, t);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.001, t);
      tg.gain.linearRampToValueAtTime(0.42 * weight, t + 0.005);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.036);
      thud.connect(lp).connect(tg).connect(out);
      thud.start(t, Math.random() * 0.8, 0.05);
      thud.stop(t + 0.044);

      // Tiny damp skin-on-ceramic contact pat
      const pat = ctx.createBufferSource();
      pat.buffer = this.pinkNoiseBuffer!;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450 + (i % 4) * 280, t);
      bp.Q.value = 2.4;
      const pg = ctx.createGain();
      pg.gain.setValueAtTime(0.001, t);
      pg.gain.linearRampToValueAtTime(0.18 * weight, t + 0.003);
      pg.gain.exponentialRampToValueAtTime(0.001, t + 0.018);
      pat.connect(bp).connect(pg).connect(out);
      pat.start(t, Math.random() * 0.8, 0.03);
      pat.stop(t + 0.025);

      if (i === 0 || i === 3) {
        this.triggerCeramicBowlTap(ctx, out, t, 0.065 * weight, false);
      }
    });
  }

  public playWhisk(intensity: number, mixerLevel = 1): void {
    const s = this.readySfx();
    if (!s || !this.liquidPourBuffer || !this.pinkNoiseBuffer || !this.brownNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Smooth overlapping 95ms rhythm for a cozy continuous electric hand-mixer whir + creamy batter fold
    if (now - this.lastWhiskTime < 0.095) return;
    this.lastWhiskTime = now;
    this.whiskStrokeIndex = (this.whiskStrokeIndex + 1) % 6;

    const clamped = Math.min(1, Math.max(0.28, intensity));
    const side = this.whiskStrokeIndex % 2 === 0 ? -1 : 1;
    const pan = side * 0.14;
    const tierPitch = 1 + Math.min(4, Math.max(0, mixerLevel - 1)) * 0.075;

    // 1. Soft electric hand-mixer dual-harmonic motor purr (warm low-pass filtered, never harsh!)
    const motorBase = (128 + clamped * 44) * tierPitch;
    const motorLp = ctx.createBiquadFilter();
    motorLp.type = 'lowpass';
    motorLp.frequency.setValueAtTime(520 + clamped * 260, now);
    motorLp.Q.value = 0.85;
    const motorGain = ctx.createGain();
    motorGain.gain.setValueAtTime(0.001, now);
    motorGain.gain.linearRampToValueAtTime(0.075 * clamped, now + 0.025);
    motorGain.gain.exponentialRampToValueAtTime(0.001, now + 0.155);

    const oscA = ctx.createOscillator();
    oscA.type = 'triangle';
    oscA.frequency.setValueAtTime(motorBase, now);
    oscA.frequency.linearRampToValueAtTime(motorBase * 1.06, now + 0.08);
    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(motorBase * 2.02, now);
    const bGain = ctx.createGain();
    bGain.gain.value = 0.42;

    oscA.connect(motorLp);
    oscB.connect(bGain).connect(motorLp);
    motorLp.connect(motorGain);
    this.connectPanned(motorGain, pan * 0.5, out);
    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + 0.165);
    oscB.stop(now + 0.165);

    // 2. Creamy wet batter aerating slosh whipped by twin beaters
    const whip = ctx.createBufferSource();
    whip.buffer = this.liquidPourBuffer;
    whip.playbackRate.setValueAtTime((0.76 + clamped * 0.32) * tierPitch, now);
    const wBp = ctx.createBiquadFilter();
    wBp.type = 'bandpass';
    const startF = (side > 0 ? 430 : 360) + clamped * 180;
    wBp.frequency.setValueAtTime(startF, now);
    wBp.frequency.exponentialRampToValueAtTime(startF * 1.75, now + 0.065);
    wBp.frequency.exponentialRampToValueAtTime(startF * 0.92, now + 0.16);
    wBp.Q.value = 1.35;
    const wG = ctx.createGain();
    wG.gain.setValueAtTime(0.001, now);
    wG.gain.linearRampToValueAtTime(0.32 * clamped, now + 0.038);
    wG.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    whip.connect(wBp).connect(wG);
    this.connectPanned(wG, pan, out);
    whip.start(now, Math.random() * 1.1, 0.18);
    whip.stop(now + 0.18);

    // 3. Smooth creamy batter body folding gently around the ceramic bowl
    const body = ctx.createBufferSource();
    body.buffer = this.brownNoiseBuffer;
    const bLp = ctx.createBiquadFilter();
    bLp.type = 'lowpass';
    bLp.frequency.setValueAtTime(280 + clamped * 160, now);
    const bG = ctx.createGain();
    bG.gain.setValueAtTime(0.001, now);
    bG.gain.linearRampToValueAtTime(0.24 * clamped, now + 0.04);
    bG.gain.exponentialRampToValueAtTime(0.001, now + 0.165);
    body.connect(bLp).connect(bG);
    this.connectPanned(bG, pan * 0.55, out);
    body.start(now, Math.random() * 1.0, 0.175);
    body.stop(now + 0.175);
  }

  public playBatterPour(): void {
    const s = this.readySfx();
    if (!s || !this.liquidPourBuffer || !this.brownNoiseBuffer || !this.pinkNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Overlapping 145ms triggers with 275ms smooth ribbons = continuous thick velvety cake batter stream!
    if (now - this.lastPourTime < 0.145) return;
    this.lastPourTime = now;
    this.pourStrokeIndex = (this.pourStrokeIndex + 1) % 5;

    // 1. Thick glossy ribbon flow folding smoothly into the metal pan (low-pitched slowed liquid bubble buffer!)
    const ribbon = ctx.createBufferSource();
    ribbon.buffer = this.liquidPourBuffer;
    // Slowing playback rate to 0.46 turns watery bubbles into thick, luscious cake batter glops!
    ribbon.playbackRate.setValueAtTime(0.42 + (this.pourStrokeIndex % 3) * 0.045, now);
    const rBp = ctx.createBiquadFilter();
    rBp.type = 'bandpass';
    rBp.frequency.setValueAtTime(290 + this.pourStrokeIndex * 22, now);
    rBp.frequency.linearRampToValueAtTime(430 + this.pourStrokeIndex * 26, now + 0.24);
    rBp.Q.value = 1.1;
    const rG = ctx.createGain();
    rG.gain.setValueAtTime(0.001, now);
    rG.gain.linearRampToValueAtTime(0.44, now + 0.075);
    rG.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    ribbon.connect(rBp).connect(rG).connect(out);
    ribbon.start(now, Math.random() * 1.1, 0.29);
    ribbon.stop(now + 0.28);

    // 2. Warm heavy velvety batter mass settling into pan
    const body = ctx.createBufferSource();
    body.buffer = this.brownNoiseBuffer;
    const bLp = ctx.createBiquadFilter();
    bLp.type = 'lowpass';
    bLp.frequency.setValueAtTime(310, now);
    const bG = ctx.createGain();
    bG.gain.setValueAtTime(0.001, now);
    bG.gain.linearRampToValueAtTime(0.32, now + 0.07);
    bG.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    body.connect(bLp).connect(bG).connect(out);
    body.start(now, Math.random() * 1.0, 0.28);
    body.stop(now + 0.27);

    // 3. Soft creamy ribbon fold suction ("blup-fold") every other ribbon wave
    if (this.pourStrokeIndex % 2 === 0) {
      const t = now + 0.045;
      const fold = ctx.createOscillator();
      const fG = ctx.createGain();
      fold.type = 'sine';
      const f0 = 165 + Math.random() * 55;
      fold.frequency.setValueAtTime(f0, t);
      fold.frequency.exponentialRampToValueAtTime(f0 * 1.42, t + 0.055);
      fG.gain.setValueAtTime(0.0005, t);
      fG.gain.linearRampToValueAtTime(0.048, t + 0.015);
      fG.gain.exponentialRampToValueAtTime(0.0005, t + 0.068);
      fold.connect(fG).connect(out);
      fold.start(t);
      fold.stop(t + 0.072);
    }
  }

  private teardownOvenHumNodes(): void {
    if (this.ovenHumStopTimer !== null) {
      window.clearTimeout(this.ovenHumStopTimer);
      this.ovenHumStopTimer = null;
    }
    try {
      this.ovenHumNoise?.stop();
      this.ovenHumNoise?.disconnect();
    } catch {
      // Already stopped
    }
    try {
      this.ovenHumMotor?.stop();
      this.ovenHumMotor?.disconnect();
    } catch {
      // Already stopped
    }
    try {
      this.ovenHumFilter?.disconnect();
      this.ovenHumGain?.disconnect();
    } catch {
      // Already disconnected
    }
    this.ovenHumNoise = null;
    this.ovenHumMotor = null;
    this.ovenHumFilter = null;
    this.ovenHumGain = null;
  }

  public setOvenHum(temp: 0 | 160 | 180 | 200, doorClosed: boolean): void {
    if (this.muted || temp === 0) {
      if (this.ctx && this.ovenHumGain) {
        const now = this.ctx.currentTime;
        this.ovenHumGain.gain.cancelScheduledValues(now);
        this.ovenHumGain.gain.setTargetAtTime(0.0001, now, 0.1);
        if (this.ovenHumStopTimer === null) {
          this.ovenHumStopTimer = window.setTimeout(() => {
            this.teardownOvenHumNodes();
          }, 340);
        }
      } else {
        this.teardownOvenHumNodes();
      }
      return;
    }
    if (this.ovenHumStopTimer !== null) {
      window.clearTimeout(this.ovenHumStopTimer);
      this.ovenHumStopTimer = null;
    }
    const s = this.readySfx();
    if (!s || !this.brownNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // Lazily create continuous looping convection fan + thermal airflow chain
    if (!this.ovenHumGain || !this.ovenHumFilter) {
      const humGain = ctx.createGain();
      humGain.gain.value = 0.0001;

      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 260;
      humFilter.Q.value = 0.7;

      const airSrc = ctx.createBufferSource();
      airSrc.buffer = this.brownNoiseBuffer;
      airSrc.loop = true;

      const airGain = ctx.createGain();
      airGain.gain.value = 0.85;

      // Very gentle 58Hz convection fan motor purr (barely felt warmth, never a buzz)
      const motor = ctx.createOscillator();
      motor.type = 'sine';
      motor.frequency.value = 58;
      const motorGain = ctx.createGain();
      motorGain.gain.value = 0.11;

      airSrc.connect(airGain).connect(humFilter);
      motor.connect(motorGain).connect(humFilter);
      humFilter.connect(humGain).connect(out);

      airSrc.start(now);
      motor.start(now);

      this.ovenHumGain = humGain;
      this.ovenHumFilter = humFilter;
      this.ovenHumNoise = airSrc;
      this.ovenHumMotor = motor;
    }

    const heatLevel = temp === 160 ? 0.14 : temp === 180 ? 0.19 : 0.24;
    // Closed double-pane glass muffles the fan airflow; open door exposes full convection hiss
    const targetCutoff = doorClosed ? 235 + (temp - 160) * 1.4 : 620 + (temp - 160) * 3.0;
    const targetGain = doorClosed ? heatLevel : heatLevel * 1.35;

    this.ovenHumFilter.frequency.cancelScheduledValues(now);
    this.ovenHumFilter.frequency.setTargetAtTime(targetCutoff, now, 0.12);
    this.ovenHumGain.gain.cancelScheduledValues(now);
    this.ovenHumGain.gain.setTargetAtTime(targetGain, now, 0.18);
  }

  public playOvenHeatWhoosh(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.brownNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // Warm rush of hot baked air & steam escaping when opening the hot oven door
    const rush = ctx.createBufferSource();
    rush.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.45);
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.065);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    rush.connect(bp).connect(g).connect(out);
    rush.start(now, Math.random() * 0.8, 0.5);
    rush.stop(now + 0.5);
  }

  public playRackClink(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.granularSugarBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Authentic metal baking pan sliding onto chrome wire oven rack (metallic friction scrape)
    const slide = ctx.createBufferSource();
    slide.buffer = this.pinkNoiseBuffer;
    const sBp = ctx.createBiquadFilter();
    sBp.type = 'bandpass';
    sBp.frequency.setValueAtTime(2200, now);
    sBp.frequency.linearRampToValueAtTime(3100, now + 0.085);
    sBp.Q.value = 3.5;
    const sG = ctx.createGain();
    sG.gain.setValueAtTime(0.001, now);
    sG.gain.linearRampToValueAtTime(0.24, now + 0.015);
    sG.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    slide.connect(sBp).connect(sG).connect(out);
    slide.start(now, Math.random() * 0.8, 0.11);
    slide.stop(now + 0.105);

    // 2. Stamped aluminum pan settling onto steel wires (two crisp damped metallic clanks)
    [0.055, 0.105].forEach((offset, hitIdx) => {
      const t = now + offset;
      const strength = hitIdx === 0 ? 1.0 : 0.45;
      // Short impact transient
      const imp = ctx.createBufferSource();
      imp.buffer = this.pinkNoiseBuffer!;
      const impBp = ctx.createBiquadFilter();
      impBp.type = 'bandpass';
      impBp.frequency.setValueAtTime(1650 + hitIdx * 420, t);
      impBp.Q.value = 2.8;
      const impG = ctx.createGain();
      impG.gain.setValueAtTime(0.28 * strength, t);
      impG.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
      imp.connect(impBp).connect(impG).connect(out);
      imp.start(t, Math.random() * 0.8, 0.035);
      imp.stop(t + 0.03);

      // Realistic inharmonic steel-wire & sheet-pan modal ring (short & natural, not musical!)
      [645, 1385, 2490, 3820].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 25, t);
        g.gain.setValueAtTime((0.11 - i * 0.022) * strength, t);
        g.gain.exponentialRampToValueAtTime(0.0006, t + 0.14 - i * 0.024);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + 0.16);
      });
    });
  }

  public playOvenDoor(closing: boolean, wasHot = false): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer || !this.brownNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    if (closing) {
      // 1. Brief spring-hinge metallic swing tension (t = 0.00s)
      const hinge = ctx.createBufferSource();
      hinge.buffer = this.pinkNoiseBuffer;
      const hBp = ctx.createBiquadFilter();
      hBp.type = 'bandpass';
      hBp.frequency.setValueAtTime(920, now);
      hBp.frequency.linearRampToValueAtTime(1450, now + 0.075);
      hBp.Q.value = 4.2;
      const hG = ctx.createGain();
      hG.gain.setValueAtTime(0.001, now);
      hG.gain.linearRampToValueAtTime(0.14, now + 0.02);
      hG.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      hinge.connect(hBp).connect(hG).connect(out);
      hinge.start(now, Math.random() * 0.8, 0.09);
      hinge.stop(now + 0.088);

      // 2. Heavy cushioned rubber-gasket door THUMP against steel oven frame (t = 0.06s)
      const slamT = now + 0.06;
      const thump = ctx.createBufferSource();
      thump.buffer = this.brownNoiseBuffer;
      const tLp = ctx.createBiquadFilter();
      tLp.type = 'lowpass';
      tLp.frequency.setValueAtTime(220, slamT);
      const tG = ctx.createGain();
      tG.gain.setValueAtTime(0.001, slamT);
      tG.gain.linearRampToValueAtTime(0.82, slamT + 0.008);
      tG.gain.exponentialRampToValueAtTime(0.001, slamT + 0.14);
      thump.connect(tLp).connect(tG).connect(out);
      thump.start(slamT, Math.random() * 0.8, 0.16);
      thump.stop(slamT + 0.15);

      // Solid steel chassis muffled impact body
      const chassis = ctx.createOscillator();
      const cG = ctx.createGain();
      chassis.type = 'sine';
      chassis.frequency.setValueAtTime(108, slamT);
      chassis.frequency.exponentialRampToValueAtTime(48, slamT + 0.065);
      cG.gain.setValueAtTime(0.32, slamT);
      cG.gain.exponentialRampToValueAtTime(0.001, slamT + 0.085);
      chassis.connect(cG).connect(out);
      chassis.start(slamT);
      chassis.stop(slamT + 0.095);

      // 3. Crisp mechanical roller-latch CLICK locking shut (t = 0.072s)
      const latch = ctx.createBufferSource();
      latch.buffer = this.pinkNoiseBuffer;
      const lBp = ctx.createBiquadFilter();
      lBp.type = 'bandpass';
      lBp.frequency.setValueAtTime(3400, slamT + 0.012);
      lBp.Q.value = 3.2;
      const lG = ctx.createGain();
      lG.gain.setValueAtTime(0.36, slamT + 0.012);
      lG.gain.exponentialRampToValueAtTime(0.001, slamT + 0.036);
      latch.connect(lBp).connect(lG).connect(out);
      latch.start(slamT + 0.012, Math.random() * 0.8, 0.04);
      latch.stop(slamT + 0.042);
    } else {
      // OPENING: Crisp metal roller-latch release CLACK -> hinge pull -> soft door stop
      const unlatch = ctx.createBufferSource();
      unlatch.buffer = this.pinkNoiseBuffer;
      const uBp = ctx.createBiquadFilter();
      uBp.type = 'bandpass';
      uBp.frequency.setValueAtTime(2850, now);
      uBp.Q.value = 2.8;
      const uG = ctx.createGain();
      uG.gain.setValueAtTime(0.38, now);
      uG.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      unlatch.connect(uBp).connect(uG).connect(out);
      unlatch.start(now, Math.random() * 0.8, 0.04);
      unlatch.stop(now + 0.034);

      // Heavy damped spring-hinge descent
      const swing = ctx.createBufferSource();
      swing.buffer = this.brownNoiseBuffer;
      const swBp = ctx.createBiquadFilter();
      swBp.type = 'bandpass';
      swBp.frequency.setValueAtTime(280, now + 0.04);
      swBp.frequency.linearRampToValueAtTime(160, now + 0.19);
      swBp.Q.value = 1.2;
      const swG = ctx.createGain();
      swG.gain.setValueAtTime(0.001, now + 0.035);
      swG.gain.linearRampToValueAtTime(0.44, now + 0.08);
      swG.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      swing.connect(swBp).connect(swG).connect(out);
      swing.start(now + 0.035, Math.random() * 0.8, 0.2);
      swing.stop(now + 0.22);

      if (wasHot) {
        this.playOvenHeatWhoosh();
      }
    }
  }

  public playDialClick(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Heavy mechanical stove-knob detent snap (crisp plastic/metal clack, zero cartoon sweep)
    const snap = ctx.createBufferSource();
    snap.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2450, now);
    bp.Q.value = 2.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.016);
    snap.connect(bp).connect(g).connect(out);
    snap.start(now, Math.random() * 0.8, 0.025);
    snap.stop(now + 0.022);

    // 2. Subtle internal thermostat bimetal relay click 14ms later
    const relay = ctx.createBufferSource();
    relay.buffer = this.pinkNoiseBuffer;
    const rBp = ctx.createBiquadFilter();
    rBp.type = 'bandpass';
    rBp.frequency.setValueAtTime(4600, now + 0.014);
    rBp.Q.value = 4.2;
    const rG = ctx.createGain();
    rG.gain.setValueAtTime(0.2, now + 0.014);
    rG.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    relay.connect(rBp).connect(rG).connect(out);
    relay.start(now + 0.014, Math.random() * 0.8, 0.02);
    relay.stop(now + 0.032);
  }

  public playTimerTick(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Authentic mechanical spring-wound oven timer escapement tick / tock
    this.tickToggle = !this.tickToggle;
    const tick = ctx.createBufferSource();
    tick.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(this.tickToggle ? 4400 : 3550, now);
    bp.Q.value = 5.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.012);
    tick.connect(bp).connect(g).connect(out);
    tick.start(now, Math.random() * 0.8, 0.02);
    tick.stop(now + 0.018);
  }

  public playOvenPerfectChime(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Clean digital-artisan bakery ready double-chime (subtle, classy)
    [1046.5, 1318.51].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.095);
      gain.gain.setValueAtTime(0.18, now + idx * 0.095);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.095 + 0.52);
      osc.connect(gain).connect(out);
      osc.start(now + idx * 0.095);
      osc.stop(now + idx * 0.095 + 0.56);
    });
  }

  public playOvenDing(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // 1. Crisp metal hammer striker hit on the internal steel oven bell
    const hit = ctx.createBufferSource();
    hit.buffer = this.pinkNoiseBuffer;
    const hBp = ctx.createBiquadFilter();
    hBp.type = 'bandpass';
    hBp.frequency.setValueAtTime(5200, now);
    hBp.Q.value = 2.8;
    const hG = ctx.createGain();
    hG.gain.setValueAtTime(0.35, now);
    hG.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
    hit.connect(hBp).connect(hG).connect(out);
    hit.start(now, Math.random() * 0.8, 0.022);
    hit.stop(now + 0.02);

    // 2. Authentic metallic mechanical oven timer DING! (realistic inharmonic bell partials)
    [
      { freq: 1760.0, vol: 0.3, dur: 1.35 },
      { freq: 3555.0, vol: 0.14, dur: 0.88 },
      { freq: 5390.0, vol: 0.065, dur: 0.45 },
      { freq: 7210.0, vol: 0.028, dur: 0.22 },
    ].forEach((partial) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(partial.freq, now);
      gain.gain.setValueAtTime(partial.vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + partial.dur);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + partial.dur + 0.04);
    });
  }

  public playPipeFrosting(): void {
    const s = this.readySfx();
    if (!s || !this.noiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    if (now - this.lastPipeTime < 0.065) return;
    this.lastPipeTime = now;

    // Silky buttercream nozzle swoosh
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980 + Math.random() * 280, now);
    filter.Q.value = 2.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    src.connect(filter).connect(gain).connect(out);
    src.start(now);
    src.stop(now + 0.08);
  }

  public playAutoFrost(): void {
    const s = this.readySfx();
    if (!s || !this.noiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // Silky palette-knife buttercream swirl
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(1850, now + 0.34);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    src.connect(filter).connect(gain).connect(out);
    src.start(now);
    src.stop(now + 0.4);

    // Fairy-sugar harp glissando
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.048);
      og.gain.setValueAtTime(0.13, now + i * 0.048);
      og.gain.exponentialRampToValueAtTime(0.001, now + i * 0.048 + 0.32);
      osc.connect(og).connect(out);
      osc.start(now + i * 0.048);
      osc.stop(now + i * 0.048 + 0.35);
    });
  }

  public playToppingPop(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    // Bouncy joyful pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(890, now + 0.075);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.12);

    // Bright sparkle bell ping
    const ping = ctx.createOscillator();
    const pg = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(1760, now + 0.035);
    pg.gain.setValueAtTime(0.11, now + 0.035);
    pg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    ping.connect(pg).connect(out);
    ping.start(now + 0.035);
    ping.stop(now + 0.18);
  }

  public playCoin(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    [987.77, 1318.51, 1975.53].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.24 - i * 0.03, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.34);
      osc.connect(gain).connect(out);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.36);
    });
  }

  public playUpgrade(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Soft brass coin clink leading into a warm ascending patisserie chime
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i >= 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.19 - i * 0.012, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.44);
      osc.connect(gain).connect(out);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.46);
    });
  }

  public playServeFanfare(stars: number): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;

    if (stars >= 4) {
      // Celebratory patisserie harp + warm chord flourish
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51, 1567.98];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i >= 4 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.075);
        gain.gain.setValueAtTime(0.24, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.65);
        osc.connect(gain).connect(out);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.68);
      });
    } else if (stars === 3) {
      [440, 554.37, 659.25, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.095);
        gain.gain.setValueAtTime(0.22, now + i * 0.095);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.095 + 0.48);
        osc.connect(gain).connect(out);
        osc.start(now + i * 0.095);
        osc.stop(now + i * 0.095 + 0.5);
      });
    } else {
      // Comedic muted descending slide for burnt/low score
      [349.23, 329.63, 293.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.16);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + i * 0.16 + 0.22);
        gain.gain.setValueAtTime(0.14, now + i * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.34);
        osc.connect(lp).connect(gain).connect(out);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.36);
      });
    }
  }

  private phoneRingGain: GainNode | null = null;

  public stopPhoneRing(): void {
    if (!this.phoneRingGain) return;
    try {
      const ctx = this.ctx;
      if (ctx) {
        this.phoneRingGain.gain.cancelScheduledValues(ctx.currentTime);
        this.phoneRingGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      }
      this.phoneRingGain.disconnect();
    } catch {
      // ignore audio teardown errors
    }
    this.phoneRingGain = null;
  }

  public playPhoneRing(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    this.stopPhoneRing();
    const ringBus = ctx.createGain();
    ringBus.gain.setValueAtTime(1, ctx.currentTime);
    ringBus.connect(out);
    this.phoneRingGain = ringBus;

    const now = ctx.currentTime;
    // Classic warm rotary bakery telephone double-ring trill
    for (let burst = 0; burst < 2; burst++) {
      const start = now + burst * 0.42;
      for (let pulse = 0; pulse < 4; pulse++) {
        const t = start + pulse * 0.065;
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        const g = ctx.createGain();
        oscA.type = 'sine';
        oscB.type = 'triangle';
        oscA.frequency.setValueAtTime(1180, t);
        oscB.frequency.setValueAtTime(1480, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        oscA.connect(g);
        oscB.connect(g);
        g.connect(ringBus);
        oscA.start(t);
        oscB.start(t);
        oscA.stop(t + 0.06);
        oscB.stop(t + 0.06);
      }
    }
  }

  public playGlassPop(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.07);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playWindowChime(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    [659.25, 880, 1046.5].forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playBoothPop(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playCustomerImpatient(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Polite impatient double counter-bell / sigh chime
    [622.25, 554.37].forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, t + 0.12);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playTossBurnt(): void {
    const s = this.readySfx();
    if (!s || !this.pinkNoiseBuffer) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Crisp trash-whoosh + fresh pan clink
    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(bp).connect(g).connect(out);
    src.start(now, 0, 0.26);
    src.stop(now + 0.26);
  }

  public playVipFanfare(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Sparkling royal golden chime cascade
    const notes = [587.33, 739.99, 880, 1174.66, 1479.98];
    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      overtone.frequency.setValueAtTime(freq * 2, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      osc.connect(g);
      overtone.connect(g);
      g.connect(out);
      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.48);
      overtone.stop(t + 0.48);
    });
  }

  public playFeverActivate(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Warm rising bakery fever chord burst
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.015, t + 0.28);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.17, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.48);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  public playWheelTick(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playWheelWin(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1318.51];
    melody.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.19, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.4);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }

  public playSprinkleBurst(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Crisp crystalline sprinkle scatter pings
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.024;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const base = 1350 + Math.random() * 900;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.18, t + 0.035);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.048);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.052);
    }
  }

  public playCatchGood(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.09);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playCatchWrong(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.16);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playOopsSplash(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Playful comical splat/boing wobble
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.22);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playRecoverChime(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playGoldenCrustFanfare(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    [783.99, 987.77, 1174.66, 1567.98].forEach((freq, i) => {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.17, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playSecretUnlock(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playComboChime(comboStep: number): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    // Warm C-major pentatonic ascent capped at step 8 so rapid taps feel musical, never shrill
    const pentatonicHz = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const idx = Math.max(0, Math.min(pentatonicHz.length - 1, comboStep - 1));
    const freq = pentatonicHz[idx];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.08);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playNearBurnBeep(): void {
    const s = this.readySfx();
    if (!s) return;
    const { ctx, out } = s;
    const now = ctx.currentTime;
    [740, 880].forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }
}

export const sound = new SoundEngine();
