let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  volume = 0.05,
  delay = 0,
  freqEnd?: number,
) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // ignore browser audio restrictions
  }
}

export const soundFx = {
  click() {
    playTone(520, 0.05, "triangle", 0.035);
  },
  tick() {
    playTone(760, 0.04, "sine", 0.025);
  },
  peg(step = 0) {
    playTone(460 + (step % 6) * 55, 0.055, "sine", 0.028);
  },
  gem() {
    playTone(587.33, 0.12, "triangle", 0.055, 0);
    playTone(880, 0.18, "triangle", 0.05, 0.06);
  },
  win() {
    playTone(523.25, 0.14, "triangle", 0.06, 0);
    playTone(659.25, 0.14, "triangle", 0.06, 0.07);
    playTone(783.99, 0.16, "triangle", 0.06, 0.14);
    playTone(1046.5, 0.28, "triangle", 0.07, 0.21);
  },
  loss() {
    playTone(220, 0.22, "sawtooth", 0.04, 0, 110);
  },
  boom() {
    playTone(160, 0.34, "sawtooth", 0.065, 0, 48);
  },
};

export type SoundFxName = keyof typeof soundFx;

export function playFx(name: SoundFxName, step?: number) {
  if (typeof window !== "undefined") {
    try {
      if (window.localStorage.getItem("casino_sound_enabled") === "0") return;
    } catch {
      // ignore storage restrictions
    }
  }
  if (name === "peg") {
    soundFx.peg(step);
  } else {
    soundFx[name]();
  }
}
