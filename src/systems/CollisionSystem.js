import { GHOST_MODE } from '../core/constants.js';

export class CollisionSystem {
  /**
   * Checks player-vs-ghost collisions using tight Euclidean distance (< 0.58 tiles),
   * preventing unfair arcade frame-swap pass-throughs while keeping close escapes fair.
   */
  static checkGhostCollisions(player, ghosts) {
    if (player.invulnerableTimer > 0) return [];

    const hits = [];
    for (const ghost of ghosts) {
      if (
        ghost.mode === GHOST_MODE.IN_HOUSE ||
        ghost.mode === GHOST_MODE.EXITING_HOUSE ||
        ghost.mode === GHOST_MODE.ENTERING_HOUSE ||
        ghost.mode === GHOST_MODE.EATEN
      ) {
        continue;
      }

      const dx = Math.abs(player.x - ghost.x);
      const dy = Math.abs(player.y - ghost.y);
      const distSq = dx * dx + dy * dy;

      if (distSq < 0.58 * 0.58) {
        hits.push(ghost);
      }
    }
    return hits;
  }

  static checkBonusCollision(player, bonusState) {
    if (!bonusState || !bonusState.active) return false;
    const dx = player.x - bonusState.x;
    const dy = player.y - bonusState.y;
    return dx * dx + dy * dy < 0.72 * 0.72;
  }
}
