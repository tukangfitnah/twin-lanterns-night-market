// Synthesized sound for Twin Lanterns: no audio files, everything is a few
// oscillators shaped by hand. The context only starts after the player's
// first click or key press, as browsers require, and every cue degrades to
// silence if WebAudio is unavailable.

let ctx = null;
let master = null;
let muted = false;
let ambientNodes = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
    return true;
  } catch {
    ctx = null;
    return false;
  }
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export function isMuted() {
  return muted;
}

// A soft two-note pad with a slow breathing filter: night-market air, kept
// far under the cues so it never fights them.
function startAmbient() {
  if (!ctx || ambientNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 620;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 220;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  const notes = [196, 294, 392];
  const oscs = notes.map((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.value = freq;
    osc.detune.value = i * 4 - 4;
    osc.connect(filter);
    osc.start();
    return osc;
  });
  filter.connect(gain);
  gain.connect(master);
  lfo.start();
  ambientNodes = { oscs, lfo, gain };
}

function tone(freq, { at = 0, dur = 0.25, type = 'sine', vol = 0.2, slideTo = null } = {}) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// Found: a lantern chime that climbs with the player's streak.
export function playFound(streak = 0) {
  const base = 660 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, { dur: 0.35, type: 'sine', vol: 0.22 });
  tone(base * 1.5, { at: 0.07, dur: 0.4, type: 'sine', vol: 0.18 });
  tone(base * 2, { at: 0.14, dur: 0.45, type: 'triangle', vol: 0.1 });
}

// Wrong guess: a low wooden knock, felt more than heard.
export function playWrong() {
  tone(150, { dur: 0.18, type: 'triangle', vol: 0.22, slideTo: 92 });
  tone(75, { dur: 0.22, type: 'sine', vol: 0.18 });
}

// Hint: a soft two-note question.
export function playHint() {
  tone(880, { dur: 0.22, vol: 0.12 });
  tone(1174, { at: 0.12, dur: 0.3, vol: 0.12 });
}

export function playClick() {
  tone(520, { dur: 0.08, type: 'triangle', vol: 0.08 });
}

// Scene complete: a small pentatonic lantern-lighting arpeggio.
export function playWin() {
  [523, 587, 659, 784, 880, 1046].forEach((freq, i) => {
    tone(freq, { at: i * 0.11, dur: 0.55, type: 'sine', vol: 0.18 });
    tone(freq * 2, { at: i * 0.11, dur: 0.4, type: 'triangle', vol: 0.05 });
  });
}

export function playLose() {
  [392, 330, 262].forEach((freq, i) => {
    tone(freq, { at: i * 0.16, dur: 0.4, type: 'triangle', vol: 0.14 });
  });
}
