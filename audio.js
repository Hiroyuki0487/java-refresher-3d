// Procedural Web Audio sound effects (zero external assets)
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.08, delay = 0, slideTo = null) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  jump() {
    this.unlock();
    this.tone(240, 0.14, 'triangle', 0.07, 0, 520);
  }

  dash() {
    this.unlock();
    this.tone(420, 0.16, 'sawtooth', 0.04, 0, 140);
    this.tone(680, 0.12, 'sine', 0.035, 0.02, 220);
  }

  openNode() {
    this.unlock();
    this.tone(523.25, 0.12, 'sine', 0.06, 0);
    this.tone(659.25, 0.16, 'sine', 0.06, 0.055);
  }

  correct(streak = 1) {
    this.unlock();
    const boost = Math.min(streak - 1, 6) * 25;
    this.tone(523.25 + boost, 0.16, 'triangle', 0.08, 0);
    this.tone(659.25 + boost, 0.18, 'triangle', 0.08, 0.065);
    this.tone(783.99 + boost, 0.28, 'sine', 0.09, 0.13);
  }

  wrong() {
    this.unlock();
    this.tone(220, 0.18, 'sawtooth', 0.055, 0, 170);
    this.tone(165, 0.26, 'sawtooth', 0.055, 0.09, 120);
  }

  bossHit() {
    this.unlock();
    this.tone(180, 0.22, 'sawtooth', 0.08, 0, 90);
    this.tone(587.33, 0.15, 'triangle', 0.07, 0.04);
    this.tone(880, 0.22, 'sine', 0.07, 0.1);
  }

  fanfare() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, i === notes.length - 1 ? 0.55 : 0.18, 'triangle', 0.09, i * 0.085);
    });
    this.tone(1318.5, 0.6, 'sine', 0.05, 0.34);
  }

  click() {
    this.unlock();
    this.tone(620, 0.05, 'sine', 0.035, 0);
  }

  teleport() {
    this.unlock();
    this.tone(330, 0.25, 'sine', 0.06, 0, 880);
    this.tone(440, 0.28, 'triangle', 0.045, 0.05, 1100);
  }
}
