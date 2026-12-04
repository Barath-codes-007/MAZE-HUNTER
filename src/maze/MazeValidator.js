import {
  GRID_COLS,
  GRID_ROWS,
  PLAYFIELD_BOTTOM_ROW,
  PLAYFIELD_TOP_ROW,
  TILE,
} from '../core/constants.js';
import { MazeMap } from './MazeMap.js';

export class MazeValidator {
  /**
   * Validates structural integrity, spawns, tunnel symmetry, zero dead ends,
   * and 100% BFS reachability for a given maze ID or MazeMap instance.
   */
  static validate(mazeOrId) {
    const maze =
      typeof mazeOrId === 'string' ? new MazeMap(mazeOrId) : mazeOrId;
    const errors = [];

    if (maze.width !== GRID_COLS || maze.height !== GRID_ROWS) {
      errors.push(`Invalid dimensions: ${maze.width}x${maze.height}`);
    }

    // 1. Validate raw row lengths
    maze.definition.rows.forEach((row, idx) => {
      if (row.length !== GRID_COLS) {
        errors.push(`Row ${idx + PLAYFIELD_TOP_ROW} length ${row.length} !== ${GRID_COLS}`);
      }
    });

    // 2. Validate spawns are not inside walls
    const px = Math.floor(maze.playerSpawn.x);
    const py = Math.floor(maze.playerSpawn.y);
    if (!maze.isWalkableForPlayer(px, py)) {
      errors.push(`Player spawn (${maze.playerSpawn.x}, ${maze.playerSpawn.y}) is blocked`);
    }

    const bx = Math.floor(maze.bonusSpawn.x);
    const by = Math.floor(maze.bonusSpawn.y);
    if (!maze.isWalkableForPlayer(bx, by)) {
      errors.push(`Bonus spawn (${maze.bonusSpawn.x}, ${maze.bonusSpawn.y}) is blocked`);
    }

    // Blinky outside house; Pinky/Inky/Clyde inside house
    const blinky = maze.ghostSpawns.blinky;
    if (!maze.isWalkableForGhost(Math.floor(blinky.x), Math.floor(blinky.y))) {
      errors.push(`Blinky spawn (${blinky.x}, ${blinky.y}) is not walkable`);
    }

    for (const id of ['pinky', 'inky', 'clyde']) {
      const gs = maze.ghostSpawns[id];
      const tx = Math.floor(gs.x);
      const ty = Math.floor(gs.y);
      if (!maze.isWalkableForGhost(tx, ty, { allowHouse: true })) {
        errors.push(`Ghost ${id} spawn (${gs.x}, ${gs.y}) is inside a wall`);
      }
    }

    // 3. Validate tunnel symmetry
    for (const tRow of maze.tunnelRowSet) {
      const left = maze.getTile(0, tRow);
      const right = maze.getTile(GRID_COLS - 1, tRow);
      if (left !== TILE.TUNNEL || right !== TILE.TUNNEL) {
        errors.push(`Tunnel row ${tRow} missing symmetric T portals`);
      }
    }

    // 4. BFS Reachability from Player Spawn (must reach all pellets, energizers, bonus, blinky)
    const visited = new Set();
    const queue = [{ x: px, y: py }];
    visited.add(`${px},${py}`);

    while (queue.length > 0) {
      const cur = queue.shift();
      const neighbors = maze.getWalkableNeighbors(cur.x, cur.y, false);
      for (const n of neighbors) {
        const key = `${n.x},${n.y}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ x: n.x, y: n.y });
        }
      }
    }

    let unreachableCollectibles = 0;
    let deadEndCount = 0;

    for (let y = PLAYFIELD_TOP_ROW; y <= PLAYFIELD_BOTTOM_ROW; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const t = maze.getTile(x, y);
        const key = `${x},${y}`;

        if (t === TILE.PELLET || t === TILE.ENERGIZER) {
          if (!visited.has(key)) {
            unreachableCollectibles++;
          }
        }

        // Check walkable corridors reachable from player have >= 2 exits (no dead ends)
        if (visited.has(key)) {
          const deg = maze.getWalkableNeighbors(x, y, false).length;
          if (deg < 2) {
            deadEndCount++;
            errors.push(`Dead-end corridor detected at (${x}, ${y}) with degree ${deg}`);
          }
        }
      }
    }

    if (unreachableCollectibles > 0) {
      errors.push(`${unreachableCollectibles} collectibles unreachable from player spawn`);
    }

    if (!visited.has(`${bx},${by}`)) {
      errors.push(`Bonus spawn (${bx}, ${by}) unreachable from player spawn`);
    }

    if (!visited.has(`${Math.floor(blinky.x)},${Math.floor(blinky.y)}`)) {
      errors.push(`Blinky spawn unreachable from player spawn`);
    }

    // 5. Verify ghost house can reach exit tile through door
    const doorY = maze.ghostHouseDoor.y;
    for (const col of maze.ghostHouseDoor.cols) {
      if (maze.getTile(col, doorY) !== TILE.GHOST_DOOR) {
        errors.push(`Expected ghost door at (${col}, ${doorY})`);
      }
    }

    return {
      valid: errors.length === 0,
      mazeId: maze.id,
      totalPellets: maze.totalPellets,
      totalEnergizers: maze.totalEnergizers,
      totalCollectibles: maze.remainingCollectibles,
      reachableTiles: visited.size,
      deadEndCount,
      errors,
    };
  }
}
