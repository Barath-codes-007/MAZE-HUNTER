import {
  BASE_SPEED_TILES_PER_SEC,
  DIR,
  DIR_VECTOR,
  OPPOSITE_DIR,
} from '../core/constants.js';

const CORNER_TOLERANCE = 0.44;

export class Player {
  constructor(maze) {
    this.maze = maze;
    this.lives = 3;
    this.invulnerableTimer = 0;
    this.reset(maze);
  }

  reset(maze = this.maze) {
    this.maze = maze;
    this.x = maze.playerSpawn.x + 0.5;
    this.y = maze.playerSpawn.y + 0.5;
    this.dir = DIR.LEFT;
    this.facing = DIR.LEFT;
    this.bufferedDir = DIR.NONE;
    this.isMoving = false;
    this.pauseFrames = 0;
    this.mouthPhase = 0;
    this.deathProgress = 0;
    this.invulnerableTimer = 0;
  }

  get tileX() {
    return this.maze.wrapX(Math.floor(this.x));
  }

  get tileY() {
    return Math.floor(this.y);
  }

  setInputDirection(dir) {
    if (!dir || dir === DIR.NONE) return;
    this.bufferedDir = dir;
  }

  applyEatPause(frames) {
    this.pauseFrames = Math.max(this.pauseFrames, frames);
  }

  canMoveInDir(dir, tx = this.tileX, ty = this.tileY) {
    const vec = DIR_VECTOR[dir];
    if (!vec) return false;
    return this.maze.isWalkableForPlayer(tx + vec.dx, ty + vec.dy);
  }

  update(dt, speedRatio) {
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }

    if (this.pauseFrames > 0) {
      this.pauseFrames--;
      return;
    }

    const step = speedRatio * BASE_SPEED_TILES_PER_SEC * dt;
    if (step <= 0) return;

    const tx = this.tileX;
    const ty = this.tileY;
    const cx = tx + 0.5;
    const cy = ty + 0.5;

    // 1. Handle buffered direction change
    if (this.bufferedDir !== DIR.NONE && this.bufferedDir !== this.dir) {
      if (this.bufferedDir === OPPOSITE_DIR[this.dir]) {
        // Immediate 180-degree reversal anywhere in a corridor
        this.dir = this.bufferedDir;
        this.facing = this.dir;
        this.bufferedDir = DIR.NONE;
      } else if (this.canMoveInDir(this.bufferedDir, tx, ty)) {
        // Check cornering tolerance along current axis
        const isCurrentHoriz = this.dir === DIR.LEFT || this.dir === DIR.RIGHT;
        const axisOffset = isCurrentHoriz ? Math.abs(this.x - cx) : Math.abs(this.y - cy);
        if (this.dir === DIR.NONE || axisOffset <= CORNER_TOLERANCE) {
          this.dir = this.bufferedDir;
          this.facing = this.dir;
          this.bufferedDir = DIR.NONE;
        }
      }
    }

    if (this.dir === DIR.NONE) {
      this.isMoving = false;
      return;
    }

    const vec = DIR_VECTOR[this.dir];
    const nextOpen = this.canMoveInDir(this.dir, tx, ty);

    // 2. Move along primary axis & smooth cornering align on perpendicular axis
    const alignRate = step * 1.35;
    if (vec.dx !== 0) {
      // Align Y toward corridor centerline cy
      const dyToCenter = cy - this.y;
      if (Math.abs(dyToCenter) <= alignRate) {
        this.y = cy;
      } else {
        this.y += Math.sign(dyToCenter) * alignRate;
      }

      const prevX = this.x;
      this.x += vec.dx * step;

      if (!nextOpen) {
        if (vec.dx > 0 && this.x > cx) {
          this.x = cx;
        } else if (vec.dx < 0 && this.x < cx) {
          this.x = cx;
        }
      }

      // Tunnel wrapping
      if (this.x < 0) {
        this.x += this.maze.width;
      } else if (this.x >= this.maze.width) {
        this.x -= this.maze.width;
      }

      this.isMoving = Math.abs(this.x - prevX) > 1e-5;
    } else if (vec.dy !== 0) {
      // Align X toward corridor centerline cx
      const dxToCenter = cx - this.x;
      if (Math.abs(dxToCenter) <= alignRate) {
        this.x = cx;
      } else {
        this.x += Math.sign(dxToCenter) * alignRate;
      }

      const prevY = this.y;
      this.y += vec.dy * step;

      if (!nextOpen) {
        if (vec.dy > 0 && this.y > cy) {
          this.y = cy;
        } else if (vec.dy < 0 && this.y < cy) {
          this.y = cy;
        }
      }

      this.isMoving = Math.abs(this.y - prevY) > 1e-5;
    }

    if (this.isMoving) {
      this.mouthPhase = (this.mouthPhase + dt * 11) % (Math.PI * 2);
    }
  }
}
