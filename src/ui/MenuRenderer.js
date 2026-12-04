import { DIFFICULTY, GAME_MODE } from '../core/constants.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { GHOST_DEFINITIONS, GHOST_ORDER } from '../data/ghosts.js';
import { BONUS_ITEMS, DIFFICULTY_MODIFIERS } from '../data/levels.js';
import { CHALLENGE_STAGES, GAME_MODES } from '../data/modes.js';

export class MenuRenderer {
  constructor(storage, callbacks) {
    this.storage = storage;
    this.cb = callbacks;
  }

  renderMainMenu(container) {
    const mode = GAME_MODES[this.storage.data.selectedMode] || GAME_MODES.classic;
    const diff =
      DIFFICULTY_MODIFIERS[this.storage.data.selectedDifficulty] ||
      DIFFICULTY_MODIFIERS.normal;
    const highScore = this.storage.getOverallHighScore();

    container.innerHTML = `
      <div class="cabinet-panel main-menu">
        <div class="hero-marquee">
          <div class="marquee-kicker">ARCADE TACTICAL EDITION</div>
          <h1 class="game-logo">MAZE HUNTER</h1>
          <p class="tagline">ENTER THE MAZE. OUTSMART THE HUNTERS.</p>
          <div class="parade-track" aria-hidden="true">
            <span class="sprite-pac"></span>
            <span class="sprite-pellet"></span>
            <span class="sprite-pellet"></span>
            <span class="sprite-ghost g-blinky"></span>
            <span class="sprite-ghost g-pinky"></span>
            <span class="sprite-ghost g-inky"></span>
            <span class="sprite-ghost g-clyde"></span>
          </div>
          <div class="hi-pill">TOP RECORD: <strong>${String(highScore).padStart(6, '0')}</strong></div>
        </div>

        <div class="active-loadout">
          <span>MODE: <strong>${mode.title}</strong></span>
          <span>DIFFICULTY: <strong>${diff.label.toUpperCase()}</strong></span>
        </div>

        <div class="menu-actions-primary">
          <button class="btn-arcade btn-primary" data-action="play">
            <span class="btn-glyph">▶</span> START MISSION
          </button>
          <button class="btn-arcade btn-accent" data-action="modes">
            GAME MODES &amp; DIFFICULTY
          </button>
        </div>

        <nav class="menu-grid-nav" aria-label="Game Menu">
          <button class="btn-tile" data-screen="howToPlay">HOW TO PLAY</button>
          <button class="btn-tile" data-screen="highScores">HIGH SCORES</button>
          <button class="btn-tile" data-screen="statistics">STATISTICS</button>
          <button class="btn-tile" data-screen="achievements">ACHIEVEMENTS</button>
          <button class="btn-tile" data-action="settings">SETTINGS</button>
          <button class="btn-tile" data-screen="credits">CREDITS</button>
        </nav>
      </div>
    `;
    this._bindCommonButtons(container);
  }

  renderModeSelect(container) {
    const selectedMode = this.storage.data.selectedMode;
    const selectedDiff = this.storage.data.selectedDifficulty;

    const modeCards = Object.values(GAME_MODES)
      .map((m) => {
        const active = m.id === selectedMode ? 'is-selected' : '';
        return `
          <button class="mode-card ${active}" data-select-mode="${m.id}">
            <div class="mode-card-head">
              <span class="mode-title" style="color:${m.accent}">${m.title}</span>
              <span class="mode-badge">${m.badge}</span>
            </div>
            <div class="mode-sub">${m.subtitle}</div>
            <p class="mode-desc">${m.description}</p>
          </button>
        `;
      })
      .join('');

    const diffButtons = Object.values(DIFFICULTY_MODIFIERS)
      .map((d) => {
        const active = d.id === selectedDiff ? 'is-selected' : '';
        return `
          <button class="diff-pill ${active}" data-select-diff="${d.id}">
            <strong>${d.label.toUpperCase()}</strong>
            <span>${d.startingLives} Lives</span>
          </button>
        `;
      })
      .join('');

    const challengeNotes =
      selectedMode === GAME_MODE.CHALLENGE
        ? `<div class="challenge-preview">
            <div class="section-mini-title">CHALLENGE OPS BRIEFING</div>
            <ul>${CHALLENGE_STAGES.map(
              (s) => `<li><strong>${s.name}:</strong> ${s.objectiveText}</li>`
            ).join('')}</ul>
          </div>`
        : '';

    container.innerHTML = `
      <div class="cabinet-panel sub-screen">
        <div class="screen-header">
          <h2>SELECT MODE &amp; DIFFICULTY</h2>
          <button class="btn-back" data-screen="main">◀ BACK</button>
        </div>

        <div class="scroll-body">
          <div class="mode-grid">${modeCards}</div>

          ${challengeNotes}

          <div class="section-mini-title">DIFFICULTY PROTOCOL</div>
          <div class="diff-grid">${diffButtons}</div>
          <p class="diff-caption">${
            DIFFICULTY_MODIFIERS[selectedDiff]?.description || ''
          }</p>
        </div>

        <div class="screen-footer">
          <button class="btn-arcade btn-primary" data-action="play">
            LAUNCH ${GAME_MODES[selectedMode]?.title || 'GAME'}
          </button>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-select-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onSelectMode(btn.getAttribute('data-select-mode'));
      });
    });

    container.querySelectorAll('[data-select-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onSelectDifficulty(btn.getAttribute('data-select-diff'));
      });
    });

    this._bindCommonButtons(container);
  }

  renderHowToPlay(container) {
    const ghostCards = GHOST_ORDER.map((id) => {
      const g = GHOST_DEFINITIONS[id];
      return `
        <div class="ghost-dossier" style="border-left: 3px solid ${g.color}">
          <div class="ghost-dossier-title" style="color:${g.color}">
            ${g.name} <span>"${g.nickname}" — ${g.role}</span>
          </div>
          <p>${g.personality}</p>
        </div>
      `;
    }).join('');

    const bonusChips = BONUS_ITEMS.map(
      (b) => `<span class="bonus-chip" style="border-color:${b.color}">${b.name}: <strong>${b.points}</strong></span>`
    ).join('');

    container.innerHTML = `
      <div class="cabinet-panel sub-screen">
        <div class="screen-header">
          <h2>HOW TO PLAY</h2>
          <button class="btn-back" data-screen="main">◀ BACK</button>
        </div>
        <div class="scroll-body">
          <div class="info-block">
            <h3>CONTROLS</h3>
            <p><strong>Desktop:</strong> Arrow Keys or WASD to steer (corner-buffering supported). <strong>P / Esc</strong> Pause, <strong>R</strong> Restart, <strong>F</strong> Fullscreen, <strong>M</strong> Mute.</p>
            <p><strong>Mobile:</strong> Swipe directly on the maze or use the on-screen tactile D-Pad.</p>
          </div>
          <div class="info-block">
            <h3>THE FOUR HUNTERS (AI PERSONALITIES)</h3>
            <div class="ghost-dossier-list">${ghostCards}</div>
          </div>
          <div class="info-block">
            <h3>SCORING &amp; BONUSES</h3>
            <p>Pellet: <strong>10 pts</strong> • Power Pellet: <strong>50 pts</strong> • Hunters: <strong>200 / 400 / 800 / 1600 pts</strong> • Extra Life at <strong>10,000 pts</strong>.</p>
            <div class="bonus-grid">${bonusChips}</div>
          </div>
        </div>
      </div>
    `;
    this._bindCommonButtons(container);
  }

  renderHighScores(container) {
    const modes = Object.values(GAME_MODES);
    const sections = modes
      .map((m) => {
        const rows = this.storage.data.highScores[m.id] || [];
        const body =
          rows.length === 0
            ? `<div class="empty-row">No records yet. Enter the maze!</div>`
            : rows
                .slice(0, 5)
                .map(
                  (r, i) => `
                  <div class="score-row">
                    <span class="rank">#${i + 1}</span>
                    <span class="pts">${String(r.score).padStart(6, '0')}</span>
                    <span class="lvl">LVL ${r.level}</span>
                    <span class="diff">${r.difficulty.toUpperCase()}</span>
                    <span class="date">${r.date || '—'}</span>
                  </div>`
                )
                .join('');
        return `
          <div class="score-section">
            <h3 style="color:${m.accent}">${m.title}</h3>
            ${body}
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="cabinet-panel sub-screen">
        <div class="screen-header">
          <h2>HIGH SCORES</h2>
          <button class="btn-back" data-screen="main">◀ BACK</button>
        </div>
        <div class="scroll-body">${sections}</div>
      </div>
    `;
    this._bindCommonButtons(container);
  }

  renderStatistics(container) {
    const s = this.storage.data.stats;
    container.innerHTML = `
      <div class="cabinet-panel sub-screen">
        <div class="screen-header">
          <h2>CAREER STATISTICS</h2>
          <button class="btn-back" data-screen="main">◀ BACK</button>
        </div>
        <div class="scroll-body">
          <div class="stats-grid">
            <div class="stat-box"><span>GAMES PLAYED</span><strong>${s.gamesPlayed}</strong></div>
            <div class="stat-box"><span>TOTAL SCORE</span><strong>${s.totalScore.toLocaleString()}</strong></div>
            <div class="stat-box"><span>HIGHEST LEVEL</span><strong>${s.highestLevel}</strong></div>
            <div class="stat-box"><span>VICTORIES</span><strong>${s.wins}</strong></div>
            <div class="stat-box"><span>PELLETS EATEN</span><strong>${s.totalPellets.toLocaleString()}</strong></div>
            <div class="stat-box"><span>ENERGIZERS</span><strong>${s.totalEnergizers.toLocaleString()}</strong></div>
            <div class="stat-box"><span>HUNTERS CAUGHT</span><strong>${s.totalGhostsEaten.toLocaleString()}</strong></div>
            <div class="stat-box"><span>BONUSES CLAIMED</span><strong>${s.totalBonuses.toLocaleString()}</strong></div>
          </div>
        </div>
      </div>
    `;
    this._bindCommonButtons(container);
  }

  renderAchievements(container) {
    const unlocked = new Set(this.storage.data.achievements.unlockedIds);
    const unlockedAt = this.storage.data.achievements.unlockedAt;
    const cards = ACHIEVEMENTS.map((a) => {
      const isDone = unlocked.has(a.id);
      return `
        <div class="ach-card ${isDone ? 'is-unlocked' : 'is-locked'}">
          <div class="ach-icon">${a.icon}</div>
          <div class="ach-info">
            <div class="ach-title">${a.title}</div>
            <div class="ach-desc">${a.description}</div>
          </div>
          <div class="ach-status">${isDone ? unlockedAt[a.id] || 'UNLOCKED' : 'LOCKED'}</div>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="cabinet-panel sub-screen">
        <div class="screen-header">
          <h2>ACHIEVEMENTS (${unlocked.size}/${ACHIEVEMENTS.length})</h2>
          <button class="btn-back" data-screen="main">◀ BACK</button>
        </div>
        <div class="scroll-body">
          <div class="ach-list">${cards}</div>
        </div>
      </div>
    `;
    this._bindCommonButtons(container);
  }

  renderCredits(container) {
    container.innerHTML = `
      <div class="cabinet-panel sub-screen">
        <div class="screen-header">
          <h2>CREDITS &amp; ARCHITECTURE</h2>
          <button class="btn-back" data-screen="main">◀ BACK</button>
        </div>
        <div class="scroll-body">
          <div class="info-block">
            <h3>MAZE HUNTER</h3>
            <p><strong>Created &amp; Authored By:</strong> Barath</p>
            <p><strong>Tagline:</strong> ENTER THE MAZE. OUTSMART THE HUNTERS.</p>
            <p><strong>Engineering:</strong> Built from reverse-engineering research of classic 1980 arcade maze-chase architecture—featuring 4 distinct deterministic Ghost AI controllers, 60 Hz fixed-timestep simulation, corner-buffered navigation, and original procedural Web Audio synthesis.</p>
          </div>
          <div class="info-block">
            <h3>ORIGINAL ASSETS &amp; COMPLIANCE</h3>
            <p>All visuals, sound waveforms, mazes beyond the classic grid study, and code in MAZE HUNTER are 100% original implementations. No proprietary arcade ROMs or copyrighted audio/sprite assets are used.</p>
          </div>
        </div>
      </div>
    `;
    this._bindCommonButtons(container);
  }

  _bindCommonButtons(container) {
    container.querySelectorAll('[data-screen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.cb.onNavigate(btn.getAttribute('data-screen'));
      });
    });
    container.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.getAttribute('data-action');
        if (action === 'play') this.cb.onPlay();
        else if (action === 'modes') this.cb.onNavigate('modeSelect');
        else if (action === 'settings') this.cb.onOpenSettings();
      });
    });
  }
}
