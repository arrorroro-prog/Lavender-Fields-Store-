export const LF_ADMIN_SOUND_KEY = 'lf_admin_sound_enabled_v1';

let sharedAdminAudioCtx: AudioContext | null = null;

export function loadAdminSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(LF_ADMIN_SOUND_KEY);
    return saved === null ? true : saved === 'true';
  } catch {
    return true;
  }
}

export function saveAdminSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LF_ADMIN_SOUND_KEY, String(enabled));
  } catch {
    // Ignore storage restrictions
  }
}

export function playAdminNotificationChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedAdminAudioCtx || sharedAdminAudioCtx.state === 'closed') {
      sharedAdminAudioCtx = new AudioCtx();
    }
    const ctx = sharedAdminAudioCtx;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, delay: 0, duration: 0.34, peak: 0.085 }, // C5
      { freq: 659.25, delay: 0.11, duration: 0.38, peak: 0.095 }, // E5
      { freq: 783.99, delay: 0.22, duration: 0.48, peak: 0.09 }, // G5
    ];

    notes.forEach(({ freq, delay, duration, peak }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(peak, now + delay + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.03);
    });
  } catch {
    // Web Audio API unavailable or blocked by autoplay policy
  }
}
