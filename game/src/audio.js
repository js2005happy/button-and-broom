// Synthesised rink sounds: stone rumble, granite clicks, broom swish, chimes.
// Everything is generated with WebAudio; the game ships no audio files.

let context = null;
let rumbleGain = null;
let sweepGain = null;

function ensureContext() {
  if (context) {
    if (context.state === "suspended") context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();

  const noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const makeLoop = (filterType, frequency, q) => {
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
    return gain;
  };
  rumbleGain = makeLoop("lowpass", 240, 0.6);   // granite rolling on pebbled ice
  sweepGain = makeLoop("bandpass", 2100, 0.8);  // broom heads scrubbing
  return context;
}

export function unlockAudio() {
  ensureContext();
}

// Called every frame with the fastest stone speed and whether a broom is down.
export function updateRinkNoise(fastestSpeed, sweeping) {
  if (!context) return;
  const now = context.currentTime;
  rumbleGain.gain.setTargetAtTime(Math.min(0.16, fastestSpeed / 2600), now, 0.08);
  sweepGain.gain.setTargetAtTime(sweeping ? 0.05 : 0, now, 0.05);
}

function tone(frequency, seconds, gainValue, type = "sine", delay = 0) {
  if (!ensureContext()) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export function playClick(strength) {
  // Two granite stones meeting: a short bright knock over a low thock.
  tone(1900 + strength * 700, 0.07, 0.05 + strength * 0.1, "triangle");
  tone(210, 0.12, 0.04 + strength * 0.08, "sine");
}

export function playRelease() {
  tone(520, 0.16, 0.035, "sine");
  tone(780, 0.2, 0.025, "sine", 0.07);
}

export function playScore(points, playerScored) {
  const base = playerScored ? [659, 784, 988] : [494, 440, 392];
  base.slice(0, Math.min(3, Math.max(1, points))).forEach((f, i) => tone(f, 0.34, 0.05, "triangle", i * 0.13));
}

export function playWhistle() {
  tone(2350, 0.22, 0.03, "square");
  tone(2350, 0.3, 0.03, "square", 0.28);
}
