import { GAME_MODE } from '../core/constants.js';
import { ACHIEVEMENTS } from '../data/achievements.js';

export class AchievementTracker {
  constructor(storage, eventBus, onUnlock) {
    this.storage = storage;
    this.eventBus = eventBus;
    this.onUnlock = onUnlock;
    this._bindEvents();
  }

  _tryUnlock(id) {
    if (this.storage.unlockAchievement(id)) {
      const meta = ACHIEVEMENTS.find((a) => a.id === id);
      if (meta) {
        this.onUnlock?.(meta);
        this.eventBus.emit('achievementUnlocked', meta);
      }
    }
  }

  _bindEvents() {
    this.eventBus.on('extraLife', () => {
      this._tryUnlock('high_scorer_10k');
    });

    this.eventBus.on('ghostEaten', ({ combo }) => {
      if (combo >= 4) {
        this._tryUnlock('quad_hunter');
      }
      if (this.storage.data.stats.totalGhostsEaten + 1 >= 50) {
        this._tryUnlock('ghost_50');
      }
    });

    this.eventBus.on('pelletEaten', () => {
      if (this.storage.data.stats.totalPellets + 1 >= 1000) {
        this._tryUnlock('pellet_1000');
      }
    });

    this.eventBus.on('levelCleared', ({ level, flawless, mode }) => {
      this._tryUnlock('first_clear');
      if (flawless) this._tryUnlock('flawless_stage');
      if (mode === GAME_MODE.ENDLESS && level >= 5) {
        this._tryUnlock('endless_5');
      }
    });

    this.eventBus.on('victory', ({ mode, timeRemaining }) => {
      if (mode === GAME_MODE.TIME_ATTACK && timeRemaining >= 20) {
        this._tryUnlock('time_master');
      }
      if (mode === GAME_MODE.CHALLENGE) {
        this._tryUnlock('challenge_victor');
      }
    });
  }

  checkRunTotals(summary) {
    if (summary.score >= 10000) this._tryUnlock('high_scorer_10k');
    if (summary.bonusesCollected >= 3) this._tryUnlock('fruit_connoisseur');
    if (this.storage.data.stats.totalPellets >= 1000) this._tryUnlock('pellet_1000');
    if (this.storage.data.stats.totalGhostsEaten >= 50) this._tryUnlock('ghost_50');
  }
}
