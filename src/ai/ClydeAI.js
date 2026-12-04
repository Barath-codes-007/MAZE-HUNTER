import { GhostController } from './GhostController.js';

/**
 * CLYDE ("Pokey") — Distance-Dependent Guard
 * Chases the player's tile directly when Euclidean distance >= 8 tiles;
 * retreats to his bottom-left Scatter corner when closer than 8 tiles.
 */
export class ClydeAI extends GhostController {
  computeChaseTarget({ player }) {
    const dx = this.ghost.tileX - player.tileX;
    const dy = this.ghost.tileY - player.tileY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= 64) {
      return {
        x: player.tileX,
        y: player.tileY,
      };
    }

    return { ...this.ghost.scatterTarget };
  }
}
