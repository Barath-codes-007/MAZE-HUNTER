import { describe, expect, it } from 'vitest';
import { DIR, TILE } from '../src/core/constants.js';
import { MAZE_DEFINITIONS } from '../src/data/mazes.js';
import { MazeMap } from '../src/maze/MazeMap.js';
import { MazeValidator } from '../src/maze/MazeValidator.js';
import { Player } from '../src/entities/Player.js';

describe('Maze Engine & Validation', () => {
  it('validates all registered mazes with zero structural or reachability errors', () => {
    for (const mazeId of Object.keys(MAZE_DEFINITIONS)) {
      const report = MazeValidator.validate(mazeId);
      expect(report.errors, `Maze ${mazeId} failed validation`).toEqual([]);
      expect(report.valid).toBe(true);
      expect(report.deadEndCount).toBe(0);
      expect(report.totalPellets).toBeGreaterThan(100);
    }
  });

  it('matches exact 240 pellets + 4 energizers = 244 collectibles in Classic maze', () => {
    const classic = MazeValidator.validate('classic');
    expect(classic.totalPellets).toBe(240);
    expect(classic.totalEnergizers).toBe(4);
    expect(classic.totalCollectibles).toBe(244);
  });

  it('has zero energizers in Challenge Stealth Grid', () => {
    const stealth = MazeValidator.validate('stealthGrid');
    expect(stealth.totalEnergizers).toBe(0);
  });

  it('supports seamless horizontal tunnel traversal on tunnel rows', () => {
    const maze = new MazeMap('classic');
    const player = new Player(maze);
    player.x = 0.1;
    player.y = 17.5;
    player.dir = DIR.LEFT;

    player.update(0.25, 1.0);
    expect(player.x).toBeGreaterThan(25);
    expect(player.x).toBeLessThan(28);
    expect(player.tileY).toBe(17);

    // Wrap back right
    player.x = 27.9;
    player.dir = DIR.RIGHT;
    player.update(0.25, 1.0);
    expect(player.x).toBeGreaterThanOrEqual(0);
    expect(player.x).toBeLessThan(3);
  });

  it('consumes pellets and decrements remaining collectibles accurately', () => {
    const maze = new MazeMap('classic');
    const startRemaining = maze.remainingCollectibles;
    const eaten = maze.consumeTile(1, 4);
    expect(eaten).toBe(TILE.PELLET);
    expect(maze.remainingCollectibles).toBe(startRemaining - 1);
    expect(maze.consumeTile(1, 4)).toBeNull();
  });
});
