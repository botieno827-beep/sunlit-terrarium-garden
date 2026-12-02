let audioCtx = null;

function getAudioContext() {
  if (audioCtx) return audioCtx;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.08) {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playPlantSound() {
  playTone(210, 140, 0.11, 'triangle', 0.09);
}

export function playWaterSound() {
  playTone(520, 320, 0.16, 'sine', 0.06);
  setTimeout(() => playTone(640, 410, 0.12, 'sine', 0.045), 55);
}

export function playHarvestSound() {
  playTone(523.25, 659.25, 0.14, 'triangle', 0.08);
  setTimeout(() => playTone(659.25, 880, 0.16, 'triangle', 0.07), 70);
}

export function playCoinSound() {
  playTone(880, 1174.66, 0.12, 'sine', 0.07);
  setTimeout(() => playTone(1174.66, 1567.98, 0.18, 'sine', 0.06), 65);
}

export function playEndDayChime() {
  playTone(392, 440, 0.2, 'sine', 0.06);
  setTimeout(() => playTone(493.88, 587.33, 0.26, 'sine', 0.055), 110);
}
