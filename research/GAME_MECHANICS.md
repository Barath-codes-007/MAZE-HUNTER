# MAZE HUNTER — Game Mechanics & Player Control Analysis

## 1. Core Simulation Loop & State Machine

### 1.1 Main Game States `[VERIFIED]`
The original arcade game operates as a deterministic finite-state machine driven by the `~60.606 Hz` VBLANK frame interrupt:
1. **`ATTRACT` (Title / Demo):** Displays high score, character introductions, scoring legend, and automated demo runs.
2. **`INTRO` (`READY!`):** Freezes actor movement while the opening fanfare plays (`~4.2s` on first life, `~2.0s` `READY!` pause on subsequent lives/levels).
3. **`PLAYING`:** Active simulation tick updating player, ghosts, timers, collectibles, and collisions.
4. **`GHOST_EATEN_PAUSE`:** Freezes world movement for `~60 frames` (`~1.0s`) while hiding Pac-Man and the eaten ghost to display the floating bonus score (`200`/`400`/`800`/`1600`).
5. **`DYING`:** Freezes world for `~1.0s`, hides ghosts, plays the radial collapse animation (`~1.5s`), decrements lives.
6. **`LEVEL_CLEAR`:** Freezes actors (`~2.0s`), flashes maze walls white/blue several times, then advances level (or triggers an intermission).
7. **`INTERMISSION`:** Plays short scripted comic vignettes after levels `2`, `5`, `9`, `13`, and `17`.
8. **`GAME_OVER`:** Displays `GAME OVER` in the bonus area (`(11..16, 20)` area) before returning to attract/menu.

---

## 2. Player Movement Mechanics

### 2.1 Grid Alignment & Centering `[VERIFIED]`
- The playfield uses `8 x 8` logical pixel tiles (`28` columns by `36` rows).
- Actors always move along tile centerlines (`tileCenter = tile * 8 + 4` in pixel space, or `tile + 0.5` in normalized tile coordinates).
- **Axis Locking:** When moving horizontally (`LEFT`/`RIGHT`), the player's `Y` coordinate is snapped/aligned to the horizontal corridor centerline; when moving vertically (`UP`/`DOWN`), `X` is aligned to the vertical corridor centerline.

### 2.2 Input Buffering & Cornering `[VERIFIED]`
- **Pre-Turning & Post-Turning (Cornering):** In the original arcade game, the player does not need to press a turn key on the exact center pixel of an intersection. If a perpendicular turn key is held or buffered within a tolerance window (`~3–4` pixels before or after the tile centerline in `8px` tile space, i.e., `~0.375–0.5` tiles), Pac-Man initiates the turn diagonally toward the new corridor centerline, moving one pixel along both axes per movement step until aligned.
- **Tactical Effect:** Because cornering allows Pac-Man to cut corners diagonally by a few pixels while ghosts must travel to the exact tile center before turning, a skilled player gradually gains lead distance on every turn.
- **180-Degree Reversal:** Reversing direction (`LEFT <-> RIGHT` or `UP <-> DOWN`) is permitted immediately at any pixel position along a corridor without waiting for an intersection.

### 2.3 Wall Collision & Stopping `[VERIFIED]`
- If the next tile ahead in the player's current facing direction is solid (wall or ghost-house door), the player advances only until reaching the center of their current tile and stops cleanly (`vel = 0`) while keeping their facing direction until a valid perpendicular or reverse turn is input.
- Pressing a direction into a perpendicular wall while moving straight along an open corridor is ignored (the player continues straight rather than stopping).

### 2.4 Dot-Eating Speed Penalty `[VERIFIED]`
- `[VERIFIED]` **Regular Dot:** Consuming a standard pellet (`10 pts`) pauses Pac-Man's movement for **1 frame** (`1/60s`), reducing effective speed by roughly `8–10%` (e.g., `80% -> ~71%` on Level 1, `90% -> ~79%` on Levels 2–4, `100% -> ~87%` on Levels 5–20).
- `[VERIFIED]` **Energizer (Power Pellet):** Consuming an energizer (`50 pts`) pauses Pac-Man's movement for **3 frames** (`3/60s`).

### 2.5 Tunnel Traversal `[VERIFIED]`
- The left and right edges of row `17` (in `28x36` coords) connect seamlessly across the horizontal screen boundary.
- `[VERIFIED]` **Pac-Man is NOT slowed down in the tunnel** (only ghosts suffer tunnel speed penalties).
- `[RECONSTRUCTED]` **Wrap Rule:** When `x < -0.5` tiles, wrap to `x + 28`; when `x >= 27.5` tiles, wrap to `x - 28`.

---

## 3. Collision Detection

### 3.1 Tile-Occupancy Collision `[VERIFIED]`
- In the original Z80 code, player-vs-ghost collision checks whether the player's current integer tile `(px, py)` equals the ghost's current integer tile `(gx, gy)`.
- **Known Edge Case (Pass-Through):** Because actors move independently by discrete pixel steps, if Pac-Man and a ghost are on adjacent tiles moving toward each other and both cross into each other's previous tile on the exact same frame, their tile coordinates swap without ever matching on the same frame—allowing a rare "pass-through" without collision.
- `[RECONSTRUCTED]` **MAZE HUNTER Design Choice:** For crisp, fair browser gameplay across variable frame rates and difficulty modes, MAZE HUNTER uses a tight Euclidean hitbox (`distance < 0.55` tiles) in Classic/Modern modes (which eliminates unfair pass-through ambiguity while preserving close-call escapes), while still using exact tile coordinates for AI targeting, intersections, and pellet collection.

### 3.2 Pellet & Bonus Item Collection `[VERIFIED]`
- Pellets and energizers are collected the instant the player's center enters that tile (`Math.floor(x)` / `Math.floor(y)`).
- Bonus items spawn centered on the border between tiles `(13, 20)` and `(14, 20)` (i.e. `x = 14.0, y = 20.5` in tile-edge coords / `13.5` tile center). Collection triggers when the player occupies either `(13, 20)` or `(14, 20)` (or within `0.8` tiles in MAZE HUNTER).

---

## 4. Lives, Respawning & Level Completion

- `[VERIFIED]` **Starting Lives:** Default arcade DIP setting gives `3` lives total (1 active + 2 reserve icons displayed at bottom-left, plus 1 bonus life awarded at `10,000` points).
- `[VERIFIED]` **Respawn Behavior:**
  - Remaining pellets, energizers, and eaten-status persist across deaths within the same level.
  - All 4 ghosts reset to their spawn positions; Blinky starts outside `(13.5, 14)`, Pinky/Inky/Clyde start inside the ghost house.
  - **Global dot counter** activates upon losing a life (`7 / 17 / 32` thresholds for Pinky / Inky / Clyde).
  - Global Scatter/Chase wave timer resets to Wave 1 (`Scatter`).
  - `[RECONSTRUCTED]` **MAZE HUNTER Invulnerability:** Original Pac-Man uses the `READY!` freeze instead of post-spawn invulnerability. MAZE HUNTER implements both the faithful `READY!` spawn freeze AND a brief configurable `1.5s` spawn grace indicator in modern modes (or subtle flicker in Arcade-faithful mode only if enabled, keeping Classic authentic).
- `[VERIFIED]` **Level Completion:** Triggered immediately upon collecting the `244th` collectible (`dotsRemaining === 0`). All ghosts freeze and vanish during the wall-flash celebration before loading the next stage.

---

## 5. Audio & Visual Behavior `[VERIFIED]` / `[UNKNOWN]`

- `[VERIFIED]` **Pac-Man Sprite Animation:** Cyclical 3-frame wedge mouth (`closed -> half-open -> wide-open -> half-open`), rotated to face movement direction; halts mouth animation when stopped against a wall.
- `[VERIFIED]` **Death Animation:** 11 radial collapse frames opening from mouth until vanishing with a starburst pop.
- `[VERIFIED]` **Ghost Animation:** 2-frame oscillating skirt/wave bottom + directional pupils pointing in current travel direction (or toward next intersection turn).
- `[VERIFIED]` **Frightened Ghost Visuals:** Deep blue body with wavy mouth and pink/cream face; flashes alternating blue and white (`5` flashes in most early levels, `3` flashes in shortest `1s` levels) before reverting.
- `[VERIFIED]` **Eaten Ghost Visuals:** Disembodied white eyes with blue pupils pointing toward the ghost house target.
- `[VERIFIED]` **Sound Effect Categories:**
  1. Startup / Intro fanfare (`READY!`)
  2. Alternating two-tone pellet chomp ("waka-waka")
  3. Continuous background ghost siren (4–5 pitch stages increasing as dots decrease)
  4. Energizer / Frightened siren loop
  5. Ghost eaten sweep
  6. Eyes returning to house high-pitched warble
  7. Bonus fruit collected chime
  8. Extra life (`10,000` pts) repeating chime
  9. Death descending glide + pop
  10. Intermission musical theme
- `[UNKNOWN]` Exact 32-byte Namco WSG waveform ROM tables (`unk_45ce51...`). MAZE HUNTER synthesizes original retro arcade Web Audio API waveforms inspired by these 10 cue categories without copying copyrighted audio.
