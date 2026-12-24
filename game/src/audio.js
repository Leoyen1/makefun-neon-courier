// audio.js — tiny WebAudio bleeps: pickup, delivery, fail, unlock, engine hum.
// No audio files, nothing loaded; N mutes everything.
let ctx = null;
let muted = false;
let engineOsc = null;
let engineGain = null;

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", vol = 0.12, when = 0) {
  if (muted || !ensure()) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function setMuted(value) {
  muted = value;
  if (engineGain) engineGain.gain.value = 0;
  return muted;
}
export function isMuted() { return muted; }

export function soundPickup() { tone(880, 0.12, "triangle"); tone(1318, 0.16, "triangle", 0.12, 0.09); }
export function soundDelivered() { [659, 880, 1174, 1568].forEach((f, i) => tone(f, 0.18, "triangle", 0.13, i * 0.09)); }
export function soundFailed() { tone(220, 0.3, "sawtooth", 0.07); tone(174, 0.4, "sawtooth", 0.07, 0.16); }
export function soundUnlock() { [523, 784, 1046].forEach((f, i) => tone(f, 0.22, "sine", 0.14, i * 0.11)); }
export function soundBuy() { tone(1568, 0.1, "square", 0.05); tone(2093, 0.16, "square", 0.05, 0.08); }
export function soundMount() { tone(392, 0.1, "triangle"); tone(587, 0.12, "triangle", 0.1, 0.07); }

// A soft electric whine whose pitch follows the bike / boat speed.
export function engineSound(speedRatio, active) {
  if (muted || !ensure()) return;
  if (!engineOsc) {
    engineOsc = ctx.createOscillator();
    engineGain = ctx.createGain();
    engineOsc.type = "triangle";
    engineGain.gain.value = 0;
    engineOsc.connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  }
  const target = active ? 0.015 + speedRatio * 0.03 : 0;
  engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
  engineOsc.frequency.setTargetAtTime(70 + speedRatio * 190, ctx.currentTime, 0.1);
}
