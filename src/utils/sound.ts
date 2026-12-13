let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType = 'sine',
  gainValue: number = 0.06,
  muted: boolean = false,
): void {
  if (muted) return;
  const ctx = getContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);

    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Audio playback optional
  }
}

export const soundFx = {
  tap(muted = false) {
    playTone(520, 45, 'triangle', 0.04, muted);
  },
  correct(muted = false) {
    playTone(587, 90, 'sine', 0.06, muted);
    setTimeout(() => playTone(880, 140, 'sine', 0.06, muted), 70);
  },
  wrong(muted = false) {
    playTone(220, 140, 'sawtooth', 0.04, muted);
  },
  combo(combo: number, muted = false) {
    const freq = Math.min(1200, 440 + combo * 45);
    playTone(freq, 70, 'triangle', 0.05, muted);
  },
  victory(muted = false) {
    playTone(523, 100, 'sine', 0.06, muted);
    setTimeout(() => playTone(659, 100, 'sine', 0.06, muted), 90);
    setTimeout(() => playTone(784, 180, 'sine', 0.07, muted), 180);
  },
};
