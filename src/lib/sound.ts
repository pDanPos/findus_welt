/** Kleine Geräusche, direkt erzeugt (keine Dateien nötig) */
let ctx: AudioContext | null = null;

export function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', delay = 0, vol = 0.18, slide?: number) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Kurzes Rauschen (Platschen), durch einen Tiefpass */
function noise(dur: number, cutoff: number, vol: number) {
  const c = audio();
  if (!c) return;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = cutoff;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

export const sound = {
  tap: () => tone(660, 0.08, 'triangle', 0, 0.1),
  step: () => tone(420, 0.06, 'triangle', 0, 0.06),
  dig: () => {
    tone(300, 0.08, 'square', 0, 0.06);
    tone(880, 0.18, 'triangle', 0.08, 0.14);
  },
  bump: () => tone(160, 0.25, 'sawtooth', 0, 0.12, 90),
  pop: () => tone(500, 0.25, 'sine', 0, 0.15, 1100),
  question: () => {
    tone(660, 0.12, 'triangle');
    tone(990, 0.2, 'triangle', 0.1);
  },
  win: () => [523, 659, 784, 1046].forEach((f, k) => tone(f, 0.25, 'triangle', k * 0.12, 0.16)),
  splash: () => {
    noise(0.25, 1800, 0.22);
    tone(900, 0.12, 'sine', 0.02, 0.06, 400);
  },
  animal: (kind: 'C' | 'O' | 'J' | 'X') => {
    if (kind === 'X') {
      // Quak quak
      tone(620, 0.11, 'square', 0, 0.05, 380);
      tone(600, 0.13, 'square', 0.16, 0.05, 360);
    } else if (kind === 'C') {
      // Muuh
      tone(150, 0.9, 'sawtooth', 0, 0.1, 115);
      tone(300, 0.9, 'triangle', 0, 0.05, 230);
    } else if (kind === 'O') {
      // Mäh, mit Zittern
      for (let k = 0; k < 6; k++) tone(k % 2 ? 380 : 410, 0.1, 'sawtooth', k * 0.09, 0.07);
    } else {
      // Gack-gack-gaaack
      [0, 0.12, 0.3].forEach((d, k) => tone(k === 2 ? 900 : 760, k === 2 ? 0.16 : 0.07, 'square', d, 0.05, k === 2 ? 650 : undefined));
    }
  },
  herd: () => [392, 523, 659].forEach((f, k) => tone(f, 0.2, 'triangle', k * 0.1, 0.12)),
  bell: () => {
    tone(523, 1.6, 'sine', 0, 0.12);
    tone(1046, 1.2, 'sine', 0, 0.05);
    tone(392, 1.8, 'sine', 0.7, 0.12);
    tone(784, 1.3, 'sine', 0.7, 0.05);
  },
  spark: () => [1046, 1318, 1568].forEach((f, k) => tone(f, 0.15, 'sine', k * 0.06, 0.1)),
  funki: () => [784, 988, 1175, 1568].forEach((f, k) => tone(f, 0.18, 'triangle', k * 0.08, 0.1)),
  bark: () => {
    tone(520, 0.09, 'sawtooth', 0, 0.16, 300);
    tone(560, 0.11, 'sawtooth', 0.16, 0.16, 280);
  },
};
