import {
  BASE_SPEED_TILES_PER_SEC,
  DIR,
  DIR_VECTOR,
  GHOST_MODE,
  OPPOSITE_DIR,
  TIE_BREAK_ORDER,
} from '../core/constants.js';

const FRIGHT_BASE_DIRS = [DIR.RIGHT, DIR.DOWN, DIR.LEFT, DIR.UP];

/**
 * Base GhostController implementing deterministic arcade movement,
 * intersection decision making, tunnel penalties, red-zone no-up rules,
 * ghost house entry/exit, and frightened PRNG navigation.
 * Each concrete ghost AI subclass implements computeChaseTarget(context).
 */
export class GhostController {
  constructor(ghost, rng) {
    this.ghost = ghost;
    this.rng = rng;
  }

  /**
   * Override in BlinkyAI, PinkyAI, InkyAI, ClydeAI.
   */
  computeChaseTarget(_context) {
    return { ...this.ghost.scatterTarget };
  }

  getTargetTile(context) {
    const { ghost } = this;
    if (ghost.mode === GHOST_MODE.EATEN) {
      const door = context.maze.ghostHouseDoor;
      return {
        x: Math.floor(door.exitTarget.x),
        y: Math.floor(door.exitTarget.y),
      };
    }
    if (ghost.mode === GHOST_MODE.SCATTER) {
      return { ...ghost.scatterTarget };
    }
    if (ghost.mode === GHOST_MODE.CHASE) {
      return this.computeChaseTarget(context);
    }
    return { ...ghost.scatterTarget };
  }

  getSpeedRatio(levelConfig, maze) {
    const { ghost } = this;
    if (ghost.mode === GHOST_MODE.EATEN || ghost.mode === GHOST_MODE.ENTERING_HOUSE) {
      return 1.95;
    }
    if (ghost.mode === GHOST_MODE.IN_HOUSE || ghost.mode === GHOST_MODE.EXITING_HOUSE) {
      return 0.45;
    }
    if (maze.isTunnel(ghost.tileX, ghost.tileY)) {
      return levelConfig.ghostTunnelSpeed;
    }
    if (ghost.mode === GHOST_MODE.FRIGHTENED) {
      return levelConfig.ghostFrightSpeed;
    }
    if (ghost.elroyStage === 2) {
      return levelConfig.elroy2Speed;
    }
    if (ghost.elroyStage === 1) {
      return levelConfig.elroy1Speed;
    }
    return levelConfig.ghostSpeed;
  }

  update(dt, context) {
    const { ghost } = this;
    const { maze, levelConfig } = context;

    ghost.animPhase = (ghost.animPhase + dt * 8) % (Math.PI * 2);

    const speedRatio = this.getSpeedRatio(levelConfig, maze);
    const step = speedRatio * BASE_SPEED_TILES_PER_SEC * dt;
    if (step <= 0) return;

    if (ghost.mode === GHOST_MODE.IN_HOUSE) {
      this._updateInHouse(step, maze);
      return;
    }

    if (ghost.mode === GHOST_MODE.EXITING_HOUSE) {
      this._updateExitingHouse(step, context);
      return;
    }

    if (ghost.mode === GHOST_MODE.ENTERING_HOUSE) {
      this._updateEnteringHouse(step);
      return;
    }

    this._updateCorridorMovement(step, context);
  }

  _updateInHouse(step, maze) {
    const { ghost } = this;
    const centerY = maze.ghostHouseDoor.interiorY + 0.5;
    const minY = centerY - 0.35;
    const maxY = centerY + 0.35;

    if (ghost.dir !== DIR.UP && ghost.dir !== DIR.DOWN) {
      ghost.dir = DIR.DOWN;
    }

    const vec = DIR_VECTOR[ghost.dir];
    ghost.y += vec.dy * step;
    if (ghost.y <= minY) {
      ghost.y = minY;
      ghost.dir = DIR.DOWN;
    } else if (ghost.y >= maxY) {
      ghost.y = maxY;
      ghost.dir = DIR.UP;
    }
  }

  _updateExitingHouse(step, context) {
    const { ghost } = this;
    const { maze, globalMode } = context;
    const door = maze.ghostHouseDoor;
    const targetX = door.centerX + 0.5; // 14.0
    const exitY = door.exitTarget.y + 0.5; // door.y - 0.5

    // Step 1: Center horizontally inside the house
    if (Math.abs(ghost.x - targetX) > step) {
      ghost.x += Math.sign(targetX - ghost.x) * step;
      ghost.dir = ghost.x < targetX ? DIR.RIGHT : DIR.LEFT;
      return;
    }
    ghost.x = targetX;

    // Step 2: Move upward through the door
    if (ghost.y - exitY > step) {
      ghost.y -= step;
      ghost.dir = DIR.UP;
      return;
    }

    // Reached outside exit tile!
    ghost.y = exitY;
    ghost.dir = DIR.LEFT;
    ghost.lastDecisionTile = null;
    ghost.reversePending = false;
    ghost.mode = ghost.frightenedVisual ? GHOST_MODE.FRIGHTENED : globalMode;
  }

  _updateEnteringHouse(step) {
    const { ghost } = this;
    const targetX = ghost.homeSlot.x;
    const targetY = ghost.homeSlot.y;

    // Descend first to interior Y, then slide to personal slot X
    if (Math.abs(ghost.y - targetY) > step) {
      ghost.y += Math.sign(targetY - ghost.y) * step;
      ghost.dir = DIR.DOWN;
      return;
    }
    ghost.y = targetY;

    if (Math.abs(ghost.x - targetX) > step) {
      ghost.x += Math.sign(targetX - ghost.x) * step;
      ghost.dir = ghost.x < targetX ? DIR.RIGHT : DIR.LEFT;
      return;
    }

    ghost.x = targetX;
    ghost.frightenedVisual = false;
    ghost.frightenedFlashing = false;
    ghost.mode = GHOST_MODE.EXITING_HOUSE;
    ghost.dir = DIR.UP;
  }

  _updateCorridorMovement(step, context) {
    const { ghost } = this;
    const { maze } = context;

    // Check if EATEN eyes reached the door entrance
    if (ghost.mode === GHOST_MODE.EATEN) {
      const door = maze.ghostHouseDoor;
      const enterX = door.centerX + 0.5;
      const enterY = door.exitTarget.y + 0.5;
      if (
        Math.abs(ghost.x - enterX) <= Math.max(0.22, step * 1.1) &&
        Math.abs(ghost.y - enterY) <= Math.max(0.22, step * 1.1)
      ) {
        ghost.x = enterX;
        ghost.y = enterY;
        ghost.mode = GHOST_MODE.ENTERING_HOUSE;
        ghost.dir = DIR.DOWN;
        ghost.lastDecisionTile = null;
        return;
      }
    }

    let remaining = step;
    let safety = 0;

    while (remaining > 1e-6 && safety < 4) {
      safety++;
      const tx = ghost.tileX;
      const ty = ghost.tileY;
      const cx = tx + 0.5;
      const cy = ty + 0.5;
      const tileKey = `${tx},${ty}`;

      const vec = DIR_VECTOR[ghost.dir];
      const distToCenter =
        vec.dx !== 0
          ? (cx - ghost.x) * vec.dx
          : vec.dy !== 0
            ? (cy - ghost.y) * vec.dy
            : 0;

      // If approaching or at center of current tile and haven't decided here yet
      if (ghost.lastDecisionTile !== tileKey && distToCenter >= -1e-5 && distToCenter <= remaining + 1e-5) {
        // Advance to tile center
        if (distToCenter > 0) {
          ghost.x += vec.dx * distToCenter;
          ghost.y += vec.dy * distToCenter;
          remaining -= distToCenter;
        }
        ghost.x = cx;
        ghost.y = cy;

        // Handle pending global reversal or intersection choice
        if (ghost.reversePending && ghost.mode !== GHOST_MODE.EATEN) {
          const rev = OPPOSITE_DIR[ghost.dir];
          const revVec = DIR_VECTOR[rev];
          if (maze.isWalkableForGhost(tx + revVec.dx, ty + revVec.dy)) {
            ghost.dir = rev;
          } else {
            ghost.dir = this.chooseDirectionAtTile(tx, ty, context);
          }
          ghost.reversePending = false;
        } else {
          ghost.dir = this.chooseDirectionAtTile(tx, ty, context);
        }

        ghost.lastDecisionTile = tileKey;
      } else {
        // Move straight along current axis toward next tile
        const activeVec = DIR_VECTOR[ghost.dir];
        ghost.x += activeVec.dx * remaining;
        ghost.y += activeVec.dy * remaining;
        remaining = 0;

        // Tunnel horizontal wrap
        if (ghost.x < 0) {
          ghost.x += maze.width;
          ghost.lastDecisionTile = null;
        } else if (ghost.x >= maze.width) {
          ghost.x -= maze.width;
          ghost.lastDecisionTile = null;
        }
      }
    }
  }

  chooseDirectionAtTile(tx, ty, context) {
    const { ghost } = this;
    const { maze } = context;
    const reverseDir = OPPOSITE_DIR[ghost.dir];
    const restrictUp =
      (ghost.mode === GHOST_MODE.CHASE || ghost.mode === GHOST_MODE.SCATTER) &&
      maze.isRedZone(tx, ty);

    const legalDirs = [];
    for (const dir of TIE_BREAK_ORDER) {
      if (dir === reverseDir) continue;
      if (restrictUp && dir === DIR.UP) continue;
      const vec = DIR_VECTOR[dir];
      if (maze.isWalkableForGhost(tx + vec.dx, ty + vec.dy)) {
        legalDirs.push(dir);
      }
    }

    // Failsafe if ever boxed in (should never happen in validated mazes)
    if (legalDirs.length === 0) {
      const revVec = DIR_VECTOR[reverseDir];
      if (maze.isWalkableForGhost(tx + revVec.dx, ty + revVec.dy)) {
        return reverseDir;
      }
      return ghost.dir;
    }

    if (legalDirs.length === 1) {
      if (ghost.mode !== GHOST_MODE.FRIGHTENED) {
        ghost.targetTile = this.getTargetTile(context);
      }
      return legalDirs[0];
    }

    if (ghost.mode === GHOST_MODE.FRIGHTENED) {
      const pick = FRIGHT_BASE_DIRS[this.rng.nextInt(4)];
      if (legalDirs.includes(pick)) return pick;
      // Fallback clockwise / priority order
      for (const candidate of TIE_BREAK_ORDER) {
        if (legalDirs.includes(candidate)) return candidate;
      }
      return legalDirs[0];
    }

    const target = this.getTargetTile(context);
    ghost.targetTile = target;

    let bestDir = legalDirs[0];
    let bestDistSq = Infinity;

    for (const dir of TIE_BREAK_ORDER) {
      if (!legalDirs.includes(dir)) continue;
      const vec = DIR_VECTOR[dir];
      const nx = tx + vec.dx;
      const ny = ty + vec.dy;
      const dx = nx - target.x;
      const dy = ny - target.y;
      const distSq = dx * dx + dy * dy;
      // Strict '<' preserves Up > Left > Down > Right tie-breaking
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        bestDir = dir;
      }
    }

    return bestDir;
  }
}
