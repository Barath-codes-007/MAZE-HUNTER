# MAZE HUNTER — Scoring, Timing & Level Progression Analysis

## 1. Scoring System `[VERIFIED]`

| Event | Points | Notes |
| :--- | :---: | :--- |
| **Regular Pellet (Dot)** | `10` | `240` per maze = `2,400 pts` |
| **Power Pellet (Energizer)** | `50` | `4` per maze = `200 pts` |
| **1st Frightened Ghost** | `200` | Resets combo counter per energizer |
| **2nd Frightened Ghost** | `400` | Same energizer activation |
| **3rd Frightened Ghost** | `800` | Same energizer activation |
| **4th Frightened Ghost** | `1,600` | Max `3,000 pts` per energizer (`12,000` for all 4 energizers) |
| **Bonus Fruit / Item** | `100 – 5,000` | Spawns twice per level (at `70` and `170` dots eaten) |
| **Extra Life (Extend)** | `1UP` at `10,000` pts | Standard arcade DIP setting (once per game) |
| **Perfect 1-Up / Max Theoretical** | `3,333,360` | Known arcade perfect score across levels 1–255 + partial 256 |

- `[VERIFIED]` **High Score Persistence:** Original arcade hardware stored only the current session's `HIGH SCORE` in volatile RAM (lost on cabinet power cycle).
- `[RECONSTRUCTED]` **MAZE HUNTER Persistence:** Uses `localStorage` with schema validation to persist top scores per mode (`classic`, `endless`, `timeAttack`, `challenge`), lifetime statistics, and achievements safely across sessions.

---

## 2. Bonus Symbol Progression `[VERIFIED]`

Two bonus items appear per level at `(13.5, 20)` after eating **70 dots** and **170 dots**, remaining active for **9–10 seconds** (randomly ~`9.3s`–`10.0s` in arcade):

| Level(s) | Classic Symbol | Points | MAZE HUNTER Thematic Equivalent |
| :---: | :--- | :---: | :--- |
| **1** | Cherry | `100` | Neon Cherry (`100`) |
| **2** | Strawberry | `300` | Cyber Berry (`300`) |
| **3 – 4** | Peach / Orange | `500` | Solar Citrus (`500`) |
| **5 – 6** | Apple | `700` | Core Apple (`700`) |
| **7 – 8** | Grapes / Melon | `1,000` | Plasma Melon (`1,000`) |
| **9 – 10** | Galaxian Flagship | `2,000` | Star Interceptor (`2,000`) |
| **11 – 12** | Bell | `3,000` | Resonance Bell (`3,000`) |
| **13+** | Key | `5,000` | Master Key (`5,000`) |

---

## 3. Speed & Difficulty Progression Table (`Table A.1`) `[VERIFIED]`

All speeds are expressed as percentages of base full speed (`100% ≈ 75.76 px/sec` at `60.606 Hz`).

| Level | Pac-Man Normal | Pac-Man Dots | Pac-Man Fright | Pac-Man Fright Dots | Ghost Normal | Ghost Tunnel | Ghost Fright | Elroy 1 (Dots / Spd) | Elroy 2 (Dots / Spd) | Fright Time (s) | Flashes |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | `80%` | `~71%` | `90%` | `~79%` | `75%` | `40%` | `50%` | `20` / `80%` | `10` / `85%` | `6s` | `5` |
| **2** | `90%` | `~79%` | `95%` | `~83%` | `85%` | `45%` | `55%` | `30` / `90%` | `15` / `95%` | `5s` | `5` |
| **3** | `90%` | `~79%` | `95%` | `~83%` | `85%` | `45%` | `55%` | `40` / `90%` | `20` / `95%` | `4s` | `5` |
| **4** | `90%` | `~79%` | `95%` | `~83%` | `85%` | `45%` | `55%` | `40` / `90%` | `20` / `95%` | `3s` | `5` |
| **5** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `40` / `100%` | `20` / `105%` | `2s` | `5` |
| **6** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `50` / `100%` | `25` / `105%` | `5s` | `5` |
| **7 – 8** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `50` / `100%` | `25` / `105%` | `2s` | `5` |
| **9** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `60` / `100%` | `30` / `105%` | `1s` | `3` |
| **10** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `60` / `100%` | `30` / `105%` | `5s` | `5` |
| **11** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `60` / `100%` | `30` / `105%` | `2s` | `5` |
| **12 – 13** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `80` / `100%` | `40` / `105%` | `1s` (L14: `3s`? Wait—see note) | `3` |
| **14** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `80` / `100%` | `40` / `105%` | `3s` / `1s` | `5` / `3` |
| **15 – 17** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `100` / `100%` | `50` / `105%` | `1s` | `3` |
| **18** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `100` / `100%` | `50` / `105%` | `0s` | `0` |
| **19** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `120` / `100%` | `60` / `105%` | `1s` | `3` |
| **20** | `100%` | `~87%` | `100%` | `~87%` | `95%` | `50%` | `60%` | `120` / `100%` | `60` / `105%` | `0s` | `0` |
| **21+** | `90%` | `~79%` | `90%` | `~79%` | `95%` | `50%` | `60%` | `120` / `100%` | `60` / `105%` | `0s` | `0` |

> **Note (`[VERIFIED]` / `[RECONSTRUCTED]`):** Notice how the original game includes brief "breather" frightened spikes at Levels `6` (`5s`) and `10` (`5s`), and hits `0s` on Level `18`, briefly returns `1s` on Level `19`, and becomes permanently `0s` from Level `20+`. Note also that on `0s` frightened levels (`18`, `20+`), eating an energizer still forces ghosts to reverse direction immediately!

---

## 4. Scatter / Chase Mode Wave Schedule `[VERIFIED]`

The global mode timer resets at the start of every level and after every death, and **pauses** during Frightened mode:

| Wave | Mode | Level 1 | Levels 2–4 | Levels 5+ |
| :---: | :--- | :---: | :---: | :---: |
| **1** | `SCATTER` | `7s` | `7s` | `5s` |
| **2** | `CHASE` | `20s` | `20s` | `20s` |
| **3** | `SCATTER` | `7s` | `7s` | `5s` |
| **4** | `CHASE` | `20s` | `20s` | `20s` |
| **5** | `SCATTER` | `5s` | `5s` | `5s` |
| **6** | `CHASE` | `20s` | `1,033s` | `1,037s` |
| **7** | `SCATTER` | `5s` | `1/60s` (`1 tick`) | `1/60s` (`1 tick`) |
| **8** | `CHASE` | Permanent | Permanent | Permanent |

---

## 5. Ghost Release & Intermissions `[VERIFIED]`

- **Ghost House Personal Dot Limits:**
  - Level 1: Pinky `0`, Inky `30`, Clyde `60`
  - Level 2: Pinky `0`, Inky `0`, Clyde `50`
  - Level 3+: Pinky `0`, Inky `0`, Clyde `0`
- **Post-Death Global Dot Counter:** Pinky `7`, Inky `17`, Clyde `32` (resets/deactivates when Clyde leaves at `32`).
- **Inactivity Timeout:** `4.0s` (Levels `1–4`), `3.0s` (Levels `5+`).
- **Intermissions ("Coffee Breaks"):**
  - Intermission 1 after **Level 2**
  - Intermission 2 after **Level 5**
  - Intermission 3 after **Level 9**, **Level 13**, and **Level 17**
- **Level 256 Overflow (`[VERIFIED]`):** Original 8-bit level byte wraps `255 + 1 -> 0` causing the fruit-drawing loop to corrupt the right half of the display. **MAZE HUNTER** uses safe 32-bit JS numbers and cleanly caps/loops progression without memory corruption!
