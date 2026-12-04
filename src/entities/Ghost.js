import { DIR, GHOST_MODE } from '../core/constants.js';
import { GHOST_DEFINITIONS } from '../data/ghosts.js';

export class Ghost {
  constructor(id, maze) {
    this.id = id;
    this.meta = GHOST_DEFINITIONS[id];
    this.name = this.meta.name;
    this.nickname = this.meta.nickname;
    this.color = this.meta.color;
    this.glow = this.meta.glow;
    this.scatterTarget = { ...this.meta.scatterTarget };
    this.reset(maze);
  }

  reset(maze) {
    this.maze = maze;
    const spawn = maze.ghostSpawns[this.id];
    const home = maze.ghostSpawns[this.id];
    this.x = spawn.x + 0.5;
    this.y = spawn.y + 0.5;
    this.homeSlot = {
      x: (this.id === 'blinky' ? maze.ghostSpawns.pinky.x : home.x) + 0.5,
      y: (this.id === 'blinky' ? maze.ghostSpawns.pinky.y : home.y) + 0.5,
    };
    this.dir = this.meta.initialDir;
    this.mode = this.meta.startInHouse ? GHOST_MODE.IN_HOUSE : GHOST_MODE.SCATTER;
    this.reversePending = false;
    this.lastDecisionTile = null;
    this.targetTile = { ...this.scatterTarget };
    this.frightenedVisual = false;
    this.frightenedFlashing = false;
    this.elroyStage = 0; // 0 = off, 1 = Elroy 1, 2 = Elroy 2
    this.animPhase = 0;
  }

  get tileX() {
    return this.maze.wrapX(Math.floor(this.x));
  }

  get tileY() {
    return Math.floor(this.y);
  }

  isInsideHouseState() {
    return (
      this.mode === GHOST_MODE.IN_HOUSE ||
      this.mode === GHOST_MODE.EXITING_HOUSE ||
      this.mode === GHOST_MODE.ENTERING_HOUSE
    );
  }

  getEffectiveMode(globalMode) {
    if (
      this.mode === GHOST_MODE.FRIGHTENED ||
      this.mode === GHOST_MODE.EATEN ||
      this.isInsideHouseState()
    ) {
      return this.mode;
    }
    return globalMode;
  }
}
