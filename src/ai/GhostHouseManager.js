import { GHOST_ID, GHOST_MODE } from '../core/constants.js';

const RELEASE_PRIORITY = [GHOST_ID.PINKY, GHOST_ID.INKY, GHOST_ID.CLYDE];

/**
 * Implements authentic arcade ghost house release mechanics:
 * 1. Personal dot counters (active one at a time: Pinky -> Inky -> Clyde)
 * 2. Post-death global dot counter (7 / 17 / 32)
 * 3. Inactivity failsafe timer (4s levels 1-4, 3s levels 5+)
 */
export class GhostHouseManager {
  constructor() {
    this.resetForLevel({ pinky: 0, inky: 30, clyde: 60 }, 4.0);
  }

  resetForLevel(personalLimits, inactivityTimeout) {
    this.personalLimits = { ...personalLimits };
    this.personalCounters = { pinky: 0, inky: 0, clyde: 0 };
    this.useGlobalCounter = false;
    this.globalCounter = 0;
    this.globalLimits = { pinky: 7, inky: 17, clyde: 32 };
    this.inactivityTimeout = inactivityTimeout;
    this.inactivityTimer = 0;
  }

  onLifeLost() {
    this.useGlobalCounter = true;
    this.globalCounter = 0;
    this.inactivityTimer = 0;
  }

  onDotEaten(ghostMap) {
    this.inactivityTimer = 0;

    if (this.useGlobalCounter) {
      this.globalCounter++;
      this._checkGlobalRelease(ghostMap);
      return;
    }

    // Increment only the highest-priority ghost currently inside the house
    for (const id of RELEASE_PRIORITY) {
      const ghost = ghostMap[id];
      if (ghost && ghost.mode === GHOST_MODE.IN_HOUSE) {
        this.personalCounters[id]++;
        if (this.personalCounters[id] >= this.personalLimits[id]) {
          this._releaseGhost(ghost);
        }
        break;
      }
    }
  }

  update(dt, ghostMap) {
    // Immediate release check for 0-limit ghosts (e.g., Pinky on Level 1, all on Level 3+)
    if (!this.useGlobalCounter) {
      for (const id of RELEASE_PRIORITY) {
        const ghost = ghostMap[id];
        if (ghost && ghost.mode === GHOST_MODE.IN_HOUSE) {
          if (this.personalCounters[id] >= this.personalLimits[id]) {
            this._releaseGhost(ghost);
          }
          break;
        }
      }
    }

    const anyInside = RELEASE_PRIORITY.some(
      (id) => ghostMap[id] && ghostMap[id].mode === GHOST_MODE.IN_HOUSE
    );
    if (!anyInside) {
      this.inactivityTimer = 0;
      return;
    }

    this.inactivityTimer += dt;
    if (this.inactivityTimer >= this.inactivityTimeout) {
      this.inactivityTimer = 0;
      for (const id of RELEASE_PRIORITY) {
        const ghost = ghostMap[id];
        if (ghost && ghost.mode === GHOST_MODE.IN_HOUSE) {
          this._releaseGhost(ghost);
          break;
        }
      }
    }
  }

  _checkGlobalRelease(ghostMap) {
    if (
      this.globalCounter >= this.globalLimits.pinky &&
      ghostMap[GHOST_ID.PINKY]?.mode === GHOST_MODE.IN_HOUSE
    ) {
      this._releaseGhost(ghostMap[GHOST_ID.PINKY]);
    }
    if (
      this.globalCounter >= this.globalLimits.inky &&
      ghostMap[GHOST_ID.INKY]?.mode === GHOST_MODE.IN_HOUSE
    ) {
      this._releaseGhost(ghostMap[GHOST_ID.INKY]);
    }
    if (this.globalCounter >= this.globalLimits.clyde) {
      if (ghostMap[GHOST_ID.CLYDE]?.mode === GHOST_MODE.IN_HOUSE) {
        this._releaseGhost(ghostMap[GHOST_ID.CLYDE]);
      }
      // Once Clyde reaches 32, global counter deactivates
      this.useGlobalCounter = false;
    }
  }

  _releaseGhost(ghost) {
    ghost.mode = GHOST_MODE.EXITING_HOUSE;
    ghost.lastDecisionTile = null;
  }
}
