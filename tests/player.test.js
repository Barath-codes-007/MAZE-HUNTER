import { describe, expect, it } from 'vitest';
import { DIR, FIXED_DT, GAME_STATE } from '../src/core/constants.js';
import { GameEngine } from '../src/engine/GameEngine.js';
import { Player } from '../src/entities/Player.js';
import { MazeMap } from '../src/maze/MazeMap.js';

describe('Player Mechanics & Controls', () => {
  it('moves smoothly along open corridors and locks to tile centerline', () => {
    const maze = new MazeMap('classic');
    const player = new Player(maze);
    const startX = player.x;

    player.update(0.2, 1.0);
    expect(player.x).toBeLessThan(startX);
    expect(player.y).toBeCloseTo(26.5, 4);
    expect(player.isMoving).toBe(true);
  });

  it('stops cleanly at wall tile center without clipping into walls', () => {
    const maze = new MazeMap('classic');
    const player = new Player(maze);
    // Place near top-left corner facing UP into row 3 wall
    player.x = 1.5;
    player.y = 4.6;
    player.dir = DIR.UP;

    for (let i = 0; i < 30; i++) {
      player.update(FIXED_DT, 1.0);
    }

    expect(player.y).toBeCloseTo(4.5, 4);
    expect(maze.isWall(player.tileX, player.tileY)).toBe(false);
    expect(player.isMoving).toBe(false);
  });

  it('executes buffered corner turning around intersections and immediate 180 reversal', () => {
    const maze = new MazeMap('classic');
    const player = new Player(maze);
    // Tile (6, 26) opens UP into (6, 25)
    player.x = 6.72; // slightly before center 6.5 (within 0.44 cornering tolerance)
    player.y = 26.5;
    player.dir = DIR.LEFT;
    player.setInputDirection(DIR.UP);

    player.update(FIXED_DT, 1.0);
    expect(player.dir).toBe(DIR.UP);

    // Immediate reversal
    player.setInputDirection(DIR.DOWN);
    player.update(FIXED_DT, 1.0);
    expect(player.dir).toBe(DIR.DOWN);
  });

  it('collects pellets on entry, pauses 1 frame, and respawns cleanly after death', () => {
    const engine = new GameEngine();
    engine.startNewGame('classic', 'normal');
    // Skip READY timer
    for (let i = 0; i < 130; i++) engine.step(FIXED_DT);
    expect(engine.state).toBe(GAME_STATE.PLAYING);

    const startScore = engine.scoring.score;
    for (let i = 0; i < 20; i++) engine.step(FIXED_DT);
    expect(engine.scoring.score).toBeGreaterThan(startScore);

    // Trigger death and let dying animation complete
    const livesBefore = engine.player.lives;
    const dotsBefore = engine.maze.remainingCollectibles;
    engine._triggerPlayerDeath();
    expect(engine.state).toBe(GAME_STATE.DYING);

    for (let i = 0; i < 95; i++) engine.step(FIXED_DT);
    expect(engine.player.lives).toBe(livesBefore - 1);
    expect(engine.maze.remainingCollectibles).toBe(dotsBefore); // dots persist
    expect(engine.player.invulnerableTimer).toBeGreaterThan(0);
    expect(engine.state).toBe(GAME_STATE.READY);
  });
});
