# MAZE HUNTER — Ghost AI Deep-Dive Analysis

## 1. Fundamental Pathfinding Architecture `[VERIFIED]`

Unlike naive maze enemies that use A* or random wandering, original PAC-MAN ghosts use a **fast, deterministic, one-tile-lookahead greedy heuristic** evaluated strictly at tile intersections.

### 1.1 Intersection Decision Rule `[VERIFIED]`
- A ghost only chooses its next turn **one tile before entering an intersection** (or upon entering the tile center, looking at the neighbors of the *next* tile ahead).
- **Legal Directions:**
  1. Cannot reverse `180°` (opposite to current direction) during normal decision-making.
  2. Cannot enter a wall tile.
  3. Cannot enter the ghost house door unless in `EATEN` (returning) or `EXITING_HOUSE` state.
  4. **Red-Zone Restriction:** Ghosts in `CHASE` or `SCATTER` mode **cannot turn `UP`** when occupying any of the 4 restricted tiles (`(12, 14)`, `(15, 14)`, `(12, 26)`, `(15, 26)`). Frightened and Eaten ghosts *ignore* this restriction.
- **Distance Metric:** Straight-line **Euclidean distance squared**:
  $$d^2 = (candidateX - targetX)^2 + (candidateY - targetY)^2$$
- **Tie-Breaking Priority Order:** If two candidate tiles yield identical distance to the target, the original Z80 routine breaks ties in strict priority order:
  1. **`UP`** (highest priority)
  2. **`LEFT`**
  3. **`DOWN`**
  4. **`RIGHT`** (lowest priority)

### 1.2 Forced Direction Reversal `[VERIFIED]`
Ghosts **immediately flag a 180° direction reversal** (executed at the next tile center) whenever a global mode switch occurs:
- `SCATTER -> CHASE`
- `CHASE -> SCATTER`
- `SCATTER -> FRIGHTENED`
- `CHASE -> FRIGHTENED`
- **Important Exception:** Exiting `FRIGHTENED` back to `CHASE` or `SCATTER` does **NOT** trigger a reversal! Neither does transitioning to or from `EATEN`.

---

## 2. The Four Ghost Personalities

All coordinates below use the `28 x 36` (`x: 0..27`, `y: 0..35`) arcade coordinate space.

### 2.1 BLINKY (Red — "Shadow" / Direct Pursuer) `[VERIFIED]`
- **Personality:** Relentless direct hunter; acts as the primary pressure driver.
- **Start Position:** Outside the ghost house at `(13.5, 14)`, facing `LEFT`.
- **Scatter Target Tile:** `(25, 0)` (top-right off-grid corner; forces looping around top-right quadrant).
- **Chase Target Tile:** Pac-Man's exact current tile `(pacX, pacY)`.
- **Special Mechanic — Cruise Elroy:**
  - Activates when remaining dots fall to `elroy1Dots` (and increases again at `elroy2Dots`), **provided Clyde has already exited the ghost house** (relevant after losing a life).
  - **Speed Boost:** Increases Blinky's speed to match or exceed Pac-Man (`80%/85%` on L1, up to `100%/105%` on L5+).
  - **Scatter Override:** Once Cruise Elroy is active, Blinky **ignores Scatter mode** and continues targeting Pac-Man directly even when other ghosts scatter! (He still turns Frightened if an energizer is eaten, and resumes Elroy immediately when returning to normal.)

### 2.2 PINKY (Pink — "Speedy" / Ambusher) `[VERIFIED]`
- **Personality:** Predictive flanker designed to cut off Pac-Man's forward path, creating pincer traps with Blinky.
- **Start Position:** Inside center of ghost house `(13.5, 17)`, bouncing up/down.
- **Scatter Target Tile:** `(2, 0)` (top-left off-grid corner).
- **Chase Target Tile:** **4 tiles ahead** of Pac-Man's current tile in Pac-Man's facing direction:
  - `RIGHT`: `(pacX + 4, pacY)`
  - `DOWN`: `(pacX, pacY + 4)`
  - `LEFT`: `(pacX - 4, pacY)`
  - `UP` **(Original Z80 Overflow Quirk):** `(pacX - 4, pacY - 4)` — 4 tiles UP **and** 4 tiles LEFT!
- **Technical Origin of the UP Bug (`[VERIFIED]` via Don Hodges' disassembly notes):** The Z80 direction-offset table stored `-1` vertical delta as `0x00FF` in 16-bit register arithmetic; shifting/multiplying caused a carry underflow into the high byte (horizontal coordinate), shifting X by `-4`.

### 2.3 INKY (Cyan — "Bashful" / Vector Flanker) `[VERIFIED]`
- **Personality:** Unpredictable pincer partner whose target depends simultaneously on Pac-Man **and Blinky**. When Blinky is far from Pac-Man, Inky's target swings wildly across the maze; as Blinky closes in, Inky tightens the trap from the opposite side.
- **Start Position:** Inside left slot of ghost house `(11.5, 17)`.
- **Scatter Target Tile:** `(27, 35)` (bottom-right off-grid corner).
- **Chase Target Tile Algorithm:**
  1. Compute intermediate pivot tile $P$ **2 tiles ahead** of Pac-Man's facing direction (using the same direction subroutine, so `UP` yields `(pacX - 2, pacY - 2)`).
  2. Draw vector $\vec{V} = P - \text{BlinkyTile}$.
  3. Double $\vec{V}$ from Blinky's tile:
     $$\text{Target} = \text{BlinkyTile} + 2 \cdot (P - \text{BlinkyTile}) = 2P - \text{BlinkyTile}$$
  - Example: If Pac-Man is at `(14, 20)` facing `RIGHT`, $P = (16, 20)$. If Blinky is at `(12, 18)`, $\vec{V} = (+4, +2)$, so Inky targets `(12 + 8, 18 + 4) = (20, 22)`.

### 2.4 CLYDE (Orange — "Pokey" / Distance-Dependent Shy Ghost) `[VERIFIED]`
- **Personality:** Alternates between direct pursuit and retreating to the bottom-left corner, guarding the lower-left quadrant while remaining erratic.
- **Start Position:** Inside right slot of ghost house `(15.5, 17)`.
- **Scatter Target Tile:** `(0, 35)` (bottom-left off-grid corner).
- **Chase Target Tile Algorithm:**
  1. Compute Euclidean distance $D$ between Clyde's current tile `(cx, cy)` and Pac-Man's current tile `(px, py)`:
     $$D = \sqrt{(cx - px)^2 + (cy - py)^2}$$
  2. If $D \ge 8$ tiles (`D^2 >= 64`): target Pac-Man's tile `(px, py)` (same as Blinky).
  3. If $D < 8$ tiles (`D^2 < 64`): target Clyde's Scatter corner `(0, 35)`.

---

## 3. Frightened Mode & PRNG Behavior

### 3.1 Mode Entry & Effects `[VERIFIED]`
- Triggered when Pac-Man collects an Energizer (`50 pts`).
- All active ghosts outside the house (and not already `EATEN`) immediately reverse direction and switch to `FRIGHTENED` (unless frightened duration is `0s` on level 18/19+, in which case they **still reverse direction** but do **not** turn blue or slow down!).
- Ghosts inside the ghost house remain inside (Wait/Exit), though they visually turn blue while frightened time is active and can be eaten once they exit if time remains.
- Global Scatter/Chase wave timer **pauses** while Frightened mode is active and resumes afterward.

### 3.2 Frightened Turn Selection `[VERIFIED]` / `[UNKNOWN]`
- `[VERIFIED]` At each intersection, a frightened ghost consults a deterministic PRNG (`seed = (seed * 5 + 1) & 0x1FFF`), reads the low 2 bits of the byte at that ROM offset to pick an initial direction (`00=Right, 01=Down, 10=Left, 11=Up`), and if blocked or reverse, rotates through candidate directions (`Up -> Left -> Down -> Right` / clockwise) until a legal path is found.
- `[VERIFIED]` The PRNG seed resets to `0` at the start of every level and every life, making arcade frightened movement 100% deterministic.
- `[UNKNOWN]` Exact ROM bytes at `0x0000..0x1FFF` (`unk_5e6688...`).
- `[RECONSTRUCTED]` **MAZE HUNTER Implementation:** Uses a deterministic seeded 32-bit LCG/xorshift PRNG reset per life/level (in Classic mode) or seeded per run, selecting uniformly from legal non-reverse directions at each intersection so behavior is deterministic, testable, and faithful without proprietary ROM bytes.

---

## 4. Ghost House, Release Conditions & Respawning

### 4.1 Ghost House Release System `[VERIFIED]`
Ghosts inside the house bounce vertically at `y = 17` (`16.5..17.5`) until released:
1. **Personal Dot Counters (Fresh Level Start):**
   - Only the highest-priority waiting ghost's counter increments (`Pinky -> Inky -> Clyde`):
   - **Level 1:** Pinky = `0` (exits immediately), Inky = `30`, Clyde = `60`.
   - **Level 2:** Pinky = `0`, Inky = `0`, Clyde = `50`.
   - **Level 3+:** Pinky = `0`, Inky = `0`, Clyde = `0` (all exit in sequence immediately).
2. **Global Dot Counter (After Losing a Life):**
   - Suspends personal counters and resets to `0`:
   - Pinky exits at `7` dots eaten, Inky at `17`, Clyde at `32` (after which global counter disables).
3. **Inactivity Timer (Anti-Stall Failsafe):**
   - Resets to `0` whenever Pac-Man eats any dot.
   - If `4.0` seconds pass without eating a dot (Levels `1–4`) or `3.0` seconds (Levels `5+`), the highest-priority ghost inside is forcibly released and the timer resets.

### 4.2 Exiting, Returning (`EATEN`), and Respawning `[VERIFIED]`
- **Exiting:** Ghost moves horizontally toward center `x = 13.5`, then moves `UP` through the door `(y = 15..16)` to `(13.5, 14)`, then chooses `LEFT` (or follows queued global mode).
- **Eaten (`EYES`):** Speeds up significantly (`~200%` base speed, ignoring tunnels and red zones), targeting the tile just above the ghost house door `(13, 14)` / `(13.5, 14)`.
- **Entering & Respawning:** Upon reaching `(13.5, 14)`, the ghost descends straight down through the door into the house (`y = 17`), shifts to its home slot (`Pinky=13.5`, `Inky=11.5`, `Clyde=15.5`, or `Blinky=13.5` center), restores its body, and immediately exits back to `(13.5, 14)` to resume the current global `CHASE`/`SCATTER` mode.
