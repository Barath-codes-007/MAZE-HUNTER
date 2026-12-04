# MAZE HUNTER — Verification & Testing Strategy

## 1. Automated Test Suite (Vitest)

All deterministic gameplay systems live in pure ES modules decoupled from DOM/Canvas so tests execute rapidly in Node/Vitest.

### 1.1 Maze Engine Tests (`tests/maze.test.js`)
- Verify all registered mazes (Classic + Challenge/Original mazes) have valid `28 x 36` dimensions.
- Verify every maze has exact player spawn, 4 ghost spawns, ghost house door, bonus spawn, and valid tunnels.
- Verify **zero entities spawn inside walls**.
- Verify **100% BFS reachability** from player spawn to every pellet, energizer, and bonus spawn.
- Verify **zero dead-end corridors** outside the ghost house (`degree >= 2`).
- Verify tunnel horizontal wrapping (`x = -1 <-> x = 28`).

### 1.2 Player Controller Tests (`tests/player.test.js`)
- Verify directional movement along open corridors and center-axis locking.
- Verify **wall collision** stops player cleanly at tile center without clipping into walls.
- Verify **buffered turning & cornering** around intersections (pre-turn and post-turn alignment).
- Verify **immediate 180° reversal** in corridors.
- Verify **pellet & energizer collection**, dot-eating frame pause, and remaining dot decrement.
- Verify **death, life decrement, and respawn** resets coordinates without resetting already-eaten dots.

### 1.3 Ghost AI Differentiation & Behavior Tests (`tests/ghostAI.test.js`)
- Verify **Blinky, Pinky, Inky, and Clyde produce distinct target tiles** given the same player position/direction and Blinky position.
- Verify **Pinky** targets 4 tiles ahead (and `(-4, -4)` on `UP` when arcade quirk enabled).
- Verify **Inky** doubles vector from Blinky to 2-tiles-ahead pivot.
- Verify **Clyde** targets player when Euclidean distance `>= 8` tiles and switches to scatter corner `(0, 35)` when `< 8` tiles.
- Verify **Scatter vs Chase** target switching and **Cruise Elroy** speed/scatter-override activation for Blinky.
- Verify **Red-Zone No-Upward-Turn** enforcement in `CHASE`/`SCATTER` and relaxation in `FRIGHTENED`/`EATEN`.
- Verify **Tie-breaking priority (`UP > LEFT > DOWN > RIGHT`)** on equidistant choices.
- Verify **Frightened mode** movement is valid (no wall clipping, no illegal reversal except on entry) and **Eaten mode** navigates back to ghost house door `(13.5, 14)` and respawns.
- Verify **GhostHouseManager** personal dot limits (`0/30/60`), post-death global dot counter (`7/17/32`), and anti-stall timer release.

### 1.4 Game Systems & Mode Tests (`tests/game.test.js`)
- Verify scoring: `10` dot, `50` energizer, `200/400/800/1600` ghost combo scaling and reset on new energizer, bonus fruit spawning at `70` and `170` dots, extra life at `10,000` pts.
- Verify level completion at `0` remaining dots and level progression parameter scaling.
- Verify Pause/Resume, Restart, Time Attack countdown expiration, Challenge mode objectives, and Game Over transition.
- Verify **StorageManager** persistence, schema validation, and safe recovery from malformed JSON / corrupted values.

---

## 2. Manual & Responsive Browser Verification

- **Desktop (Microsoft Edge & headless check via local Vite dev/preview server):**
  - Keyboard (`Arrows`, `WASD`, `P`/`Esc`, `R`, `F`, `M`), native Fullscreen toggle, aspect ratio preservation, settings drawer, audio controls, all menu screens.
- **Mobile Viewport Audit (`320px`, `360px`, `375px`, `390px`, `430px` widths, Portrait & Landscape):**
  - Confirm canvas + virtual D-pad + pause/action controls fit inside visible `100dvh` viewport with **zero vertical page scrolling required** during active gameplay.
  - Verify touch swipe controls, D-pad responsiveness, safe-area padding, and mobile settings drawer.
- **Production Build Verification:**
  - Run `npm run build` (`vite build`) and `npm run preview` to verify clean asset bundling and zero runtime console errors.
