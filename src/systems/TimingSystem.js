import { GHOST_MODE } from '../core/constants.js';

/**
 * Manages Scatter/Chase wave schedules (paused during Frightened mode),
 * Frightened countdown & warning flashes, and Time Attack countdowns.
 */
export class TimingSystem {
  constructor() {
    this.resetForLevel([]);
  }

  resetForLevel(waveSchedule) {
    this.waveSchedule = waveSchedule;
    this.resetWaves();
    this.frightTimer = 0;
    this.frightTotal = 0;
    this.frightFlashes = 0;
    this.isFrightenedActive = false;
  }

  resetWaves() {
    this.waveIndex = 0;
    this.waveTimer = 0;
    this.globalMode =
      this.waveSchedule[0]?.mode || GHOST_MODE.SCATTER;
  }

  startFrightened(duration, flashes) {
    if (duration <= 0) {
      this.isFrightenedActive = false;
      this.frightTimer = 0;
      return false;
    }
    this.isFrightenedActive = true;
    this.frightTotal = duration;
    this.frightTimer = duration;
    this.frightFlashes = flashes;
    return true;
  }

  clearFrightened() {
    this.isFrightenedActive = false;
    this.frightTimer = 0;
  }

  /**
   * Returns { modeChanged: boolean, frightEnded: boolean, isFlashing: boolean }
   */
  update(dt) {
    let modeChanged = false;
    let frightEnded = false;
    let isFlashing = false;

    if (this.isFrightenedActive) {
      this.frightTimer -= dt;
      // Flash during the final 30% (or up to 2.0s) of frightened time
      const flashWindow = Math.min(2.0, this.frightTotal * 0.38);
      if (this.frightTimer <= flashWindow && this.frightFlashes > 0) {
        const elapsedInFlash = flashWindow - Math.max(0, this.frightTimer);
        const stepDur = flashWindow / (this.frightFlashes * 2);
        isFlashing = Math.floor(elapsedInFlash / stepDur) % 2 === 0;
      }

      if (this.frightTimer <= 0) {
        this.isFrightenedActive = false;
        this.frightTimer = 0;
        frightEnded = true;
      }
      // Scatter/Chase timer pauses during Frightened mode
      return { modeChanged, frightEnded, isFlashing };
    }

    const currentWave = this.waveSchedule[this.waveIndex];
    if (currentWave && Number.isFinite(currentWave.duration)) {
      this.waveTimer += dt;
      if (this.waveTimer >= currentWave.duration) {
        this.waveTimer -= currentWave.duration;
        if (this.waveIndex < this.waveSchedule.length - 1) {
          this.waveIndex++;
          const nextWave = this.waveSchedule[this.waveIndex];
          if (nextWave.mode !== this.globalMode) {
            this.globalMode = nextWave.mode;
            modeChanged = true;
          }
        }
      }
    }

    return { modeChanged, frightEnded, isFlashing };
  }
}
