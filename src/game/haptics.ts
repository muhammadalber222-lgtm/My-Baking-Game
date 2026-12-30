/**
 * Safe, guarded mobile haptic helper for tactile taps.
 * Silently no-ops on browsers/platforms without navigator.vibrate or inside restricted iframes.
 */

export type HapticStyle = 'light' | 'medium' | 'success' | 'ring' | 'oops';

const HAPTIC_PATTERNS: Record<HapticStyle, number | number[]> = {
  light: 12,
  medium: 22,
  success: [18, 45, 28],
  ring: [26, 55, 26],
  oops: [35, 35, 20],
};

let lastHapticAt = 0;

export function triggerHaptic(style: HapticStyle = 'light'): void {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    const now = Date.now();
    if (now - lastHapticAt < 45) return;
    lastHapticAt = now;
    navigator.vibrate(HAPTIC_PATTERNS[style]);
  } catch {
    // Ignore vibration errors in restricted browsers or frames
  }
}
