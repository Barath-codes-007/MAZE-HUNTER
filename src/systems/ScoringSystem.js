import { SCORING } from '../core/constants.js';

export class ScoringSystem {
  constructor(eventBus, highScore = 0) {
    this.eventBus = eventBus;
    this.highScore = highScore;
    this.resetRun();
  }

  resetRun() {
    this.score = 0;
    this.extraLifeAwarded = false;
    this.ghostComboIndex = 0;
    this.maxGhostCombo = 0;
    this.pelletsEatenRun = 0;
    this.energizersEatenRun = 0;
    this.ghostsEatenRun = 0;
    this.bonusesCollectedRun = 0;
    this.livesLostThisStage = 0;
    this.popups = [];
  }

  setHighScore(highScore) {
    this.highScore = Math.max(this.highScore, highScore || 0);
  }

  addPoints(points, popupPos = null, label = null) {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }

    if (popupPos) {
      this.popups.push({
        x: popupPos.x,
        y: popupPos.y,
        text: label || `${points}`,
        timer: 1.0,
        maxTimer: 1.0,
      });
    }

    if (!this.extraLifeAwarded && this.score >= SCORING.EXTRA_LIFE_THRESHOLD) {
      this.extraLifeAwarded = true;
      this.eventBus.emit('extraLife', { score: this.score });
    }
  }

  onPelletEaten(pos) {
    this.pelletsEatenRun++;
    this.addPoints(SCORING.PELLET);
    this.eventBus.emit('pelletEaten', { pos, score: this.score });
  }

  onEnergizerEaten(pos) {
    this.energizersEatenRun++;
    this.ghostComboIndex = 0;
    this.addPoints(SCORING.ENERGIZER);
    this.eventBus.emit('energizerEaten', { pos, score: this.score });
  }

  onGhostEaten(ghost) {
    const idx = Math.min(this.ghostComboIndex, SCORING.GHOST_COMBO.length - 1);
    const points = SCORING.GHOST_COMBO[idx];
    this.ghostComboIndex++;
    this.ghostsEatenRun++;
    this.maxGhostCombo = Math.max(this.maxGhostCombo, this.ghostComboIndex);
    this.addPoints(points, { x: ghost.x, y: ghost.y }, `${points}`);
    this.eventBus.emit('ghostEaten', {
      ghostId: ghost.id,
      points,
      combo: this.ghostComboIndex,
      pos: { x: ghost.x, y: ghost.y },
    });
    return points;
  }

  onBonusCollected(bonus) {
    this.bonusesCollectedRun++;
    this.addPoints(bonus.points, { x: bonus.x, y: bonus.y }, `${bonus.points}`);
    this.eventBus.emit('bonusCollected', { bonus, score: this.score });
  }

  updatePopups(dt) {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].timer -= dt;
      this.popups[i].y -= dt * 0.6;
      if (this.popups[i].timer <= 0) {
        this.popups.splice(i, 1);
      }
    }
  }
}
