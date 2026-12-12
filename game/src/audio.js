// Emberfall sound: tiny synthesized WebAudio blips, no audio files.
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur, type, gain, slideTo) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (err) { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  play: () => tone(520, 0.12, "triangle", 0.08, 780),
  hit: () => tone(160, 0.16, "sawtooth", 0.1, 70),
  block: () => tone(300, 0.14, "square", 0.05, 220),
  hurt: () => tone(220, 0.22, "sawtooth", 0.1, 110),
  draw: () => tone(700, 0.07, "sine", 0.05, 900),
  gold: () => { tone(990, 0.1, "sine", 0.07); setTimeout(() => tone(1320, 0.14, "sine", 0.07), 70); },
  heal: () => tone(440, 0.3, "sine", 0.07, 660),
  die: () => tone(320, 0.5, "triangle", 0.1, 60),
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.09), i * 130)); },
  click: () => tone(640, 0.05, "sine", 0.04),
};
