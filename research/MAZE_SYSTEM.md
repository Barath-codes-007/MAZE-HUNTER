# MAZE HUNTER — Maze System & Tile Architecture

## 1. Original Maze Dimensions & Coordinate System `[VERIFIED]`

- **Grid Dimensions:** `28` columns (`x = 0..27`) by `36` rows (`y = 0..35`).
- **Native Tile Resolution:** `8 x 8` pixels per tile (`224 x 288` total canvas).
- **Screen Regions:**
  - **Rows `0–2` (Top HUD):** `1UP`, `HIGH SCORE`, `2UP`, and live numeric score readouts.
  - **Rows `3–33` (Playfield Maze, `28 x 31`):** Playable walled labyrinth, symmetric horizontally around `x = 13.5` (except minor asymmetrical tunnel/door visual borders, the walkable graph is strictly left-right symmetric).
  - **Rows `34–35` (Bottom HUD):** Remaining lives icons (left) and up to 7 recent bonus fruit icons (right).

---

## 2. Tile Types & Collectible Placement `[VERIFIED]`

| Tile Category | Count / Location | Walkable (Player) | Walkable (Ghost) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Wall (`#`)** | Outer border + internal islands | No | No | Rendered as double-lined neon blue corridors |
| **Pellet (`.`)** | `240` tiles | Yes | Yes | `10 pts`, 1-frame player pause |
| **Energizer (`o`)** | `4` tiles: `(1, 6)`, `(26, 6)`, `(1, 26)`, `(26, 26)` | Yes | Yes | `50 pts`, 3-frame player pause, flashes at ~5 Hz |
| **Empty Corridor (` `)** | Ghost house perimeter, tunnels, spawn row | Yes | Yes | Walkable without collectibles |
| **Tunnel (`T`)** | Row `y = 17`, cols `0..5` and `22..27` | Yes (100% speed) | Yes (Slowed 40–50%) | Wraps horizontally across `x = -1 <-> 28` |
| **Ghost House Door (`-`)** | `(13, 15)` and `(14, 15)` | No | Only `EATEN` / `EXITING` | Pink bar gate separating house interior |
| **Ghost House Interior (`G`)** | Rows `16..18`, Cols `11..16` | No | Only inside/eaten | Holds Pinky, Inky, Clyde |
| **No-Upward Red Zone (`R`)** | `(12, 14)`, `(15, 14)`, `(12, 26)`, `(15, 26)` | Yes | Yes (No `UP` turn) | Enforced only in `CHASE` and `SCATTER` |

### Key Coordinate Landmarks (`28 x 36` Grid) `[VERIFIED]`
- **Blinky Spawn:** `(13.5, 14)` (just outside ghost house door).
- **Pinky Spawn:** `(13.5, 17)` (center inside ghost house).
- **Inky Spawn:** `(11.5, 17)` (left slot inside ghost house).
- **Clyde Spawn:** `(15.5, 17)` (right slot inside ghost house).
- **Ghost House Door Entry Target:** `(13.5, 14)` (between tiles `(13, 14)` and `(14, 14)`).
- **Bonus Fruit Spawn:** `(13.5, 20)` (directly below the ghost house).
- **Player Spawn:** `(13.5, 26)` (facing `LEFT`, no pellet on spawn tile).
- **Total Collectibles:** `240` small dots + `4` energizers = **`244` total**.

---

## 3. Original Classic Maze ASCII Layout (Rows 3–33) `[VERIFIED]`

Below is the verified `28 x 31` playable corridor topology (rows `3..33` of the `28 x 36` screen):

```text
Row 03: ############################
Row 04: #............##............#
Row 05: #.####.#####.##.#####.####.#
Row 06: #o####.#####.##.#####.####o#
Row 07: #.####.#####.##.#####.####.#
Row 08: #..........................#
Row 09: #.####.##.########.##.####.#
Row 10: #.####.##.########.##.####.#
Row 11: #......##....##....##......#
Row 12: ######.##### ## #####.######
Row 13:      #.##### ## #####.#     
Row 14:      #.##   R  R   ##.#     
Row 15:      #.## ###--### ##.#     
Row 16: ######.## #      # ##.######
Row 17: T     .   #      #   .     T
Row 18: ######.## #      # ##.######
Row 19:      #.## ######## ##.#     
Row 20:      #.##          ##.#     
Row 21:      #.## ######## ##.#     
Row 22: ######.## ######## ##.######
Row 23: #............##............#
Row 24: #.####.#####.##.#####.####.#
Row 25: #.####.#####.##.#####.####.#
Row 26: #o..##.......  .......##..o#  (Note: R at x=12,15; P at x=13.5, cols 13-14 empty)
Row 27: ###.##.##.########.##.##.###
Row 28: ###.##.##.########.##.##.###
Row 29: #......##....##....##......#
Row 30: #.##########.##.##########.#
Row 31: #.##########.##.##########.#
Row 32: #..........................#
Row 33: ############################
```

*(Note: During implementation in `src/data/mazes.js`, every row is verified programmatically for exact `240` pellets + `4` energizers = `244`, exact symmetry, zero dead-ends, and 100% BFS reachability from player spawn!)*

---

## 4. Maze Collision & Topology Rules `[VERIFIED]`

1. **Zero Dead-Ends:** Every walkable corridor tile in the classic maze has at least 2 exits (excluding the ghost house interior slots, which connect via the door). This guarantees a ghost following the "no 180° reversal" rule can never get trapped in a dead end.
2. **Intersection Definition:** Any walkable tile with `>= 3` walkable neighbors, OR a corner with 2 perpendicular walkable neighbors, requires a turn evaluation for ghosts.
3. **Ghost House Corridor Isolation:** The central loop around the ghost house (`rows 12..22, cols 7..20`) contains **no pellets**, creating a clean tactical arena around the fruit spawn `(13.5, 20)`.
4. **Tunnel Wrap Continuity:** Moving left from `(0, 17)` enters `(27, 17)` seamlessly, and vice versa. Distance calculations for AI targeting do **not** wrap across the tunnel (ghosts measure straight Euclidean distance on the `28 x 36` plane, which is why ghosts rarely follow Pac-Man through the tunnel unless already aligned).

---

## 5. MAZE HUNTER Multi-Maze & Validation Requirements `[RECONSTRUCTED]`

In addition to the faithful **Classic Labyrinth** (`28 x 36`), MAZE HUNTER adds original layouts for Challenge Mode and stage variety (e.g., **Neon Crossroads**, **Twin Warp Vault**, **Cyber Citadel**). Every data-driven maze definition must pass automated validation in `MazeValidator`:
- Dimensions match grid specification (`28 x 36`, playfield rows `3..33`).
- Exact spawn markers exist for Player, Blinky, Pinky, Inky, Clyde, Ghost House Door, and Bonus Item.
- Zero entities spawn on solid wall tiles.
- Every walkable corridor outside the ghost house has degree `>= 2` (no dead-end traps for non-reversing ghosts).
- Breadth-First Search (BFS) from Player spawn reaches **100% of all pellets, energizers, and bonus spawn**.
- Breadth-First Search (BFS) from Ghost spawn reaches Player spawn and every pellet.
- All tunnel portals pair symmetrically on the same row at `x = 0` and `x = width - 1`.
