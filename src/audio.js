export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.musicStarted = false;
    this.musicGain = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  startMusic() {
    this.ensureContext();
    if (!this.ctx || this.musicStarted) return;
    this.musicStarted = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 320;

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicMuted ? 0 : 0.035;

    const osc1 = this.ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.value = 55; // A1 deep space hum

    const osc2 = this.ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = 82.41; // E2 fifth

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.musicGain);
    this.musicGain.connect(this.ctx.destination);

    osc1.start();
    osc2.start();
  }

  toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : 0.035, this.ctx.currentTime, 0.08);
    }
    return this.musicMuted;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, duration, type = "sine", volume = 0.08, endFreq = null) {
    if (this.muted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playClue() {
    this.tone(520, 0.14, "triangle", 0.09, 780);
    setTimeout(() => this.tone(880, 0.22, "sine", 0.07, 1040), 90);
  }

  playSwitch() {
    this.tone(300, 0.1, "square", 0.06, 540);
  }

  playUnlock() {
    this.tone(440, 0.15, "triangle", 0.08, 660);
    setTimeout(() => this.tone(660, 0.25, "triangle", 0.08, 990), 110);
  }

  playHit() {
    this.tone(180, 0.25, "sawtooth", 0.09, 60);
  }

  playLevelClear() {
    this.tone(392, 0.15, "triangle", 0.08, 523);
    setTimeout(() => this.tone(523, 0.15, "triangle", 0.08, 659), 110);
    setTimeout(() => this.tone(784, 0.3, "triangle", 0.08, 1046), 220);
  }
}
