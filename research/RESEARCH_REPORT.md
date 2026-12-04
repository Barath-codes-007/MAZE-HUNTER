# MAZE HUNTER — Phase 1 Research Report: Classic PAC-MAN Reverse-Engineering Findings

**Project:** MAZE HUNTER (`ENTER THE MAZE. OUTSMART THE HUNTERS.`)  
**Phase:** Phase 1 — Reverse Engineering & Technical Research  
**Date:** 2026-12-04  

---

## 1. Executive Summary & Epistemic Methodology

This report synthesizes technical research into the original 1980 Namco / Midway **PAC-MAN** arcade system to establish a verified engineering baseline for **MAZE HUNTER**.

### Evidence & Tooling Disclosure
- **REA MCP Inspection:** We queried the installed Reverse Engineer Anything (REA) MCP server (`rea-agents` v7.0.0) via `binary_session`, `guided_workflows`, and `search_guidance`. No proprietary Pac-Man ROMs or copyrighted binaries were acquired, opened, or disassembled (`open_binary` was intentionally not invoked against proprietary ROMs).
- **Residual Unknowns Ledger:** Unknowns that depend on proprietary ROM bytes or hardware waveform tables—and therefore remain outside authorized ROM inspection—were formally logged in REA's unknown ledger:
  - `unk_5e6688e96c37828c09d399e469e7336c2e4816d7a35eacd1d5d598254c8296ef` (Exact ROM byte sequence read by the frightened-mode PRNG across VBLANK states)
  - `unk_45ce51ffceb167671a20155235cf2627f599ce4d91b24f2d2db95b7da345ddf7` (Exact 4-bit 32-sample Namco WSG waveform ROM tables and register envelopes)
- **Public Technical References:** Findings below rely on established public reverse-engineering literature—primarily Jamey Pittman's *The Pac-Man Dossier*, Don Hodges' documented disassembly analyses of the upward-targeting overflow and level-256 split-screen bugs, and public Namco Pac-Man arcade hardware specifications.

### Classification Standard
Every technical statement across all research deliverables is categorized using three strict tags:
- **`[VERIFIED]`** — Supported by consistent, established public technical documentation and reverse-engineering literature.
- **`[RECONSTRUCTED]`** — Reasonable software architecture or engineering interpretation derived from verified external behavior.
- **`[UNKNOWN]`** — Low-level ROM implementation details not directly verified without proprietary ROM inspection, or intentionally replaced by original MAZE HUNTER designs.

---

## 2. Original Game Architecture

### 2.1 Hardware Platform & Display Timing
- `[VERIFIED]` **CPU:** Zilog Z80A running at `3.072 MHz`.
- `[VERIFIED]` **Display Resolution:** Portrait-oriented `224 x 288` pixels, composed of a `28 x 36` grid of `8 x 8` pixel tiles.
- `[VERIFIED]` **Refresh Rate:** `~60.606 Hz` vertical refresh (`VBLANK` interrupt ~60 times per second), which serves as the game's primary simulation tick.
- `[VERIFIED]` **Base Speed:** `100%` character speed corresponds to approximately `75.7575...` pixels/second (`~1.25` pixels per `1/60.606s` frame, or `~1.26` px/frame at 60 Hz).
- `[VERIFIED]` **Audio Hardware:** Custom Namco 3-channel, 4-bit Waveform Sound Generator (WSG).

### 2.2 Gameplay Loop & Main Game States
- `[VERIFIED]` **Attract / Demo Mode:** Displays title, character/nickname roll call (`BLINKY / SHADOW`, `PINKY / SPEEDY`, `INKY / BASHFUL`, `CLYDE / POKEY`), scoring legend (`10 pts` dot, `50 pts` energizer), and automated demo play until coin/start input.
- `[VERIFIED]` **Round Intro (`READY!`):** Plays the opening musical jingle while freezing movement (`PLAYER ONE / READY!`), then drops `PLAYER ONE` and spawns actors before releasing gameplay.
- `[VERIFIED]` **Active Play Loop:** Fixed-timestep frame loop updating:
  1. Player input buffering & movement (with dot-eating frame pauses).
  2. Pellet / energizer / bonus item collection and score/life checks.
  3. Global scatter/chase mode wave timer (paused during frightened mode) and frightened timer.
  4. Ghost house release logic (personal dot counters, global post-death dot counter, inactivity timer).
  5. Ghost AI state updates, target tile calculation, intersection decisions, and movement.
  6. Tile-based entity collision checks.
- `[VERIFIED]` **Ghost-Eaten Freeze:** Eating a frightened ghost briefly freezes actors (~1 second) while displaying the floating score (`200`, `400`, `800`, `1600`), then transitions that ghost to `EATEN` (eyes-only) state.
- `[VERIFIED]` **Death Sequence:** Brief pause upon fatal collision, ghosts disappear, Pac-Man plays the 11-frame radial collapse death animation with descending audio cue, lives decrement, and either respawns with global dot counter enabled or transitions to `GAME OVER`.
- `[VERIFIED]` **Level Complete & Intermissions:** Maze walls flash white/blue upon collecting all `244` dots (`240` regular + `4` energizers). Intermission cutscenes ("Coffee Breaks") play after levels `2`, `5`, `9`, `13`, and `17`.

### 2.3 Maze Representation, Movement, Collision & Rendering
- `[VERIFIED]` **Maze Representation:** `28 x 36` tile grid (`8 x 8` px tiles). Rows `0–2` hold HUD (`1UP`, `HIGH SCORE`, `2UP`); rows `3–33` (`28 x 31`) contain the playable maze; rows `34–35` hold remaining lives icons and the recent bonus symbol history.
- `[VERIFIED]` **Collision Detection:** Entity-to-entity collision in the original arcade is **tile-occupancy based** rather than pixel-bounding-box overlap: Pac-Man and a ghost collide if they occupy the exact same `(tileX, tileY)` cell on a given frame (which is why rare high-speed "pass-through" phenomena can occur when two actors swap tiles on the same frame).
- `[VERIFIED]` **Rendering Approach:** Background tilemap for static walls, dots, and HUD plus hardware sprite slots for Pac-Man, the 4 ghosts, and bonus fruit.
- `[RECONSTRUCTED]` **Modern Browser Adaptation:** For MAZE HUNTER, we use a deterministic `60 Hz` fixed-timestep accumulator (`1/60s` logic ticks decoupled from `requestAnimationFrame` display refresh) rendered cleanly onto an HTML5 2D Canvas with crisp vector/pixel-art hybrid primitives, subtle glow effects, and an original deep-navy / electric-blue aesthetic.

---

## 3. Summary of Key Findings Across Subsystems

1. **Player Mechanics (`GAME_MECHANICS.md`):**
   - `[VERIFIED]` Cornering tolerance allows pre-turning and post-turning across several pixels before/after tile center, enabling Pac-Man to gain slight lead distance around turns.
   - `[VERIFIED]` Eating a regular pellet causes a `1-frame` movement pause (~10% effective speed loss); eating an energizer causes a `3-frame` movement pause.
2. **Ghost AI (`GHOST_AI_ANALYSIS.md`):**
   - `[VERIFIED]` Ghosts are deterministic Euclidean-distance minimizers looking one tile ahead at intersections, never reversing direction except on global mode transitions (`Scatter <-> Chase` or entering `Frightened`).
   - `[VERIFIED]` Four distinct personalities: **Blinky** (direct tile), **Pinky** (`+4` tiles ahead, with documented UP-direction `(-4, -4)` overflow quirk), **Inky** (vector from Blinky through `+2` tiles ahead of Pac-Man doubled, inheriting `(-2, -2)` UP quirk), **Clyde** (chases like Blinky when Euclidean distance `>= 8` tiles, retreats to scatter corner `(0, 35)` when `< 8` tiles).
   - `[VERIFIED]` Blinky's **Cruise Elroy** mode accelerates Blinky in two thresholds (Elroy 1 & 2) as remaining dots drop, and overrides Blinky's Scatter target with Pac-Man's tile once active (unless Clyde is still inside the ghost house after losing a life until released, wait—let's be precise: Elroy activates only after Clyde has exited the ghost house!).
3. **Maze System (`MAZE_SYSTEM.md`):**
   - `[VERIFIED]` `240` small pellets + `4` energizers = `244` total collectibles.
   - `[VERIFIED]` Four "red zones" (`(12, 14)`, `(15, 14)`, `(12, 26)`, `(15, 26)` in `28x36` coordinates) forbid upward turns for non-frightened, non-eaten ghosts.
   - `[VERIFIED]` Side warp tunnels at row `17` slow ghosts (`40%`–`50%`) while leaving Pac-Man unpenalized.
4. **Scoring & Progression (`SCORING_AND_PROGRESSION.md`):**
   - `[VERIFIED]` Dot `10`, Energizer `50`, Ghosts `200 / 400 / 800 / 1600` per energizer, Bonus Fruits `100` (Cherry) to `5000` (Key) spawning at `70` and `170` dots eaten, Extra Life at `10,000` points.
   - `[VERIFIED]` Level `19+` / `21+` progression removes frightened vulnerability (`0s` blue time from level 19 onward except level 18/19 quirk—see exact table in `SCORING_AND_PROGRESSION.md`) and drops Pac-Man speed to `90%` at level `21+` while ghosts remain `95%`.
5. **Known Hardware/Assembly Bugs (`[VERIFIED]`):**
   - Pinky/Inky UP-direction overflow bug (`HL` register carry into X offset).
   - Level 256 split-screen integer overflow (`255 + 1 -> 0`, attempting to render 256 fruit symbols across memory).
   - Pass-through tile-swap collision edge case.

---

## 4. Document Index

| Document | Focus |
| :--- | :--- |
| [GAME_MECHANICS.md](file:///D:/Documents/projects/MAZE-HUNTER/research/GAME_MECHANICS.md) | Core loop, state machine, player movement, cornering, collisions, lives |
| [GHOST_AI_ANALYSIS.md](file:///D:/Documents/projects/MAZE-HUNTER/research/GHOST_AI_ANALYSIS.md) | All 4 ghost personalities, target formulas, Elroy, ghost house, PRNG |
| [MAZE_SYSTEM.md](file:///D:/Documents/projects/MAZE-HUNTER/research/MAZE_SYSTEM.md) | 28x36 layout, coordinates, tunnels, red zones, validation rules |
| [SCORING_AND_PROGRESSION.md](file:///D:/Documents/projects/MAZE-HUNTER/research/SCORING_AND_PROGRESSION.md) | Full speed tables, wave timers, frightened durations, fruit & scoring |
| [IMPLEMENTATION_BLUEPRINT.md](file:///D:/Documents/projects/MAZE-HUNTER/research/IMPLEMENTATION_BLUEPRINT.md) | MAZE HUNTER architecture, modules, faithful vs modernized specs |
| [TESTING_STRATEGY.md](file:///D:/Documents/projects/MAZE-HUNTER/research/TESTING_STRATEGY.md) | Unit, integration, AI determinism, and viewport/browser test plans |
