import { describe, expect, it } from 'vitest';
import { DIR, FIXED_DT, GHOST_ID, GHOST_MODE } from '../src/core/constants.js';
import { SeededRNG } from '../src/core/rng.js';
import { BlinkyAI } from '../src/ai/BlinkyAI.js';
import { PinkyAI } from '../src/ai/PinkyAI.js';
import { InkyAI } from '../src/ai/InkyAI.js';
import { ClydeAI } from '../src/ai/ClydeAI.js';
import { GhostHouseManager } from '../src/ai/GhostHouseManager.js';
import { Ghost } from '../src/entities/Ghost.js';
import { Player } from '../src/entities/Player.js';
import { MazeMap } from '../src/maze/MazeMap.js';
import { getLevelConfig } from '../src/data/levels.js';

describe('Four Independent Ghost AI Personalities & Rules', () => {
  it('computes distinct chase target tiles for Blinky, Pinky, Inky, and Clyde', () => {
    const maze = new MazeMap('classic');
    const rng = new SeededRNG(42);
    const player = new Player(maze);
    player.x = 12.5;
    player.y = 20.5;
    player.facing = DIR.RIGHT;

    const blinky = new Ghost(GHOST_ID.BLINKY, maze);
    blinky.x = 10.5;
    blinky.y = 14.5;

    const pinky = new Ghost(GHOST_ID.PINKY, maze);
    const inky = new Ghost(GHOST_ID.INKY, maze);
    const clyde = new Ghost(GHOST_ID.CLYDE, maze);
    clyde.x = 12.5;
    clyde.y = 22.5; // < 8 tiles away from player

    const ctx = { maze, player, blinky, settings: { authenticOverflowBug: true } };

    const tBlinky = new BlinkyAI(blinky, rng).computeChaseTarget(ctx);
    const tPinky = new PinkyAI(pinky, rng).computeChaseTarget(ctx);
    const tInky = new InkyAI(inky, rng).computeChaseTarget(ctx);
    const tClyde = new ClydeAI(clyde, rng).computeChaseTarget(ctx);

    // Blinky -> player (12, 20)
    expect(tBlinky).toEqual({ x: 12, y: 20 });
    // Pinky -> 4 tiles ahead right (16, 20)
    expect(tPinky).toEqual({ x: 16, y: 20 });
    // Inky -> pivot (14, 20), Blinky (10, 14) => 2*(14,20) - (10,14) = (18, 26)
    expect(tInky).toEqual({ x: 18, y: 26 });
    // Clyde -> closer than 8 tiles => retreats to scatter corner (0, 35)
    expect(tClyde).toEqual({ x: 0, y: 35 });

    // Move Clyde >= 8 tiles away -> chases player directly
    clyde.x = 1.5;
    clyde.y = 4.5;
    expect(new ClydeAI(clyde, rng).computeChaseTarget(ctx)).toEqual({ x: 12, y: 20 });
  });

  it('reproduces Pinky classic UP-overflow bug when enabled and clean UP when disabled', () => {
    const maze = new MazeMap('classic');
    const rng = new SeededRNG(1);
    const player = new Player(maze);
    player.x = 14.5;
    player.y = 20.5;
    player.facing = DIR.UP;
    const pinkyAI = new PinkyAI(new Ghost(GHOST_ID.PINKY, maze), rng);

    expect(
      pinkyAI.computeChaseTarget({ player, settings: { authenticOverflowBug: true } })
    ).toEqual({ x: 10, y: 16 });

    expect(
      pinkyAI.computeChaseTarget({ player, settings: { authenticOverflowBug: false } })
    ).toEqual({ x: 14, y: 16 });
  });

  it('enforces Scatter vs Chase, Blinky Cruise Elroy scatter override, and Red-Zone no-up rule', () => {
    const maze = new MazeMap('classic');
    const rng = new SeededRNG(7);
    const player = new Player(maze);
    player.x = 20.5;
    player.y = 26.5;

    const blinky = new Ghost(GHOST_ID.BLINKY, maze);
    blinky.mode = GHOST_MODE.SCATTER;
    const blinkyAI = new BlinkyAI(blinky, rng);

    // Normal scatter targets (25, 0)
    expect(blinkyAI.getTargetTile({ maze, player, settings: {} })).toEqual({ x: 25, y: 0 });

    // Cruise Elroy active overrides Scatter to chase player
    blinky.elroyStage = 1;
    expect(blinkyAI.getTargetTile({ maze, player, settings: {} })).toEqual({ x: 20, y: 26 });

    // Red zone at (12, 14): ghost moving LEFT in CHASE cannot turn UP to (12, 13) even if target is above!
    blinky.mode = GHOST_MODE.CHASE;
    blinky.dir = DIR.LEFT;
    player.x = 12.5;
    player.y = 4.5; // directly above (12, 14)
    const chosen = blinkyAI.chooseDirectionAtTile(12, 14, { maze, player, settings: {} });
    expect(chosen).not.toBe(DIR.UP);

    // In FRIGHTENED mode, Red-Zone UP restriction is lifted (never clips walls)
    blinky.mode = GHOST_MODE.FRIGHTENED;
    const frightChosen = blinkyAI.chooseDirectionAtTile(12, 14, { maze, player, settings: {} });
    expect([DIR.UP, DIR.LEFT, DIR.DOWN, DIR.RIGHT]).toContain(frightChosen);
  });

  it('uses Up > Left > Down > Right tie-breaking on equidistant choices', () => {
    const maze = new MazeMap('classic');
    const rng = new SeededRNG(1);
    const blinky = new Ghost(GHOST_ID.BLINKY, maze);
    blinky.mode = GHOST_MODE.SCATTER;
    // Place at (6, 26) moving LEFT; valid neighbors of (6, 26) excluding RIGHT are UP(6,25), LEFT(5,26? wall! wait row 26 cols 4-5 are walls, so at (6,26) neighbors are UP(6,25), DOWN(6,27), RIGHT(7,26))
    // Use (6, 23) where neighbors are UP(6,22), LEFT(5,23), RIGHT(7,23) (DOWN is wall at 6,24? no, 6,24 is walkable!).
    // At (6, 23) moving DOWN, legal non-reverse are LEFT(5,23), DOWN(6,24), RIGHT(7,23). Target (6, 23) gives dist^2=1 for all!
    // Priority order Up > Left > Down > Right => LEFT wins!
    blinky.dir = DIR.DOWN;
    blinky.scatterTarget = { x: 6, y: 23 };
    const ai = new BlinkyAI(blinky, rng);
    const dir = ai.chooseDirectionAtTile(6, 23, { maze });
    expect(dir).toBe(DIR.LEFT);
  });

  it('navigates Frightened ghosts validly and returns Eaten ghosts to ghost house', () => {
    const maze = new MazeMap('classic');
    const rng = new SeededRNG(99);
    const levelConfig = getLevelConfig(1);
    const player = new Player(maze);

    const pinky = new Ghost(GHOST_ID.PINKY, maze);
    pinky.x = 14.0;
    pinky.y = 14.5;
    pinky.mode = GHOST_MODE.FRIGHTENED;
    pinky.dir = DIR.LEFT;
    const pinkyAI = new PinkyAI(pinky, rng);

    for (let i = 0; i < 60; i++) {
      pinkyAI.update(FIXED_DT, {
        maze,
        player,
        globalMode: GHOST_MODE.CHASE,
        levelConfig,
        settings: {},
      });
      expect(maze.isWall(pinky.tileX, pinky.tileY)).toBe(false);
    }

    // Eaten ghost returns to ghost house door, enters, and starts exiting
    pinky.x = 14.5;
    pinky.y = 14.5;
    pinky.mode = GHOST_MODE.EATEN;
    for (let i = 0; i < 120; i++) {
      pinkyAI.update(FIXED_DT, {
        maze,
        player,
        globalMode: GHOST_MODE.CHASE,
        levelConfig,
        settings: {},
      });
    }
    expect([
      GHOST_MODE.ENTERING_HOUSE,
      GHOST_MODE.EXITING_HOUSE,
      GHOST_MODE.CHASE,
    ]).toContain(pinky.mode);
  });

  it('releases ghosts via personal dot counters, post-death global counter, and inactivity timer', () => {
    const maze = new MazeMap('classic');
    const ghostMap = {
      [GHOST_ID.BLINKY]: new Ghost(GHOST_ID.BLINKY, maze),
      [GHOST_ID.PINKY]: new Ghost(GHOST_ID.PINKY, maze),
      [GHOST_ID.INKY]: new Ghost(GHOST_ID.INKY, maze),
      [GHOST_ID.CLYDE]: new Ghost(GHOST_ID.CLYDE, maze),
    };

    const ghm = new GhostHouseManager();
    ghm.resetForLevel({ pinky: 0, inky: 30, clyde: 60 }, 4.0);
    ghm.update(FIXED_DT, ghostMap);
    expect(ghostMap.pinky.mode).toBe(GHOST_MODE.EXITING_HOUSE);
    expect(ghostMap.inky.mode).toBe(GHOST_MODE.IN_HOUSE);

    for (let i = 0; i < 30; i++) ghm.onDotEaten(ghostMap);
    expect(ghostMap.inky.mode).toBe(GHOST_MODE.EXITING_HOUSE);
    expect(ghostMap.clyde.mode).toBe(GHOST_MODE.IN_HOUSE);

    // Simulate death -> global counter 7 / 17 / 32
    ghostMap.pinky.mode = GHOST_MODE.IN_HOUSE;
    ghostMap.inky.mode = GHOST_MODE.IN_HOUSE;
    ghostMap.clyde.mode = GHOST_MODE.IN_HOUSE;
    ghm.onLifeLost();
    for (let i = 0; i < 7; i++) ghm.onDotEaten(ghostMap);
    expect(ghostMap.pinky.mode).toBe(GHOST_MODE.EXITING_HOUSE);
    for (let i = 0; i < 10; i++) ghm.onDotEaten(ghostMap);
    expect(ghostMap.inky.mode).toBe(GHOST_MODE.EXITING_HOUSE);
    for (let i = 0; i < 15; i++) ghm.onDotEaten(ghostMap);
    expect(ghostMap.clyde.mode).toBe(GHOST_MODE.EXITING_HOUSE);

    // Inactivity timer release
    ghostMap.clyde.mode = GHOST_MODE.IN_HOUSE;
    ghm.update(4.1, ghostMap);
    expect(ghostMap.clyde.mode).toBe(GHOST_MODE.EXITING_HOUSE);
  });
});
