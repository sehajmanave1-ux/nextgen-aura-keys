let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

export type KeySoundKind = 'char' | 'space' | 'delete' | 'enter' | 'modifier';

export function playKeySound(enabled: boolean, volumePercent: number, kind: KeySoundKind = 'char'): void {
  if (!enabled || volumePercent <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();

    const baseGain = Math.min(0.28, (volumePercent / 100) * 0.22);
    const freqMap: Record<KeySoundKind, [number, number, number]> = {
      char: [420, 140, 0.028],
      space: [280, 95, 0.036],
      delete: [340, 110, 0.032],
      enter: [520, 190, 0.042],
      modifier: [360, 130, 0.03],
    };
    const [startFreq, endFreq, duration] = freqMap[kind];

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

    gain.gain.setValueAtTime(baseGain, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.005);
  } catch {
    // Audio playback blocked or unsupported
  }
}

export function triggerHaptic(enabled: boolean, durationMs = 10): void {
  if (!enabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignore vibration errors on unsupported browsers
    }
  }
}
