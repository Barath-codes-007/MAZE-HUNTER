import { GAME_MODE } from '../core/constants.js';

export const GAME_MODES = Object.freeze({
  [GAME_MODE.CLASSIC]: {
    id: GAME_MODE.CLASSIC,
    title: 'CLASSIC ARCADE',
    subtitle: 'Faithful 1980 Ruleset',
    description:
      'Authentic 28x36 labyrinth, deterministic four-personality Ghost AI, Cruise Elroy pressure, wave schedules, bonus symbols, and coffee-break intermissions.',
    badge: 'ORIGINAL',
    accent: '#ffd82b',
    mazeRotation: ['classic'],
    timeLimitSec: null,
  },
  [GAME_MODE.ENDLESS]: {
    id: GAME_MODE.ENDLESS,
    title: 'ENDLESS PURSUIT',
    subtitle: 'Escalating Labyrinth Run',
    description:
      'Survive non-stop clearing across rotating original mazes with progressively faster hunters, tightening power windows, and cumulative score multipliers.',
    badge: 'SURVIVAL',
    accent: '#23e6ff',
    mazeRotation: ['classic', 'neonCrossroads', 'twinWarp', 'cyberCitadel'],
    timeLimitSec: null,
  },
  [GAME_MODE.TIME_ATTACK]: {
    id: GAME_MODE.TIME_ATTACK,
    title: 'TIME ATTACK',
    subtitle: 'Race the Clock',
    description:
      'Clear every pellet before the countdown expires. Unused seconds convert into massive time bonuses across 3 escalating speed stages.',
    badge: '90s BLITZ',
    accent: '#ff8ad8',
    mazeRotation: ['classic', 'neonCrossroads', 'twinWarp'],
    timeLimitSec: 90,
    totalStages: 3,
  },
  [GAME_MODE.CHALLENGE]: {
    id: GAME_MODE.CHALLENGE,
    title: 'CHALLENGE OPS',
    subtitle: '4 Tactical Missions',
    description:
      'Master four handcrafted objectives across custom mazes: Twin-Tunnel Escape, Ghost Combo Sweep, Zero-Energizer Stealth, and Cyber Citadel Finale.',
    badge: '4 MISSIONS',
    accent: '#36f99f',
    mazeRotation: ['neonCrossroads', 'twinWarp', 'stealthGrid', 'cyberCitadel'],
    timeLimitSec: null,
  },
});

export const CHALLENGE_STAGES = Object.freeze([
  {
    level: 1,
    name: 'OP 01: NEON CROSSROADS',
    mazeId: 'neonCrossroads',
    objectiveText: 'Clear the Crossroads & eat 2 hunters in one energizer.',
    requiredGhostsCombo: 2,
    noEnergizers: false,
    timeLimitSec: null,
    speedMultiplier: 1.0,
  },
  {
    level: 2,
    name: 'OP 02: TWIN WARP GAUNTLET',
    mazeId: 'twinWarp',
    objectiveText: 'Use dual warp tunnels to clear all pellets under 75s.',
    requiredGhostsCombo: 0,
    noEnergizers: false,
    timeLimitSec: 75,
    speedMultiplier: 1.05,
  },
  {
    level: 3,
    name: 'OP 03: ZERO-POWER STEALTH',
    mazeId: 'stealthGrid',
    objectiveText: 'No energizers! Outsmart all 4 hunters purely by routing.',
    requiredGhostsCombo: 0,
    noEnergizers: true,
    timeLimitSec: null,
    speedMultiplier: 1.05,
  },
  {
    level: 4,
    name: 'OP 04: CYBER CITADEL FINALE',
    mazeId: 'cyberCitadel',
    objectiveText: 'Survive overdrive hunters & clear the Citadel.',
    requiredGhostsCombo: 0,
    noEnergizers: false,
    timeLimitSec: 85,
    speedMultiplier: 1.12,
  },
]);
