/**
 * Original procedural Web Audio API arcade synthesizer for MAZE HUNTER.
 * Zero external or copyrighted audio files required.
 */
export class WebAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.volume = 0.7;
    this.muted = false;
    this.chompToggle = false;
    this.sirenOsc = null;
    this.sirenGain = null;
    this.sirenPhase = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  _tone({
    type = 'square',
    freqStart = 440,
    freqEnd = 440,
    duration = 0.1,
    gain = 0.18,
    delay = 0,
  }) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted || this.volume <= 0.001) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        now + duration
      );
    }

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playMenuHover() {
    this._tone({ type: 'triangle', freqStart: 520, freqEnd: 620, duration: 0.04, gain: 0.08 });
  }

  playMenuSelect() {
    this._tone({ type: 'square', freqStart: 440, freqEnd: 660, duration: 0.07, gain: 0.12 });
    this._tone({ type: 'square', freqStart: 660, freqEnd: 880, duration: 0.09, gain: 0.12, delay: 0.06 });
  }

  playIntroFanfare() {
    const notes = [330, 440, 523.25, 659.25, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({
        type: 'triangle',
        freqStart: n,
        freqEnd: n,
        duration: idx === notes.length - 1 ? 0.28 : 0.11,
        gain: 0.16,
        delay: idx * 0.11,
      });
    });
  }

  playPelletChomp() {
    this.chompToggle = !this.chompToggle;
    const f1 = this.chompToggle ? 290 : 390;
    const f2 = this.chompToggle ? 420 : 250;
    this._tone({ type: 'triangle', freqStart: f1, freqEnd: f2, duration: 0.055, gain: 0.14 });
  }

  playEnergizerPickup() {
    this._tone({ type: 'sawtooth', freqStart: 220, freqEnd: 880, duration: 0.22, gain: 0.15 });
    this._tone({ type: 'square', freqStart: 440, freqEnd: 1120, duration: 0.2, gain: 0.1, delay: 0.04 });
  }

  playFrightenedPulse() {
    this._tone({ type: 'sine', freqStart: 320, freqEnd: 460, duration: 0.14, gain: 0.07 });
  }

  playGhostEaten() {
    this._tone({ type: 'square', freqStart: 340, freqEnd: 1320, duration: 0.22, gain: 0.2 });
    this._tone({ type: 'triangle', freqStart: 680, freqEnd: 1560, duration: 0.18, gain: 0.14, delay: 0.05 });
  }

  playBonusPickup() {
    [587.33, 783.99, 1046.5].forEach((freq, i) => {
      this._tone({ type: 'triangle', freqStart: freq, freqEnd: freq, duration: 0.09, gain: 0.16, delay: i * 0.065 });
    });
  }

  playExtraLife() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    seq.forEach((f, i) => {
      this._tone({ type: 'square', freqStart: f, freqEnd: f, duration: 0.09, gain: 0.15, delay: i * 0.085 });
    });
  }

  playPlayerDeath() {
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const f = 640 - i * 62;
      this._tone({
        type: 'sawtooth',
        freqStart: f,
        freqEnd: Math.max(90, f - 45),
        duration: 0.11,
        gain: 0.16,
        delay: i * 0.095,
      });
    }
    this._tone({ type: 'square', freqStart: 180, freqEnd: 65, duration: 0.22, gain: 0.18, delay: steps * 0.095 });
  }

  playLevelClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this._tone({
        type: 'triangle',
        freqStart: f,
        freqEnd: f,
        duration: i === notes.length - 1 ? 0.35 : 0.1,
        gain: 0.18,
        delay: i * 0.09,
      });
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, i) => {
      this._tone({
        type: 'square',
        freqStart: f,
        freqEnd: f,
        duration: i === notes.length - 1 ? 0.45 : 0.12,
        gain: 0.14,
        delay: i * 0.11,
      });
    });
  }

  playGameOver() {
    const notes = [392, 349.23, 329.63, 261.63];
    notes.forEach((f, i) => {
      this._tone({
        type: 'sawtooth',
        freqStart: f,
        freqEnd: f * 0.94,
        duration: i === notes.length - 1 ? 0.45 : 0.18,
        gain: 0.14,
        delay: i * 0.19,
      });
    });
  }

  updateAmbient(dt, { isPlaying, isFrightened, dotsRatio }) {
    if (!isPlaying || this.muted || !this.ctx || this.volume <= 0.001) return;
    this.sirenPhase += dt;
    const interval = isFrightened ? 0.24 : Math.max(0.24, 0.55 - (1 - dotsRatio) * 0.28);
    if (this.sirenPhase >= interval) {
      this.sirenPhase = 0;
      if (isFrightened) {
        this._tone({ type: 'sine', freqStart: 300, freqEnd: 460, duration: 0.11, gain: 0.055 });
      } else {
        const base = 135 + (1 - dotsRatio) * 110;
        this._tone({ type: 'sine', freqStart: base, freqEnd: base + 38, duration: 0.14, gain: 0.04 });
      }
    }
  }
}
