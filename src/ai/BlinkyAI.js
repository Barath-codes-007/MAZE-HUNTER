import { GhostController } from './GhostController.js';

/**
 * BLINKY ("Shadow") — Direct Pursuer
 * Targets the player's current tile directly in Chase mode.
 * Also supports Cruise Elroy: when active, Blinky ignores Scatter mode
 * and directly pursues the player even during Scatter waves.
 */
export class BlinkyAI extends GhostController {
  getTargetTile(context) {
    if (this.ghost.elroyStage > 0 && this.ghost.mode === 'SCATTER') {
      return this.computeChaseTarget(context);
    }
    return super.getTargetTile(context);
  }

  computeChaseTarget({ player }) {
    return {
      x: player.tileX,
      y: player.tileY,
    };
  }
}
