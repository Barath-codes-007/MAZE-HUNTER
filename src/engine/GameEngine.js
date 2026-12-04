import {
  BASE_SPEED_TILES_PER_SEC,
  DIFFICULTY,
  FIXED_DT,
  GAME_MODE,
  GAME_STATE,
  GHOST_ID,
  GHOST_MODE,
  TILE,
} from '../core/constants.js';
import { EventBus } from '../core/EventBus.js';
import { SeededRNG } from '../core/rng.js';
import { BlinkyAI } from '../ai/BlinkyAI.js';
import { PinkyAI } from '../ai/PinkyAI.js';
import { InkyAI } from '../ai/InkyAI.js';
import { ClydeAI } from '../ai/ClydeAI.js';
import { GhostHouseManager } from '../ai/GhostHouseManager.js';
import { DIFFICULTY_MODIFIERS, getLevelConfig } from '../data/levels.js';
import { GHOST_ORDER } from '../data/ghosts.js';
import { CHALLENGE_STAGES, GAME_MODES } from '../data/modes.js';
import { Ghost } from '../entities/Ghost.js';
import { Player } from '../entities/Player.js';
import { MazeMap } from '../maze/MazeMap.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { ScoringSystem } from '../systems/ScoringSystem.js';
import { TimingSystem } from '../systems/TimingSystem.js';

export class GameEngine {
  constructor(options = {}) {
    this.eventBus = options.eventBus || new EventBus();
    this.rng = new SeededRNG(options.seed ?? 0x19800522);
    this.settings = {
      authenticOverflowBug: true,
      enableParticles: true,
      ...(options.settings || {}),
    };

    this.mode = options.mode || GAME_MODE.CLASSIC;
    this.difficulty = options.difficulty || DIFFICULTY.NORMAL;
    this.state = GAME_STATE.MENU;
    this.previousPlayState = GAME_STATE.PLAYING;

    this.level = 1;
    this.dotsEatenInLevel = 0;
    this.stateTimer = 0;
    this.modeTimer = 0; // Used in Time Attack & Challenge timed ops
    this.bonusHistory = [];
    this.bonusState = {
      active: false,
      item: null,
      x: 14,
      y: 20.5,
      timer: 0,
      spawned70: false,
      spawned170: false,
    };

    this.scoring = new ScoringSystem(this.eventBus, options.highScore || 0);
    this.timing = new TimingSystem();
    this.ghostHouse = new GhostHouseManager();

    this.maze = new MazeMap('classic');
    this.player = new Player(this.maze);
    this.ghosts = [];
    this.ghostMap = {};
    this.controllers = {};
    this.challengeMeta = null;

    this._initEntities();
    this._wireInternalEvents();
  }

  _initEntities() {
    this.ghosts = GHOST_ORDER.map((id) => new Ghost(id, this.maze));
    this.ghostMap = Object.fromEntries(this.ghosts.map((g) => [g.id, g]));
    this.controllers = {
      [GHOST_ID.BLINKY]: new BlinkyAI(this.ghostMap[GHOST_ID.BLINKY], this.rng),
      [GHOST_ID.PINKY]: new PinkyAI(this.ghostMap[GHOST_ID.PINKY], this.rng),
      [GHOST_ID.INKY]: new InkyAI(this.ghostMap[GHOST_ID.INKY], this.rng),
      [GHOST_ID.CLYDE]: new ClydeAI(this.ghostMap[GHOST_ID.CLYDE], this.rng),
    };
  }

  _wireInternalEvents() {
    this.eventBus.on('extraLife', () => {
      this.player.lives++;
    });
  }

  updateSettings(partial) {
    this.settings = { ...this.settings, ...partial };
  }

  startNewGame(mode = this.mode, difficulty = this.difficulty) {
    this.mode = mode;
    this.difficulty = difficulty;
    this.level = 1;
    this.bonusHistory = [];
    this.scoring.resetRun();

    const diffMod = DIFFICULTY_MODIFIERS[difficulty] || DIFFICULTY_MODIFIERS[DIFFICULTY.NORMAL];
    this.player.lives = diffMod.startingLives;

    this._loadLevel(1, true);
    this.eventBus.emit('gameStarted', { mode: this.mode, difficulty: this.difficulty });
  }

  restart() {
    this.startNewGame(this.mode, this.difficulty);
  }

  _selectMazeIdForLevel(level) {
    if (this.mode === GAME_MODE.CHALLENGE) {
      const stage = CHALLENGE_STAGES[Math.min(level - 1, CHALLENGE_STAGES.length - 1)];
      return stage.mazeId;
    }
    const modeDef = GAME_MODES[this.mode] || GAME_MODES[GAME_MODE.CLASSIC];
    const rot = modeDef.mazeRotation;
    return rot[(level - 1) % rot.length];
  }

  _loadLevel(level, isFirstStart = false) {
    this.level = level;
    this.rng.reset(0x19800522 + level * 7919);

    const mazeId = this._selectMazeIdForLevel(level);
    this.maze = new MazeMap(mazeId);
    this.levelConfig = getLevelConfig(level, this.difficulty, this.mode);

    this.challengeMeta =
      this.mode === GAME_MODE.CHALLENGE
        ? CHALLENGE_STAGES[Math.min(level - 1, CHALLENGE_STAGES.length - 1)]
        : null;

    if (this.challengeMeta?.speedMultiplier) {
      this.levelConfig.ghostSpeed *= this.challengeMeta.speedMultiplier;
    }

    this.dotsEatenInLevel = 0;
    this.scoring.livesLostThisStage = 0;
    this.timing.resetForLevel(this.levelConfig.waveSchedule);
    this.ghostHouse.resetForLevel(
      this.levelConfig.personalDotLimits,
      this.levelConfig.inactivityTimeout
    );

    this.bonusState = {
      active: false,
      item: this.levelConfig.bonusItem,
      x: this.maze.bonusSpawn.x + 0.5,
      y: this.maze.bonusSpawn.y + 0.5,
      timer: 0,
      spawned70: false,
      spawned170: false,
    };

    const diffMod = DIFFICULTY_MODIFIERS[this.difficulty] || DIFFICULTY_MODIFIERS[DIFFICULTY.NORMAL];
    if (this.mode === GAME_MODE.TIME_ATTACK) {
      const baseTime = GAME_MODES[GAME_MODE.TIME_ATTACK].timeLimitSec;
      this.modeTimer = Math.max(40, baseTime - (level - 1) * 8 + diffMod.timeAttackBonusSec);
    } else if (this.mode === GAME_MODE.CHALLENGE && this.challengeMeta?.timeLimitSec) {
      this.modeTimer = Math.max(35, this.challengeMeta.timeLimitSec + diffMod.timeAttackBonusSec);
    } else {
      this.modeTimer = 0;
    }

    this._resetActorsForRound();
    this.state = GAME_STATE.READY;
    this.stateTimer = isFirstStart ? 1.9 : 1.3;
    this.eventBus.emit('levelLoaded', {
      level: this.level,
      mazeId,
      mode: this.mode,
      challengeMeta: this.challengeMeta,
    });
  }

  _resetActorsForRound() {
    this.player.reset(this.maze);
    for (const ghost of this.ghosts) {
      ghost.reset(this.maze);
    }
    this.timing.resetWaves();
    this.timing.clearFrightened();
  }

  setInputDirection(dir) {
    this.player.setInputDirection(dir);
  }

  togglePause() {
    if (this.state === GAME_STATE.PLAYING || this.state === GAME_STATE.READY) {
      this.previousPlayState = this.state;
      this.state = GAME_STATE.PAUSED;
      this.eventBus.emit('paused', true);
      return true;
    }
    if (this.state === GAME_STATE.PAUSED) {
      this.state = this.previousPlayState || GAME_STATE.PLAYING;
      this.eventBus.emit('paused', false);
      return false;
    }
    return false;
  }

  skipIntermission() {
    if (this.state === GAME_STATE.INTERMISSION) {
      this._loadLevel(this.level + 1, false);
    }
  }

  step(dt = FIXED_DT) {
    this.scoring.updatePopups(dt);

    if (
      this.state === GAME_STATE.MENU ||
      this.state === GAME_STATE.PAUSED ||
      this.state === GAME_STATE.GAME_OVER ||
      this.state === GAME_STATE.VICTORY
    ) {
      return;
    }

    if (this.state === GAME_STATE.READY) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = GAME_STATE.PLAYING;
        this.eventBus.emit('roundActive', { level: this.level });
      }
      return;
    }

    if (this.state === GAME_STATE.GHOST_EATEN_PAUSE) {
      this.stateTimer -= dt;
      // Eyes still retreat while paused? Original freezes briefly, then moves eyes
      if (this.stateTimer <= 0) {
        this.state = GAME_STATE.PLAYING;
      }
      return;
    }

    if (this.state === GAME_STATE.DYING) {
      this.stateTimer -= dt;
      this.player.deathProgress = Math.min(1, 1 - this.stateTimer / 1.35);
      if (this.stateTimer <= 0) {
        this._handleDeathComplete();
      }
      return;
    }

    if (this.state === GAME_STATE.LEVEL_CLEAR) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this._handleLevelClearAdvance();
      }
      return;
    }

    if (this.state === GAME_STATE.INTERMISSION) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this._loadLevel(this.level + 1, false);
      }
      return;
    }

    // Active PLAYING tick
    this._updatePlaying(dt);
  }

  _updatePlaying(dt) {
    // 1. Timed mode countdown (Time Attack / Timed Challenge)
    if (this.modeTimer > 0) {
      this.modeTimer = Math.max(0, this.modeTimer - dt);
      if (this.modeTimer <= 0) {
        this._triggerGameOver('TIME EXPIRED');
        return;
      }
    }

    // 2. Timing / Mode Waves / Frightened timer
    const timeEvents = this.timing.update(dt);
    if (timeEvents.modeChanged) {
      for (const ghost of this.ghosts) {
        if (ghost.mode === GHOST_MODE.CHASE || ghost.mode === GHOST_MODE.SCATTER) {
          ghost.mode = this.timing.globalMode;
          ghost.reversePending = true;
        }
      }
      this.eventBus.emit('modeChanged', { mode: this.timing.globalMode });
    }

    if (timeEvents.frightEnded) {
      for (const ghost of this.ghosts) {
        ghost.frightenedVisual = false;
        ghost.frightenedFlashing = false;
        if (ghost.mode === GHOST_MODE.FRIGHTENED) {
          ghost.mode = this.timing.globalMode;
        }
      }
      this.eventBus.emit('frightenedEnded');
    } else if (this.timing.isFrightenedActive) {
      for (const ghost of this.ghosts) {
        if (ghost.mode === GHOST_MODE.FRIGHTENED || ghost.frightenedVisual) {
          ghost.frightenedFlashing = timeEvents.isFlashing;
        }
      }
    }

    // 3. Ghost House release & Cruise Elroy updates
    this.ghostHouse.update(dt, this.ghostMap);
    this._updateCruiseElroy();

    // 4. Player movement & pellet collection
    const playerSpeed = this._getCurrentPlayerSpeed();
    this.player.update(dt, playerSpeed);
    this._checkTileCollection();

    // Check if level was just cleared by last pellet
    if (this.state !== GAME_STATE.PLAYING) return;

    // 5. Bonus item timer & collision
    if (this.bonusState.active) {
      this.bonusState.timer -= dt;
      if (CollisionSystem.checkBonusCollision(this.player, this.bonusState)) {
        this.bonusState.active = false;
        this.scoring.onBonusCollected(this.bonusState.item);
        this.bonusHistory = [...this.bonusHistory, this.bonusState.item].slice(-7);
      } else if (this.bonusState.timer <= 0) {
        this.bonusState.active = false;
      }
    }

    // 6. Ghost AI updates
    const aiContext = {
      maze: this.maze,
      player: this.player,
      blinky: this.ghostMap[GHOST_ID.BLINKY],
      globalMode: this.timing.globalMode,
      levelConfig: this.levelConfig,
      settings: this.settings,
    };

    for (const ghost of this.ghosts) {
      this.controllers[ghost.id].update(dt, aiContext);
    }

    // 7. Player vs Ghost collision check
    const collisions = CollisionSystem.checkGhostCollisions(this.player, this.ghosts);
    for (const ghost of collisions) {
      if (ghost.mode === GHOST_MODE.FRIGHTENED) {
        ghost.mode = GHOST_MODE.EATEN;
        ghost.frightenedVisual = false;
        ghost.frightenedFlashing = false;
        ghost.lastDecisionTile = null;
        this.scoring.onGhostEaten(ghost);
        this.state = GAME_STATE.GHOST_EATEN_PAUSE;
        this.stateTimer = 0.55;
        return;
      }
      if (ghost.mode === GHOST_MODE.CHASE || ghost.mode === GHOST_MODE.SCATTER) {
        this._triggerPlayerDeath();
        return;
      }
    }
  }

  _getCurrentPlayerSpeed() {
    const px = this.player.tileX;
    const py = this.player.tileY;
    const tile = this.maze.getTile(px, py);
    const onDot = tile === TILE.PELLET || tile === TILE.ENERGIZER;
    if (this.timing.isFrightenedActive) {
      return onDot ? this.levelConfig.pacFrightDotsSpeed : this.levelConfig.pacFrightSpeed;
    }
    return onDot ? this.levelConfig.pacDotsSpeed : this.levelConfig.pacSpeed;
  }

  _checkTileCollection() {
    const tx = this.player.tileX;
    const ty = this.player.tileY;
    const eaten = this.maze.consumeTile(tx, ty);
    if (!eaten) return;

    this.dotsEatenInLevel++;
    this.ghostHouse.onDotEaten(this.ghostMap);

    if (eaten === TILE.PELLET) {
      this.player.applyEatPause(1);
      this.scoring.onPelletEaten({ x: tx + 0.5, y: ty + 0.5 });
    } else if (eaten === TILE.ENERGIZER) {
      this.player.applyEatPause(3);
      this.scoring.onEnergizerEaten({ x: tx + 0.5, y: ty + 0.5 });
      this._activateEnergizer();
    }

    // Bonus fruit spawn checks at 70 and 170 dots
    if (!this.bonusState.spawned70 && this.dotsEatenInLevel >= 70) {
      this.bonusState.spawned70 = true;
      this._spawnBonus();
    } else if (!this.bonusState.spawned170 && this.dotsEatenInLevel >= 170) {
      this.bonusState.spawned170 = true;
      this._spawnBonus();
    }

    // Level clear check
    if (this.maze.remainingCollectibles <= 0) {
      this._triggerLevelClear();
    }
  }

  _activateEnergizer() {
    const activated = this.timing.startFrightened(
      this.levelConfig.frightDuration,
      this.levelConfig.frightFlashes
    );

    // Ghosts reverse immediately even when frightDuration === 0 (level 17/19+)
    for (const ghost of this.ghosts) {
      if (ghost.mode === GHOST_MODE.CHASE || ghost.mode === GHOST_MODE.SCATTER) {
        ghost.reversePending = true;
        if (activated) {
          ghost.mode = GHOST_MODE.FRIGHTENED;
          ghost.frightenedVisual = true;
          ghost.frightenedFlashing = false;
        }
      } else if (ghost.mode === GHOST_MODE.IN_HOUSE || ghost.mode === GHOST_MODE.EXITING_HOUSE) {
        if (activated) {
          ghost.frightenedVisual = true;
          ghost.frightenedFlashing = false;
        }
      }
    }
  }

  _spawnBonus() {
    this.bonusState.active = true;
    this.bonusState.item = this.levelConfig.bonusItem;
    this.bonusState.timer = 9.5;
    this.eventBus.emit('bonusSpawned', { item: this.bonusState.item });
  }

  _updateCruiseElroy() {
    const blinky = this.ghostMap[GHOST_ID.BLINKY];
    const clyde = this.ghostMap[GHOST_ID.CLYDE];
    if (!blinky) return;

    // Elroy stays disabled while Clyde is still in the house
    if (clyde && clyde.mode === GHOST_MODE.IN_HOUSE) {
      blinky.elroyStage = 0;
      return;
    }

    const remaining = this.maze.remainingCollectibles;
    if (remaining <= this.levelConfig.elroy2Dots) {
      blinky.elroyStage = 2;
    } else if (remaining <= this.levelConfig.elroy1Dots) {
      blinky.elroyStage = 1;
    } else {
      blinky.elroyStage = 0;
    }
  }

  _triggerPlayerDeath() {
    this.state = GAME_STATE.DYING;
    this.stateTimer = 1.35;
    this.player.deathProgress = 0;
    this.scoring.livesLostThisStage++;
    this.eventBus.emit('playerDied', { livesRemaining: this.player.lives - 1 });
  }

  _handleDeathComplete() {
    this.player.lives--;
    if (this.player.lives <= 0) {
      this._triggerGameOver('OUT OF LIVES');
      return;
    }

    this.ghostHouse.onLifeLost();
    this._resetActorsForRound();
    // Brief spawn shield in modernized modes to prevent unfair spawn-camping
    this.player.invulnerableTimer = 1.25;
    this.state = GAME_STATE.READY;
    this.stateTimer = 1.3;
  }

  _triggerLevelClear() {
    // Challenge Ops 1 combo check: if requiredGhostsCombo not yet hit, award clear anyway OR validate
    if (this.mode === GAME_MODE.TIME_ATTACK && this.modeTimer > 0) {
      const timeBonus = Math.round(this.modeTimer) * 25;
      this.scoring.addPoints(timeBonus);
    }

    this.state = GAME_STATE.LEVEL_CLEAR;
    this.stateTimer = 1.85;
    this.eventBus.emit('levelCleared', {
      level: this.level,
      score: this.scoring.score,
      flawless: this.scoring.livesLostThisStage === 0,
      timeRemaining: this.modeTimer,
      mode: this.mode,
    });
  }

  _handleLevelClearAdvance() {
    if (this.mode === GAME_MODE.TIME_ATTACK) {
      const totalStages = GAME_MODES[GAME_MODE.TIME_ATTACK].totalStages;
      if (this.level >= totalStages) {
        this._triggerVictory();
        return;
      }
      this._loadLevel(this.level + 1, false);
      return;
    }

    if (this.mode === GAME_MODE.CHALLENGE) {
      if (this.level >= CHALLENGE_STAGES.length) {
        this._triggerVictory();
        return;
      }
      this._loadLevel(this.level + 1, false);
      return;
    }

    if (this.mode === GAME_MODE.CLASSIC && this.levelConfig.hasIntermission) {
      this.state = GAME_STATE.INTERMISSION;
      this.stateTimer = 4.2;
      this.eventBus.emit('intermissionStarted', { afterLevel: this.level });
      return;
    }

    this._loadLevel(this.level + 1, false);
  }

  _triggerGameOver(reason = 'GAME OVER') {
    this.state = GAME_STATE.GAME_OVER;
    this.eventBus.emit('gameOver', {
      reason,
      score: this.scoring.score,
      highScore: this.scoring.highScore,
      level: this.level,
      mode: this.mode,
      stats: this.getRunSummary(),
    });
  }

  _triggerVictory() {
    this.state = GAME_STATE.VICTORY;
    this.eventBus.emit('victory', {
      score: this.scoring.score,
      highScore: this.scoring.highScore,
      level: this.level,
      mode: this.mode,
      timeRemaining: this.modeTimer,
      stats: this.getRunSummary(),
    });
  }

  getRunSummary() {
    return {
      score: this.scoring.score,
      highScore: this.scoring.highScore,
      level: this.level,
      mode: this.mode,
      difficulty: this.difficulty,
      pelletsEaten: this.scoring.pelletsEatenRun,
      energizersEaten: this.scoring.energizersEatenRun,
      ghostsEaten: this.scoring.ghostsEatenRun,
      bonusesCollected: this.scoring.bonusesCollectedRun,
      maxGhostCombo: this.scoring.maxGhostCombo,
    };
  }
}
