// Procedural harbour sound: no audio files, everything is synthesised.
// Waves are filtered noise, gulls are little pitch bends, the reel clicks.

export class HarbourAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambient = null;
  }

  ensure() {
    if (this.ctx || typeof window === "undefined") return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  noiseBuffer(seconds = 2) {
    const rate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, rate * seconds, rate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.94 + white * 0.06; // brown-ish, soft like water
      data[i] = last * 3.2;
    }
    return buffer;
  }

  startWaves() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
    this.ambient = { src, filter, gain };
  }

  setWeather(id) {
    if (!this.ambient) return;
    const target = id === "squall" ? 900 : id === "chop" ? 620 : 420;
    this.ambient.filter.frequency.linearRampToValueAtTime(
      target, this.ctx.currentTime + 1.5);
    this.ambient.gain.gain.linearRampToValueAtTime(
      id === "squall" ? 0.1 : 0.05, this.ctx.currentTime + 1.5);
  }

  tone(freq, dur, { type = "sine", gain = 0.16, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  splash(size = 1) {
    if (!this.ctx || this.muted) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.5);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 900 * size;
    filter.Q.value = 0.8;
    const g = this.ctx.createGain();
    const t0 = this.ctx.currentTime;
    g.gain.setValueAtTime(0.22 * size, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    src.stop(t0 + 0.5);
  }

  cast() { this.tone(320, 0.28, { type: "triangle", gain: 0.05, slide: 520 }); }
  plop() { this.splash(0.55); this.tone(210, 0.16, { gain: 0.1, slide: -110 }); }
  nibble() { this.tone(1180, 0.07, { type: "square", gain: 0.045 }); }
  bite() {
    this.tone(880, 0.12, { type: "square", gain: 0.09 });
    this.tone(1320, 0.16, { type: "square", gain: 0.09, delay: 0.1 });
  }
  hook() { this.splash(0.9); this.tone(520, 0.2, { type: "triangle", gain: 0.14, slide: 260 }); }
  reelClick() { this.tone(1900 + Math.random() * 500, 0.03, { type: "square", gain: 0.028 }); }
  snap() {
    this.tone(1500, 0.1, { type: "sawtooth", gain: 0.12, slide: -1250 });
    this.splash(0.7);
  }
  escape() { this.splash(1.1); this.tone(392, 0.35, { type: "triangle", gain: 0.1, slide: -140 }); }
  coin() {
    this.tone(1568, 0.14, { gain: 0.09 });
    this.tone(2093, 0.22, { gain: 0.09, delay: 0.07 });
  }
  catchChime(rarityRank) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    const count = 3 + Math.min(2, rarityRank);
    for (let i = 0; i < count; i++) {
      this.tone(notes[i], 0.42, { type: "triangle", gain: 0.13, delay: i * 0.09 });
    }
    this.splash(0.8);
  }
  gull() {
    const base = 1150 + Math.random() * 350;
    this.tone(base, 0.32, { type: "sawtooth", gain: 0.022, slide: -420 });
    this.tone(base * 0.94, 0.26, { type: "sawtooth", gain: 0.018, slide: -360, delay: 0.36 });
  }
  bell() {
    this.tone(659.25, 1.4, { gain: 0.07 });
    this.tone(987.77, 1.1, { gain: 0.035, delay: 0.02 });
  }
}
