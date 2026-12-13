# MAZE HUNTER

### *ENTER THE MAZE. OUTSMART THE HUNTERS.*

**MAZE HUNTER** is a responsive, arcade-accurate browser maze-chase game engineered from reverse-engineering research into the classic 1980 arcade PAC-MAN architecture. It combines faithful deterministic gameplay—four distinct Ghost AI personalities, corner-buffered navigation, Cruise Elroy escalation, and authentic level progression—with modern game modes, procedural Web Audio synthesis, responsive mobile/desktop controls, and LocalStorage persistence.

---

## Features

- **Faithful Arcade Simulation (`60 Hz` Fixed Timestep):** Grid-aligned movement, cornering pre-turn/post-turn buffering, 1-frame/3-frame dot-eating pauses, tunnel speed penalties, and red-zone no-upward-turn rules.
- **Four Distinct Ghost AI Personalities:**
  - **Blinky (*Shadow*):** Direct pursuer with two-tier **Cruise Elroy** acceleration & scatter override.
  - **Pinky (*Speedy*):** Ambush flanker targeting 4 tiles ahead (with toggleable classic UP-direction overflow quirk).
  - **Inky (*Bashful*):** Vector tactician doubling the vector from Blinky through 2 tiles ahead of the player.
  - **Clyde (*Pokey*):** Distance-gated guard chasing directly at `>= 8` tiles and retreating to `(0, 35)` when closer.
- **5 Validated Mazes:** Classic `28x36` (`240` pellets + `4` energizers = `244` collectibles) plus 4 original layouts (*Neon Crossroads*, *Twin Warp Vault*, *Zero-Power Sector*, *Cyber Citadel*).
- **4 Game Modes & 4 Difficulty Tiers:** *Classic Arcade*, *Endless Pursuit*, *Time Attack*, and *Challenge Ops* across *Cadet*, *Arcade*, *Hunter*, and *Overdrive* difficulties.
- **Original Procedural Web Audio Synth:** 100% original Web Audio API arcade sound effects, dynamic siren pitch scaling, volume slider, and mute toggle.
- **Full Desktop & Mobile Support:** Native Fullscreen API, keyboard controls, touch swipe gestures, compact on-screen D-pad, safe-area support, and zero-scroll mobile play (`320px`–`430px+` portrait & landscape).
- **Persistent Progression:** Validated `localStorage` persistence for per-mode high scores, career statistics, settings, and 10 unlockable achievements.

---

## Screenshots

> Run `npm run dev` locally to preview the animated neon marquee main menu, live HUD & electric-blue maze canvas, Ghost AI target vector overlay, and mobile touch controls.

*(Add captured gameplay screenshots under `public/assets/` here if publishing to GitHub.)*

---

## Game Modes

| Mode | Description |
| :--- | :--- |
| **Classic Arcade** | Faithful 1980 ruleset: 244 collectibles, wave timers, bonus symbols (`100`–`5,000` pts), 10,000-pt 1UP, and coffee-break intermissions after levels 2, 5, 9, 13, 17. |
| **Endless Pursuit** | Continuous rotating labyrinths with escalating hunter speeds beyond Level 10. |
| **Time Attack** | 3-stage countdown blitz where unused seconds award bonus points (`25 pts/sec`). |
| **Challenge Ops** | 4 handcrafted tactical missions including dual-tunnel blitzes and Zero-Energizer Stealth. |

---

## Controls

### Desktop
- **Move / Steer:** `Arrow Keys` or `W A S D`
- **Pause / Resume:** `P` or `Esc`
- **Restart Mission:** `R`
- **Toggle Fullscreen:** `F`
- **Mute / Unmute Audio:** `M`
- **Skip Intermission:** `Space` / `Enter` / Click

### Mobile / Tablet
- **Touch Swipe:** Swipe anywhere on the game canvas.
- **Virtual D-Pad:** Compact tactile directional pad + Pause/Retry buttons sized to fit within `100dvh` without page scrolling.

---

## Technology Stack

- **Core:** Vanilla ES Modules (JavaScript), HTML5 2D Canvas, CSS3 (`100dvh`, `aspect-ratio`, safe-area insets)
- **Audio:** Native Web Audio API procedural synthesizer
- **Build Tool:** Vite 6
- **Test Runner:** Vitest 3
- **Storage:** Validated browser `localStorage`

---

## Project Architecture

```text
MAZE-HUNTER/
  research/                     # Phase 1 reverse-engineering & blueprint docs
  public/
    assets/                     # Original SVG favicon & branding assets
    audio/                      # Procedural audio cue manifest
    sprites/                    # Original vector sprite badges
  src/
    core/                       # Constants, SeededRNG, EventBus
    data/                       # Mazes, Level Table A.1, Ghosts, Modes, Achievements
    maze/                       # MazeMap & BFS MazeValidator
    entities/                   # Player & Ghost models
    ai/                         # BlinkyAI, PinkyAI, InkyAI, ClydeAI, GhostHouseManager
    systems/                    # CollisionSystem, ScoringSystem, TimingSystem
    engine/                     # Fixed-timestep 60Hz GameEngine
    rendering/                  # CanvasRenderer & ParticleSystem
    audio/                      # WebAudioEngine
    input/                      # Keyboard, Touch Swipe & Virtual D-Pad
    storage/                    # Schema-validated StorageManager
    ui/                         # MenuRenderer & AchievementTracker
    main.js                     # App bootstrap & game loop
    styles.css                  # Responsive retro-neon cabinet stylesheet
  tests/                        # Automated Vitest suite (maze, player, ghostAI, game)
  index.html
  package.json
  vite.config.js
```

---

## Installation & Commands

### Prerequisites
- Node.js `>= 18` and `npm`

### Install Dependencies
```bash
npm install
```

### Development Server
```bash
npm run dev
```
Open the printed local URL (default `http://localhost:5173`) in **Microsoft Edge** or any modern browser.

### Production Build
```bash
npm run build
npm run preview
```

### Run Automated Tests
```bash
npm test
```

---

🎮 **Live Demo:** https://barath-codes-007.github.io/MAZE-HUNTER/

## Research Documentation

Detailed Phase 1 technical research is available in [research/RESEARCH_REPORT.md](research/RESEARCH_REPORT.md), covering:
- [GAME_MECHANICS.md](research/GAME_MECHANICS.md)
- [GHOST_AI_ANALYSIS.md](research/GHOST_AI_ANALYSIS.md)
- [MAZE_SYSTEM.md](research/MAZE_SYSTEM.md)
- [SCORING_AND_PROGRESSION.md](research/SCORING_AND_PROGRESSION.md)
- [IMPLEMENTATION_BLUEPRINT.md](research/IMPLEMENTATION_BLUEPRINT.md)
- [TESTING_STRATEGY.md](research/TESTING_STRATEGY.md)

---

## Credits & Author

- **Author:** Barath
- **Original Research Reference:** *The Pac-Man Dossier* (Jamey Pittman) & classic arcade technical documentation.
- **Compliance:** 100% original code, vector/canvas artwork, and procedural audio synthesis. No proprietary ROMs or copyrighted assets are included.

---

## License

This project is licensed under the MIT License — see [LICENSE](./LICENSE).
