let audio: AudioContext | null = null;

export function unlockAudio() {
  if (typeof window === "undefined") return;
  if (!audio) audio = new AudioContext();
  if (audio.state === "suspended") void audio.resume();
}

export function tone(freq: number, dur = 0.08, kind: OscillatorType = "sine", volume = 0.06) {
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = kind;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export const sfx = {
  catch: () => tone(640, 0.06, "triangle", 0.05),
  bad: () => tone(140, 0.12, "sawtooth", 0.04),
  perfect: () => {
    tone(520, 0.07, "triangle", 0.05);
    tone(780, 0.1, "sine", 0.04);
  },
  win: () => {
    tone(523, 0.12, "triangle", 0.06);
    setTimeout(() => tone(659, 0.12, "triangle", 0.06), 90);
    setTimeout(() => tone(784, 0.18, "triangle", 0.06), 180);
  },
  lose: () => tone(180, 0.22, "sine", 0.05),
  tick: () => tone(880, 0.03, "square", 0.02),
};

export const castleSfx = {
  play: () => tone(494, 0.07, "triangle", 0.05),
  store: () => tone(330, 0.14, "sine", 0.05),
  hit: () => tone(196, 0.08, "square", 0.03),
  block: () => tone(262, 0.09, "triangle", 0.04),
  coin: () => tone(784, 0.07, "sine", 0.04),
  relic: () => tone(587, 0.12, "triangle", 0.05),
  ui: () => tone(440, 0.04, "sine", 0.03),
};
