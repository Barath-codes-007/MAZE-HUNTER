import {
  DIR,
  DIR_VECTOR,
  GRID_COLS,
  GRID_ROWS,
  PLAYFIELD_BOTTOM_ROW,
  PLAYFIELD_TOP_ROW,
  TILE,
} from '../core/constants.js';
import { buildFullGrid, MAZE_DEFINITIONS } from '../data/mazes.js';

export class MazeMap {
  constructor(mazeId = 'classic') {
    const def = MAZE_DEFINITIONS[mazeId] || MAZE_DEFINITIONS.classic;
    this.id = def.id;
    this.name = def.name;
    this.wallColor = def.wallColor;
    this.wallGlow = def.wallGlow;
    this.definition = def;
    this.width = GRID_COLS;
    this.height = GRID_ROWS;

    this.playerSpawn = { ...def.playerSpawn };
    this.bonusSpawn = { ...def.bonusSpawn };
    this.ghostHouseDoor = {
      y: def.ghostHouseDoor.y,
      cols: [...def.ghostHouseDoor.cols],
      exitTarget: { x: 13.5, y: def.ghostHouseDoor.y - 1 },
      centerX: 13.5,
      interiorY: def.ghostHouseDoor.y + 2,
    };
    this.ghostSpawns = {
      blinky: { ...def.ghostSpawns.blinky },
      pinky: { ...def.ghostSpawns.pinky },
      inky: { ...def.ghostSpawns.inky },
      clyde: { ...def.ghostSpawns.clyde },
    };
    this.tunnelRowSet = new Set(def.tunnelRows);
    this.redZoneSet = new Set(def.redZones.map((z) => `${z.x},${z.y}`));

    this.reset();
  }

  reset() {
    this.grid = buildFullGrid(this.definition);
    this.initialGrid = buildFullGrid(this.definition);
    this.totalPellets = 0;
    this.totalEnergizers = 0;
    this.remainingCollectibles = 0;

    for (let y = PLAYFIELD_TOP_ROW; y <= PLAYFIELD_BOTTOM_ROW; y++) {
      for (let x = 0; x < this.width; x++) {
        const ch = this.grid[y][x];
        if (ch === TILE.PELLET) {
          this.totalPellets++;
          this.remainingCollectibles++;
        } else if (ch === TILE.ENERGIZER) {
          this.totalEnergizers++;
          this.remainingCollectibles++;
        }
      }
    }
  }

  wrapX(x) {
    if (x < 0) return ((x % this.width) + this.width) % this.width;
    if (x >= this.width) return x % this.width;
    return x;
  }

  getTile(x, y) {
    if (y < 0 || y >= this.height) return TILE.WALL;
    if (x < 0 || x >= this.width) {
      return this.tunnelRowSet.has(y) ? TILE.TUNNEL : TILE.WALL;
    }
    return this.grid[y][x];
  }

  isWall(x, y) {
    return this.getTile(x, y) === TILE.WALL;
  }

  isGhostDoor(x, y) {
    return this.getTile(x, y) === TILE.GHOST_DOOR;
  }

  isGhostHouse(x, y) {
    return this.getTile(x, y) === TILE.GHOST_HOUSE;
  }

  isTunnel(x, y) {
    if (!this.tunnelRowSet.has(y)) return false;
    return x <= 5 || x >= 22;
  }

  isRedZone(x, y) {
    return this.redZoneSet.has(`${x},${y}`);
  }

  isWalkableForPlayer(x, y) {
    if (y < PLAYFIELD_TOP_ROW || y > PLAYFIELD_BOTTOM_ROW) return false;
    const wx = this.tunnelRowSet.has(y) ? this.wrapX(x) : x;
    if (wx < 0 || wx >= this.width) return false;
    const tile = this.grid[y][wx];
    return (
      tile !== TILE.WALL &&
      tile !== TILE.GHOST_DOOR &&
      tile !== TILE.GHOST_HOUSE
    );
  }

  isWalkableForGhost(x, y, { allowDoor = false, allowHouse = false } = {}) {
    if (y < PLAYFIELD_TOP_ROW || y > PLAYFIELD_BOTTOM_ROW) return false;
    const wx = this.tunnelRowSet.has(y) ? this.wrapX(x) : x;
    if (wx < 0 || wx >= this.width) return false;
    const tile = this.grid[y][wx];
    if (tile === TILE.WALL) return false;
    if (tile === TILE.GHOST_DOOR) return allowDoor;
    if (tile === TILE.GHOST_HOUSE) return allowHouse;
    return true;
  }

  consumeTile(x, y) {
    if (y < PLAYFIELD_TOP_ROW || y > PLAYFIELD_BOTTOM_ROW) return null;
    if (x < 0 || x >= this.width) return null;
    const tile = this.grid[y][x];
    if (tile === TILE.PELLET || tile === TILE.ENERGIZER) {
      this.grid[y][x] = TILE.CORRIDOR;
      this.remainingCollectibles--;
      return tile;
    }
    return null;
  }

  getWalkableNeighbors(x, y, forGhost = false, ghostOpts = {}) {
    const dirs = [DIR.UP, DIR.LEFT, DIR.DOWN, DIR.RIGHT];
    const result = [];
    for (const dir of dirs) {
      const vec = DIR_VECTOR[dir];
      const nx = x + vec.dx;
      const ny = y + vec.dy;
      const ok = forGhost
        ? this.isWalkableForGhost(nx, ny, ghostOpts)
        : this.isWalkableForPlayer(nx, ny);
      if (ok) {
        result.push({
          dir,
          x: this.tunnelRowSet.has(ny) ? this.wrapX(nx) : nx,
          y: ny,
        });
      }
    }
    return result;
  }
}
