# MAZE HUNTER — Implementation Blueprint & Technical Architecture

## 1. Architectural Vision

**MAZE HUNTER** (`ENTER THE MAZE. OUTSMART THE HUNTERS.`) is engineered as a modular, zero-framework ES Module + HTML5 Canvas web application built with **Vite** and tested with **Vitest**. The simulation core is completely decoupled from DOM/Canvas rendering and audio playback, allowing deterministic headless unit/integration tests at `60 Hz` tick precision.

---

## 2. Project Directory Architecture

```text
MAZE-HUNTER/
  research/                     # Phase 1 technical research deliverables
  public/
    assets/                     # Favicon / branding SVG assets
    audio/                      # Documented procedural Web Audio manifest
    sprites/                    # Vector/pixel-art reference icons
  src/
    core/                       # Event bus, constants, math/RNG, state machine
    engine/                     # Fixed-timestep GameEngine & mode controllers
    entities/                   # Player & Ghost entity models + animation state
    ai/                         # 4 independent Ghost AI controllers + GhostHouseManager
    maze/                       # TileMap, MazeValidator, MazeRegistry
    systems/                    # CollisionSystem, ScoringSystem, TimingSystem, Progression
    rendering/                  # CanvasRenderer, PixelArtSprites, ParticleSystem, HUD
    audio/                      # WebAudioEngine (procedural arcade synth)
    input/                      # KeyboardInput, TouchSwipeInput, VirtualDPad
    ui/                         # MenuManager, Screens (Main, Modes, Settings, Stats, etc.)
    storage/                    # StorageManager (validated LocalStorage persistence)
    data/                       # Mazes, LevelConfigs, GhostConfigs, Achievements, Modes
    main.js                     # Application entry point & bootstrap
  tests/                        # Automated Vitest suite (player, maze, ai, game, storage)
  index.html
  package.json
  vite.config.js
  README.md
```

---

## 3. Core Subsystem Specifications

### 3.1 Core & Timing (`src/core/`, `src/systems/TimingSystem.js`)
- **Fixed Timestep:** `TICK_RATE = 60` (`dt = 1 / 60` seconds per simulation step), clamped max accumulator (`0.1s`) to prevent spiral-of-death on tab backgrounding.
- **TimingSystem:** Manages:
  - Scatter/Chase wave schedule (exact Level 1, 2–4, 5+ wave durations, paused during Frightened mode).
  - Frightened timer + warning flash cadence.
  - Ghost-eaten freeze timer (`~0.85s` / `50` ticks), Ready banner timer, Death sequence timer, Level clear celebration timer.
  - Mode-specific timers (Time Attack countdown clock).

### 3.2 Game-State Machine (`src/core/StateMachine.js`, `src/engine/GameEngine.js`)
Top-level UI/Application states:
- `MENU` -> `MODE_SELECT` / `SETTINGS` / `HOW_TO_PLAY` / `HIGH_SCORES` / `STATISTICS` / `ACHIEVEMENTS` / `CREDITS`
- `PLAYING` (sub-states: `READY`, `ACTIVE`, `PAUSED`, `GHOST_EATEN_PAUSE`, `DYING`, `LEVEL_CLEAR`, `INTERMISSION`, `GAME_OVER`, `VICTORY`)

### 3.3 Maze & Tile System (`src/maze/`)
- **`MazeMap`:** `28 x 36` grid (`TILE_SIZE = 20` logical render px -> `560 x 720` crisp internal canvas, scaled cleanly via CSS/DPR while preserving `7:9` aspect ratio).
- **Tile Types:** `WALL`, `CORRIDOR`, `PELLET`, `ENERGIZER`, `GHOST_DOOR`, `GHOST_HOUSE`, `TUNNEL`, `NO_UP_ZONE`.
- **`MazeValidator`:** Validates every maze at boot and in tests:
  - Entity spawns are walkable and inside bounds.
  - Zero isolated unreachable pellets (BFS from player spawn).
  - Zero dead-ends outside ghost house (every corridor tile has `>= 2` exits).
  - Tunnel symmetry check.

### 3.4 Player Controller (`src/entities/Player.js`)
- Grid-aligned movement (`x, y` in tile coordinates, `tile + 0.5` center).
- Input buffering (`nextDir`) with **authentic cornering tolerance** (`±0.4` tile window around intersections so early/late perpendicular turns feel crisp and responsive).
- Immediate `180°` reversal anywhere in a corridor.
- Dot-eating frame pause (`1` tick normal pellet, `3` ticks energizer) in Classic mode.
- Tunnel wrap (`x < -0.5 <-> x >= 27.5`).
- Death animation progress (`0..1`) and post-respawn brief invulnerability grace (in non-strict / modern modes, configurable or subtle visual shield).

### 3.5 Four Independent Ghost AI Controllers (`src/ai/`)
Base `GhostController` handles tile movement, intersection detection, tunnel speed penalty, red-zone no-up enforcement, frightened PRNG turning, and eaten-eyes home return, while **each ghost has its own concrete controller subclass**:
1. **`BlinkyAI` (`src/ai/BlinkyAI.js`):** Direct pursuit of `(player.tileX, player.tileY)`, Scatter `(25, 0)`, plus **Cruise Elroy 1 & 2** speed/scatter-override logic gated on Clyde having exited the house.
2. **`PinkyAI` (`src/ai/PinkyAI.js`):** Ambush targeting `+4` tiles ahead of player facing (with toggleable/documented `UP` overflow behavior `(-4, -4)` faithful in Classic!). Scatter `(2, 0)`.
3. **`InkyAI` (`src/ai/InkyAI.js`):** Vector flanker computing `2 * pivot - blinkyTile` using Blinky's live tile and `+2` ahead of player. Scatter `(27, 35)`.
4. **`ClydeAI` (`src/ai/ClydeAI.js`):** Distance-gated pursuer—Euclidean distance `>= 8` tiles chases `(player.tileX, player.tileY)`, `< 8` tiles retreats to Scatter `(0, 35)`.
- **`GhostHouseManager` (`src/ai/GhostHouseManager.js`):** Implements personal dot counters (`Pinky -> Inky -> Clyde`), post-death global dot counter (`7 / 17 / 32`), and inactivity timeout (`4s` / `3s`).

### 3.6 Collision, Scoring & Progression (`src/systems/`)
- **`CollisionSystem`:**
  - Tile-center pellet & energizer pickup (`Math.round` / `Math.floor(pos)`).
  - Bonus item pickup (`dist < 0.75` tiles).
  - Player-vs-Ghost collision (`dist < 0.55` tiles): triggers `EATEN` if ghost is `FRIGHTENED`, ignores if `EATEN`, or triggers `DYING` if `CHASE`/`SCATTER` (unless player has invulnerability).
- **`ScoringSystem`:** Tracks score, high score, ghost combo multiplier (`200 -> 400 -> 800 -> 1600`), extra life at `10,000` pts, floating score popups, and live statistics (dots eaten, ghosts hunted, longest streak).
- **`ProgressionSystem`:** Difficulty presets (`Easy`, `Normal/Arcade`, `Hard`, `Nightmare`), level parameters table (`Table A.1`), plus mode rules:
  - **Classic:** Authentic 3-life progression across endless levels with intermissions.
  - **Endless:** Progressive speed escalation, rotating mazes every 2–3 levels, escalating Elroy pressure.
  - **Time Attack:** 90-second (or stage-scaled) countdown timer; bonus points for remaining seconds, fast clear multiplier.
  - **Challenge Mode:** Curated multi-stage challenges with distinct original mazes and objectives (e.g., *Speed Gauntlet*, *No-Energizer Stealth*, *Ghost Hunt Combo*, *Twin-Tunnel Labyrinth*).

### 3.7 Rendering, Audio, Input & Storage
- **`CanvasRenderer` (`src/rendering/`):** Deep navy `#050918` backdrop, electric blue `#1e6bff` glowing double-walled maze borders, pulsing plasma pellets, crisp procedural pixel-art animated Player & 4 Ghosts (with pupils pointing toward target/direction!), particle bursts on pellet/ghost eat, floating score popups, and intermission canvas vignettes.
- **`WebAudioEngine` (`src/audio/`):** Original procedural Web Audio API synthesizer with master volume, SFX volume, and mute toggle—zero external copyrighted samples.
- **`InputManager` (`src/input/`):** Unified keyboard (`Arrow` + `WASD`, `P`/`Escape` pause, `R` restart, `F` fullscreen, `M` mute), touch swipe gestures on canvas, and responsive mobile virtual D-pad + quick-action buttons.
- **`StorageManager` (`src/storage/`):** Namespaced `maze_hunter_v1_*` keys in `localStorage` with strict schema validation, corruption fallback, and safe defaults.

---

## 4. Faithful Recreation vs. Deliberate Modernization

| Feature | Faithfully Recreated (Classic Mode) | Deliberately Modernized (MAZE HUNTER) |
| :--- | :--- | :--- |
| **Ghost AI** | Exact 4 personalities, Euclidean lookahead, `U > L > D > R` tie-breaker, red zones, Elroy 1/2, global/personal dot counters | Deterministic seeded PRNG (no proprietary ROM bytes), optional toggle for Pinky UP bug |
| **Collision** | Tile-based triggers for dots, doors, red zones | Tight `0.55`-tile Euclidean actor hitbox prevents unfair frame-swap pass-throughs |
| **Display & Timing** | `28x36` grid, `60 Hz` fixed tick, `~75.76 px/s` scaled cleanly | High-DPI `560x720` crisp canvas, responsive CSS aspect-ratio lock, Fullscreen API, mobile D-pad/swipe |
| **Progression** | Authentic Level 1–21+ `Table A.1` speed/fright/fruit curve | Safe 32-bit level counter (no Level-256 crash!), plus Endless, Time Attack & Challenge modes |
| **Audio & Persistence** | Distinct audio event cues & high score tracking | Original Web Audio procedural synth, persistent LocalStorage leaderboards, stats & achievements |
