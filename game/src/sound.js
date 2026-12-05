// STEPWORDS sounds: tiny WebAudio bleeps, generated at runtime.
// No audio files, no network — everything is synthesized in the browser.
let ctx = null;
let muted = false;
try { muted = localStorage.getItem('stepwords:muted') === '1'; } catch { /* offline-safe */ }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  try { localStorage.setItem('stepwords:muted', value ? '1' : '0'); } catch { /* offline-safe */ }
}

export function isMuted() {
  return muted;
}

function tone(freq, ms, type = 'sine', gain = 0.08, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + when;
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start(t);
  osc.stop(t + ms / 1000);
}

export const sfx = {
  click() { tone(660, 60, 'triangle', 0.05); },
  place() { tone(520, 80, 'triangle', 0.07); tone(780, 90, 'triangle', 0.05, 0.05); },
  good() { tone(523, 110, 'sine', 0.09); tone(659, 110, 'sine', 0.09, 0.09); tone(784, 160, 'sine', 0.09, 0.18); },
  bad() { tone(220, 140, 'sawtooth', 0.05); tone(175, 180, 'sawtooth', 0.05, 0.1); },
  hint() { tone(880, 90, 'sine', 0.06); tone(1174, 130, 'sine', 0.06, 0.08); },
  win() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 180, 'sine', 0.09, i * 0.12));
  },
  level() {
    [392, 523, 659].forEach((f, i) => tone(f, 140, 'sine', 0.08, i * 0.1));
  },
};
