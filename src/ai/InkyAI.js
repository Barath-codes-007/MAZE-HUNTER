import { DIR, DIR_VECTOR } from '../core/constants.js';
import { GhostController } from './GhostController.js';

/**
 * INKY ("Bashful") — Vector Tactician
 * Computes a pivot 2 tiles ahead of the player (including the UP quirk
 * if enabled), draws a vector from Blinky's tile to that pivot, and
 * doubles it to create flanking pincer maneuvers.
 */
export class InkyAI extends GhostController {
  computeChaseTarget({ player, blinky, settings }) {
    const dir = player.facing || player.dir || DIR.LEFT;
    const vec = DIR_VECTOR[dir] || DIR_VECTOR[DIR.LEFT];
    const px = player.tileX;
    const py = player.tileY;

    const authenticUpBug = settings?.authenticOverflowBug ?? true;
    const pivotX = dir === DIR.UP && authenticUpBug ? px - 2 : px + vec.dx * 2;
    const pivotY = dir === DIR.UP && authenticUpBug ? py - 2 : py + vec.dy * 2;

    const bx = blinky ? blinky.tileX : px;
    const by = blinky ? blinky.tileY : py;

    return {
      x: 2 * pivotX - bx,
      y: 2 * pivotY - by,
    };
  }
}
