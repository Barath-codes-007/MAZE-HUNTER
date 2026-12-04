import { DIR, DIR_VECTOR } from '../core/constants.js';
import { GhostController } from './GhostController.js';

/**
 * PINKY ("Speedy") — Ambush Flanker
 * Targets 4 tiles ahead of the player's facing direction.
 * Includes the authentic original arcade UP-direction overflow quirk
 * (-4 X, -4 Y) when authenticUpBug is enabled in settings.
 */
export class PinkyAI extends GhostController {
  computeChaseTarget({ player, settings }) {
    const dir = player.facing || player.dir || DIR.LEFT;
    const vec = DIR_VECTOR[dir] || DIR_VECTOR[DIR.LEFT];
    const tx = player.tileX;
    const ty = player.tileY;

    const authenticUpBug = settings?.authenticOverflowBug ?? true;
    if (dir === DIR.UP && authenticUpBug) {
      return { x: tx - 4, y: ty - 4 };
    }

    return {
      x: tx + vec.dx * 4,
      y: ty + vec.dy * 4,
    };
  }
}
