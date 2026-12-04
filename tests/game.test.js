import { describe, expect, it } from 'vitest';
import { FIXED_DT, GAME_MODE, GAME_STATE, GHOST_MODE } from '../src/core/constants.js';
import { GameEngine } from '../src/engine/GameEngine.js';
import { getLevelConfig } from '../src/data/levels.js';
import { StorageManager } from '../src/storage/StorageManager.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

describe('Game Systems, Progression, Modes & Persistence', () => {
  it('calculates pellet, energizer, ghost combo (200/400/800/1600), and 10,000-pt extra life', () => {
    const engine = new GameEngine();
    engine.startNewGame(GAME_MODE.CLASSIC, 'normal');
    const startLives = engine.player.lives;

    engine.scoring.onPelletEaten({ x: 1, y: 1 });
    expect(engine.scoring.score).toBe(10);

    engine.scoring.onEnergizerEaten({ x: 1, y: 1 });
    expect(engine.scoring.score).toBe(60);

    expect(engine.scoring.onGhostEaten(engine.ghosts[0])).toBe(200);
    expect(engine.scoring.onGhostEaten(engine.ghosts[1])).toBe(400);
    expect(engine.scoring.onGhostEaten(engine.ghosts[2])).toBe(800);
    expect(engine.scoring.onGhostEaten(engine.ghosts[3])).toBe(1600);
    expect(engine.scoring.score).toBe(3060);

    // Crossing 10,000 grants 1UP once
    engine.scoring.addPoints(7000);
    expect(engine.player.lives).toBe(startLives + 1);
    engine.scoring.addPoints(10000);
    expect(engine.player.lives).toBe(startLives + 1);
  });

  it('scales power pellet durations and speeds across arcade levels', () => {
    const lvl1 = getLevelConfig(1);
    const lvl5 = getLevelConfig(5);
    const lvl21 = getLevelConfig(21);

    expect(lvl1.frightDuration).toBe(6);
    expect(lvl5.frightDuration).toBe(2);
    expect(lvl5.pacSpeed).toBe(1.0);
    expect(lvl21.frightDuration).toBe(0);
    expect(lvl21.pacSpeed).toBe(0.9);
    expect(lvl21.ghostSpeed).toBe(0.95);
  });

  it('handles pause, resume, restart, level clear, and game over cleanly', () => {
    const engine = new GameEngine();
    engine.startNewGame(GAME_MODE.CLASSIC, 'normal');
    for (let i = 0; i < 130; i++) engine.step(FIXED_DT);
    expect(engine.state).toBe(GAME_STATE.PLAYING);

    // Pause freezes simulation
    engine.togglePause();
    expect(engine.state).toBe(GAME_STATE.PAUSED);
    const px = engine.player.x;
    for (let i = 0; i < 20; i++) engine.step(FIXED_DT);
    expect(engine.player.x).toBe(px);

    // Resume
    engine.togglePause();
    expect(engine.state).toBe(GAME_STATE.PLAYING);

    // Energizer activates FRIGHTENED on Blinky
    engine._activateEnergizer();
    expect(engine.timing.isFrightenedActive).toBe(true);
    expect(engine.ghostMap.blinky.mode).toBe(GHOST_MODE.FRIGHTENED);

    // Complete level
    engine.maze.remainingCollectibles = 1;
    engine._triggerLevelClear();
    expect(engine.state).toBe(GAME_STATE.LEVEL_CLEAR);
    for (let i = 0; i < 120; i++) engine.step(FIXED_DT);
    expect(engine.level).toBe(2);

    // Restart resets level and score
    engine.scoring.addPoints(500);
    engine.restart();
    expect(engine.level).toBe(1);
    expect(engine.scoring.score).toBe(0);

    // Exhaust lives -> Game Over
    engine.player.lives = 1;
    engine._triggerPlayerDeath();
    for (let i = 0; i < 95; i++) engine.step(FIXED_DT);
    expect(engine.state).toBe(GAME_STATE.GAME_OVER);
  });

  it('supports Time Attack countdown expiration and Challenge Mode victory', () => {
    const ta = new GameEngine();
    ta.startNewGame(GAME_MODE.TIME_ATTACK, 'normal');
    for (let i = 0; i < 130; i++) ta.step(FIXED_DT);
    expect(ta.modeTimer).toBeGreaterThan(80);
    ta.modeTimer = 0.01;
    ta.step(FIXED_DT);
    expect(ta.state).toBe(GAME_STATE.GAME_OVER);

    const ch = new GameEngine();
    ch.startNewGame(GAME_MODE.CHALLENGE, 'normal');
    ch.level = 4;
    ch._triggerLevelClear();
    for (let i = 0; i < 120; i++) ch.step(FIXED_DT);
    expect(ch.state).toBe(GAME_STATE.VICTORY);
  });

  it('persists high scores safely and recovers cleanly from corrupted LocalStorage', () => {
    const mockStore = createMemoryStorage();
    mockStore.setItem('maze_hunter_save_v1', '{broken-json');
    const storage = new StorageManager(mockStore);
    expect(storage.data.version).toBe(1);
    expect(storage.getOverallHighScore()).toBe(0);

    // Invalid types sanitized safely
    mockStore.setItem(
      'maze_hunter_save_v1',
      JSON.stringify({
        selectedMode: 'invalid_mode',
        settings: { volume: 999, muted: 'nope' },
        highScores: { classic: [{ score: -50 }, { score: 4200, level: 3 }] },
      })
    );
    const recovered = new StorageManager(mockStore);
    expect(recovered.data.selectedMode).toBe(GAME_MODE.CLASSIC);
    expect(recovered.data.settings.volume).toBe(1);
    expect(recovered.data.settings.muted).toBe(false);
    expect(recovered.getTopScore(GAME_MODE.CLASSIC)).toBe(4200);

    recovered.recordRun({
      mode: GAME_MODE.CLASSIC,
      difficulty: 'normal',
      score: 12500,
      level: 5,
      pelletsEaten: 300,
      ghostsEaten: 6,
      won: false,
    });
    expect(recovered.getTopScore(GAME_MODE.CLASSIC)).toBe(12500);
    expect(recovered.data.stats.gamesPlayed).toBe(1);
  });
});
