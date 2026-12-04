import './styles.css';
import { FIXED_DT, GAME_STATE, MAX_FRAME_DELTA } from './core/constants.js';
import { EventBus } from './core/EventBus.js';
import { GameEngine } from './engine/GameEngine.js';
import { WebAudioEngine } from './audio/WebAudioEngine.js';
import { InputManager } from './input/InputManager.js';
import { CanvasRenderer } from './rendering/CanvasRenderer.js';
import { ParticleSystem } from './rendering/ParticleSystem.js';
import { StorageManager } from './storage/StorageManager.js';
import { AchievementTracker } from './ui/AchievementTracker.js';
import { MenuRenderer } from './ui/MenuRenderer.js';

class MazeHunterApp {
  constructor() {
    this.storage = new StorageManager();
    this.eventBus = new EventBus();
    this.audio = new WebAudioEngine();
    this.particles = new ParticleSystem();

    this.engine = new GameEngine({
      eventBus: this.eventBus,
      mode: this.storage.data.selectedMode,
      difficulty: this.storage.data.selectedDifficulty,
      highScore: this.storage.getOverallHighScore(),
      settings: this.storage.data.settings,
    });

    this.dom = {
      app: document.getElementById('app'),
      scanlines: document.getElementById('scanlines'),
      menuLayer: document.getElementById('menu-layer'),
      gameShell: document.getElementById('game-shell'),
      canvas: document.getElementById('game-canvas'),
      touchControls: document.getElementById('touch-controls'),
      overlayModal: document.getElementById('overlay-modal'),
      overlayCard: document.getElementById('overlay-card'),
      settingsDrawer: document.getElementById('settings-drawer'),
      toast: document.getElementById('toast-banner'),
      btnPause: document.getElementById('btn-pause'),
      btnRestart: document.getElementById('btn-restart'),
      btnMute: document.getElementById('btn-mute'),
      btnSettingsIngame: document.getElementById('btn-settings-ingame'),
      btnFullscreen: document.getElementById('btn-fullscreen'),
      btnExitMenu: document.getElementById('btn-exit-menu'),
      touchPauseBtn: document.getElementById('touch-pause-btn'),
      touchRestartBtn: document.getElementById('touch-restart-btn'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      optVolume: document.getElementById('opt-volume'),
      optMute: document.getElementById('opt-mute'),
      optSwipe: document.getElementById('opt-swipe'),
      optTouchpad: document.getElementById('opt-touchpad'),
      optParticles: document.getElementById('opt-particles'),
      optTargets: document.getElementById('opt-targets'),
      optUpbug: document.getElementById('opt-upbug'),
      optScanlines: document.getElementById('opt-scanlines'),
      btnResetSave: document.getElementById('btn-reset-save'),
    };

    this.renderer = new CanvasRenderer(this.dom.canvas, this.particles);
    this.currentScreen = 'main';
    this.lastFrameTime = 0;
    this.accumulator = 0;
    this.toastTimer = null;

    this.achievements = new AchievementTracker(
      this.storage,
      this.eventBus,
      (meta) => this.showToast(`ACHIEVEMENT UNLOCKED: ${meta.icon} ${meta.title}`)
    );

    this.menuRenderer = new MenuRenderer(this.storage, {
      onNavigate: (screen) => this.navigateMenu(screen),
      onPlay: () => this.launchGame(),
      onSelectMode: (mode) => {
        this.storage.setSelection(mode, this.storage.data.selectedDifficulty);
        this.audio.playMenuSelect();
        this.navigateMenu('modeSelect');
      },
      onSelectDifficulty: (diff) => {
        this.storage.setSelection(this.storage.data.selectedMode, diff);
        this.audio.playMenuSelect();
        this.navigateMenu('modeSelect');
      },
      onOpenSettings: () => this.openSettings(),
    });

    this.input = new InputManager({
      onDirection: (dir) => {
        this.audio.ensureContext();
        this.engine.setInputDirection(dir);
      },
      onPause: () => this.handlePauseToggle(),
      onRestart: () => {
        if (!this.dom.gameShell.classList.contains('hidden')) {
          this.restartGame();
        }
      },
      onFullscreen: () => this.toggleFullscreen(),
      onMute: () => this.toggleMute(),
      onAction: () => {
        this.audio.ensureContext();
        if (this.engine.state === GAME_STATE.INTERMISSION) {
          this.engine.skipIntermission();
        }
      },
    });

    this._bindEvents();
    this._applySettings();
    this.navigateMenu('main');
    this._startLoop();
  }

  _bindEvents() {
    this.input.attach(this.dom.canvas, this.dom.touchControls);

    this.dom.btnPause.addEventListener('click', () => this.handlePauseToggle());
    this.dom.touchPauseBtn.addEventListener('click', () => this.handlePauseToggle());
    this.dom.btnRestart.addEventListener('click', () => this.restartGame());
    this.dom.touchRestartBtn.addEventListener('click', () => this.restartGame());
    this.dom.btnMute.addEventListener('click', () => this.toggleMute());
    this.dom.btnSettingsIngame.addEventListener('click', () => this.openSettings());
    this.dom.btnFullscreen.addEventListener('click', () => this.toggleFullscreen());
    this.dom.btnExitMenu.addEventListener('click', () => this.exitToMenu());
    this.dom.btnCloseSettings.addEventListener('click', () => this.closeSettings());

    this.dom.optVolume.addEventListener('input', (e) => {
      this._updateSetting({ volume: parseFloat(e.target.value) });
    });
    this.dom.optMute.addEventListener('change', (e) => {
      this._updateSetting({ muted: e.target.checked });
    });
    this.dom.optSwipe.addEventListener('change', (e) => {
      this._updateSetting({ swipeControls: e.target.checked });
    });
    this.dom.optTouchpad.addEventListener('change', (e) => {
      this._updateSetting({ touchPadMode: e.target.value });
    });
    this.dom.optParticles.addEventListener('change', (e) => {
      this._updateSetting({ showParticles: e.target.checked });
    });
    this.dom.optTargets.addEventListener('change', (e) => {
      this._updateSetting({ showTargetOverlay: e.target.checked });
    });
    this.dom.optUpbug.addEventListener('change', (e) => {
      this._updateSetting({ authenticOverflowBug: e.target.checked });
    });
    this.dom.optScanlines.addEventListener('change', (e) => {
      this._updateSetting({ scanlines: e.target.checked });
    });
    this.dom.btnResetSave.addEventListener('click', () => {
      this.storage.resetAll();
      this.engine.scoring.highScore = 0;
      this._applySettings();
      this.showToast('SAVED DATA RESET');
      if (!this.dom.menuLayer.classList.contains('hidden')) {
        this.navigateMenu(this.currentScreen);
      }
    });

    window.addEventListener('resize', () => this._updateTouchVisibility());

    // Simulation EventBus -> Audio, Particles, Persistence, Modals
    this.eventBus.on('gameStarted', () => {
      this.particles.clear();
      this.audio.playIntroFanfare();
    });
    this.eventBus.on('pelletEaten', ({ pos }) => {
      this.audio.playPelletChomp();
      this.particles.emitBurst(pos.x, pos.y, '#ffe8a3', 4, 1.8);
    });
    this.eventBus.on('energizerEaten', ({ pos }) => {
      this.audio.playEnergizerPickup();
      this.particles.emitBurst(pos.x, pos.y, '#38bdf8', 14, 3.6);
    });
    this.eventBus.on('ghostEaten', ({ pos }) => {
      this.audio.playGhostEaten();
      this.particles.emitBurst(pos.x, pos.y, '#23e6ff', 16, 4.2);
    });
    this.eventBus.on('bonusCollected', ({ bonus }) => {
      this.audio.playBonusPickup();
      this.particles.emitBurst(this.engine.maze.bonusSpawn.x + 0.5, this.engine.maze.bonusSpawn.y + 0.5, bonus.color, 14, 3.5);
    });
    this.eventBus.on('extraLife', () => {
      this.audio.playExtraLife();
      this.showToast('1UP! EXTRA LIFE AWARDED');
    });
    this.eventBus.on('playerDied', () => {
      this.audio.playPlayerDeath();
      this.particles.emitBurst(this.engine.player.x, this.engine.player.y, '#ffd82b', 18, 4.0);
    });
    this.eventBus.on('levelCleared', () => {
      this.audio.playLevelClear();
    });
    this.eventBus.on('gameOver', (payload) => {
      this.audio.playGameOver();
      this._finalizeRun(payload.stats, false);
      this._showEndModal('GAME OVER', payload.reason, payload.stats, false);
    });
    this.eventBus.on('victory', (payload) => {
      this.audio.playVictory();
      this._finalizeRun(payload.stats, true);
      this._showEndModal('MISSION VICTORY!', 'ALL OBJECTIVES CLEARED', payload.stats, true);
    });
  }

  _finalizeRun(summary, won) {
    this.storage.recordRun({ ...summary, won });
    this.achievements.checkRunTotals(summary);
    this.engine.scoring.setHighScore(this.storage.getOverallHighScore());
  }

  _updateSetting(partial) {
    this.storage.updateSettings(partial);
    this._applySettings();
  }

  _applySettings() {
    const s = this.storage.data.settings;
    this.audio.setVolume(s.volume);
    this.audio.setMuted(s.muted);
    this.particles.setEnabled(s.showParticles);
    this.input.setSwipeEnabled(s.swipeControls);
    this.engine.updateSettings(s);

    this.dom.optVolume.value = String(s.volume);
    this.dom.optMute.checked = s.muted;
    this.dom.optSwipe.checked = s.swipeControls;
    this.dom.optTouchpad.value = s.touchPadMode;
    this.dom.optParticles.checked = s.showParticles;
    this.dom.optTargets.checked = s.showTargetOverlay;
    this.dom.optUpbug.checked = s.authenticOverflowBug;
    this.dom.optScanlines.checked = s.scanlines;

    this.dom.btnMute.textContent = s.muted ? 'MUTED' : 'SFX ON';
    this.dom.scanlines.classList.toggle('hidden', !s.scanlines);
    this._updateTouchVisibility();
  }

  _updateTouchVisibility() {
    const mode = this.storage.data.settings.touchPadMode;
    const isNarrowOrTouch =
      window.innerWidth <= 900 ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    const show = mode === 'always' || (mode === 'auto' && isNarrowOrTouch);
    this.dom.touchControls.classList.toggle('hidden', !show);
  }

  navigateMenu(screen) {
    this.currentScreen = screen;
    this.audio.playMenuHover();
    switch (screen) {
      case 'modeSelect':
        this.menuRenderer.renderModeSelect(this.dom.menuLayer);
        break;
      case 'howToPlay':
        this.menuRenderer.renderHowToPlay(this.dom.menuLayer);
        break;
      case 'highScores':
        this.menuRenderer.renderHighScores(this.dom.menuLayer);
        break;
      case 'statistics':
        this.menuRenderer.renderStatistics(this.dom.menuLayer);
        break;
      case 'achievements':
        this.menuRenderer.renderAchievements(this.dom.menuLayer);
        break;
      case 'credits':
        this.menuRenderer.renderCredits(this.dom.menuLayer);
        break;
      default:
        this.menuRenderer.renderMainMenu(this.dom.menuLayer);
        break;
    }
  }

  launchGame() {
    this.audio.ensureContext();
    this.audio.playMenuSelect();
    this.dom.menuLayer.classList.add('hidden');
    this.dom.gameShell.classList.remove('hidden');
    this.dom.overlayModal.classList.add('hidden');
    this.closeSettings();
    this._updateTouchVisibility();

    this.engine.scoring.setHighScore(this.storage.getOverallHighScore());
    this.engine.startNewGame(
      this.storage.data.selectedMode,
      this.storage.data.selectedDifficulty
    );
  }

  restartGame() {
    this.audio.ensureContext();
    this.audio.playMenuSelect();
    this.dom.overlayModal.classList.add('hidden');
    this.engine.restart();
  }

  exitToMenu() {
    this.dom.overlayModal.classList.add('hidden');
    this.dom.gameShell.classList.add('hidden');
    this.dom.menuLayer.classList.remove('hidden');
    this.engine.state = GAME_STATE.MENU;
    this.navigateMenu('main');
  }

  handlePauseToggle() {
    if (this.dom.gameShell.classList.contains('hidden')) return;
    const paused = this.engine.togglePause();
    if (paused) {
      this._showPauseModal();
    } else if (this.engine.state !== GAME_STATE.GAME_OVER && this.engine.state !== GAME_STATE.VICTORY) {
      this.dom.overlayModal.classList.add('hidden');
    }
  }

  toggleMute() {
    this._updateSetting({ muted: !this.storage.data.settings.muted });
  }

  toggleFullscreen() {
    const target = document.documentElement;
    if (!document.fullscreenElement) {
      if (target.requestFullscreen) {
        target.requestFullscreen().catch(() => {
          this.showToast('FULLSCREEN BLOCKED BY BROWSER');
        });
      }
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  openSettings() {
    this.dom.settingsDrawer.classList.remove('hidden');
  }

  closeSettings() {
    this.dom.settingsDrawer.classList.add('hidden');
  }

  _showPauseModal() {
    this.dom.overlayCard.innerHTML = `
      <h2>PAUSED</h2>
      <p style="color:var(--text-muted); font-size:13px;">
        Mode: ${this.engine.mode.toUpperCase()} • Level ${this.engine.level}
      </p>
      <button class="btn-arcade btn-primary" data-modal="resume">RESUME MISSION</button>
      <button class="btn-arcade btn-accent" data-modal="restart">RESTART</button>
      <button class="btn-arcade btn-accent" data-modal="settings">SETTINGS</button>
      <button class="btn-arcade btn-accent" data-modal="menu">MAIN MENU</button>
    `;
    this.dom.overlayModal.classList.remove('hidden');
    this.dom.overlayCard.querySelector('[data-modal="resume"]').onclick = () => this.handlePauseToggle();
    this.dom.overlayCard.querySelector('[data-modal="restart"]').onclick = () => this.restartGame();
    this.dom.overlayCard.querySelector('[data-modal="settings"]').onclick = () => this.openSettings();
    this.dom.overlayCard.querySelector('[data-modal="menu"]').onclick = () => this.exitToMenu();
  }

  _showEndModal(title, subtitle, stats, isVictory) {
    this.dom.overlayCard.innerHTML = `
      <h2 style="color:${isVictory ? 'var(--green)' : 'var(--red)'}">${title}</h2>
      <p style="color:var(--text-muted); font-size:12px;">${subtitle}</p>
      <div class="modal-stats">
        <div class="stat-box"><span>SCORE</span><strong>${stats.score}</strong></div>
        <div class="stat-box"><span>HIGH SCORE</span><strong>${stats.highScore}</strong></div>
        <div class="stat-box"><span>LEVEL REACHED</span><strong>${stats.level}</strong></div>
        <div class="stat-box"><span>HUNTERS CAUGHT</span><strong>${stats.ghostsEaten}</strong></div>
      </div>
      <button class="btn-arcade btn-primary" data-modal="retry">PLAY AGAIN</button>
      <button class="btn-arcade btn-accent" data-modal="menu">MAIN MENU</button>
    `;
    this.dom.overlayModal.classList.remove('hidden');
    this.dom.overlayCard.querySelector('[data-modal="retry"]').onclick = () => this.restartGame();
    this.dom.overlayCard.querySelector('[data-modal="menu"]').onclick = () => this.exitToMenu();
  }

  showToast(message) {
    this.dom.toast.textContent = message;
    this.dom.toast.classList.remove('hidden');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.dom.toast.classList.add('hidden');
    }, 3200);
  }

  _startLoop() {
    const tick = (now) => {
      if (!this.lastFrameTime) this.lastFrameTime = now;
      const frameDelta = Math.min(MAX_FRAME_DELTA, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;

      this.accumulator += frameDelta;
      while (this.accumulator >= FIXED_DT) {
        this.engine.step(FIXED_DT);
        this.particles.update(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }

      if (!this.dom.gameShell.classList.contains('hidden')) {
        this.renderer.render(this.engine, frameDelta);
        const total = Math.max(1, this.engine.maze.totalPellets + this.engine.maze.totalEnergizers);
        this.audio.updateAmbient(frameDelta, {
          isPlaying: this.engine.state === GAME_STATE.PLAYING,
          isFrightened: this.engine.timing.isFrightenedActive,
          dotsRatio: this.engine.maze.remainingCollectibles / total,
        });
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__MAZE_HUNTER__ = new MazeHunterApp();
});
