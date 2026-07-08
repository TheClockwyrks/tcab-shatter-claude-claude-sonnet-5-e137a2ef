let ctx: AudioContext | null = null;
let muted = false;
let masterGain: GainNode | null = null;
let thrustNode: { osc: OscillatorNode; gain: GainNode } | null = null;
let saucerNode: { osc: OscillatorNode; gain: GainNode } | null = null;

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  masterGain = ctx.createGain();
  masterGain.gain.value = muted ? 0 : 0.6;
  masterGain.connect(ctx.destination);
  return ctx;
}

export function initAudioOnInteraction(): void {
  const resume = () => {
    const c = ensureContext();
    if (c && c.state === "suspended") c.resume();
    window.removeEventListener("keydown", resume);
    window.removeEventListener("pointerdown", resume);
  };
  window.addEventListener("keydown", resume);
  window.addEventListener("pointerdown", resume);
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(m: boolean): void {
  muted = m;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.6;
}

export function toggleMuted(): boolean {
  setMuted(!muted);
  return muted;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  freqEnd?: number,
): void {
  const c = ensureContext();
  if (!c || !masterGain) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), c.currentTime + duration);
  }
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(gainPeak, c.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start();
  osc.stop(c.currentTime + duration + 0.02);
}

function noiseBurst(duration: number, gainPeak: number, lowpass = 1800): void {
  const c = ensureContext();
  if (!c || !masterGain) return;
  const bufferSize = Math.floor(c.sampleRate * duration);
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const gain = c.createGain();
  gain.gain.setValueAtTime(gainPeak, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  src.start();
}

export function playFire(): void {
  tone(880, 0.08, "square", 0.15, 660);
}

export function playTorpedo(): void {
  tone(220, 0.35, "sawtooth", 0.18, 90);
}

export function playShatter(): void {
  noiseBurst(0.25, 0.35, 1200);
}

export function playHit(): void {
  tone(500, 0.06, "square", 0.12, 300);
}

export function playSaucerKill(): void {
  noiseBurst(0.4, 0.4, 2200);
  tone(150, 0.4, "sawtooth", 0.2, 60);
}

export function playShipDeath(): void {
  noiseBurst(0.6, 0.45, 900);
  tone(180, 0.6, "sawtooth", 0.25, 40);
}

export function playExtraLife(): void {
  tone(660, 0.12, "triangle", 0.2, 880);
  window.setTimeout(() => tone(880, 0.15, "triangle", 0.2, 1100), 90);
}

export function playWaveStart(): void {
  tone(440, 0.2, "triangle", 0.15, 660);
}

export function playMenuMove(): void {
  tone(400, 0.05, "square", 0.08);
}

export function playMenuConfirm(): void {
  tone(660, 0.1, "square", 0.14, 880);
}

export function setThrusting(on: boolean): void {
  const c = ensureContext();
  if (!c || !masterGain) return;
  if (on && !thrustNode) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 70;
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.09, c.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    thrustNode = { osc, gain };
  } else if (!on && thrustNode) {
    const node = thrustNode;
    node.gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.08);
    node.osc.stop(c.currentTime + 0.1);
    thrustNode = null;
  }
}

export function setSaucerPresence(on: boolean): void {
  const c = ensureContext();
  if (!c || !masterGain) return;
  if (on && !saucerNode) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "square";
    osc.frequency.value = 120;
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.05, c.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    saucerNode = { osc, gain };
  } else if (!on && saucerNode) {
    const node = saucerNode;
    node.gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.1);
    node.osc.stop(c.currentTime + 0.12);
    saucerNode = null;
  }
}
