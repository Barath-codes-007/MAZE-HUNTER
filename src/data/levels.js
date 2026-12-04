import { DIFFICULTY, GHOST_MODE } from '../core/constants.js';

export const BONUS_ITEMS = [
  { id: 'cherry', name: 'Neon Cherry', points: 100, color: '#ff3b5c', accent: '#36f99f' },
  { id: 'strawberry', name: 'Cyber Berry', points: 300, color: '#ff477e', accent: '#ffe66d' },
  { id: 'citrus', name: 'Solar Citrus', points: 500, color: '#ff9f1c', accent: '#6eff70' },
  { id: 'apple', name: 'Core Apple', points: 700, color: '#ff2a4b', accent: '#b8ff6e' },
  { id: 'melon', name: 'Plasma Melon', points: 1000, color: '#2ec4b6', accent: '#d8ff70' },
  { id: 'starship', name: 'Star Interceptor', points: 2000, color: '#38bdf8', accent: '#fde047' },
  { id: 'bell', name: 'Resonance Bell', points: 3000, color: '#facc15', accent: '#93c5fd' },
  { id: 'key', name: 'Master Key', points: 5000, color: '#67e8f9', accent: '#facc15' },
];

export const DIFFICULTY_MODIFIERS = Object.freeze({
  [DIFFICULTY.EASY]: {
    id: DIFFICULTY.EASY,
    label: 'Cadet',
    description: 'Relaxed ghost pursuit, longer power windows, 4 starting lives.',
    playerSpeedMult: 1.04,
    ghostSpeedMult: 0.86,
    frightMult: 1.35,
    startingLives: 4,
    timeAttackBonusSec: 20,
  },
  [DIFFICULTY.NORMAL]: {
    id: DIFFICULTY.NORMAL,
    label: 'Arcade',
    description: 'Faithful 1980 arcade timings, speeds, and AI curves.',
    playerSpeedMult: 1.0,
    ghostSpeedMult: 1.0,
    frightMult: 1.0,
    startingLives: 3,
    timeAttackBonusSec: 0,
  },
  [DIFFICULTY.HARD]: {
    id: DIFFICULTY.HARD,
    label: 'Hunter',
    description: 'Faster hunters, tighter power-pellet windows, earlier Elroy.',
    playerSpeedMult: 1.0,
    ghostSpeedMult: 1.08,
    frightMult: 0.72,
    startingLives: 3,
    timeAttackBonusSec: -10,
  },
  [DIFFICULTY.NIGHTMARE]: {
    id: DIFFICULTY.NIGHTMARE,
    label: 'Overdrive',
    description: 'Relentless speed, minimal frightened grace, 2 lives.',
    playerSpeedMult: 1.02,
    ghostSpeedMult: 1.15,
    frightMult: 0.45,
    startingLives: 2,
    timeAttackBonusSec: -15,
  },
});

const LEVEL_TABLE = [
  null, // 1-indexed
  // Level 1
  {
    pacSpeed: 0.80, pacDotsSpeed: 0.71, pacFrightSpeed: 0.90, pacFrightDotsSpeed: 0.79,
    ghostSpeed: 0.75, ghostTunnelSpeed: 0.40, ghostFrightSpeed: 0.50,
    elroy1Dots: 20, elroy1Speed: 0.80, elroy2Dots: 10, elroy2Speed: 0.85,
    frightDuration: 6, frightFlashes: 5, bonusIndex: 0,
  },
  // Level 2
  {
    pacSpeed: 0.90, pacDotsSpeed: 0.79, pacFrightSpeed: 0.95, pacFrightDotsSpeed: 0.83,
    ghostSpeed: 0.85, ghostTunnelSpeed: 0.45, ghostFrightSpeed: 0.55,
    elroy1Dots: 30, elroy1Speed: 0.90, elroy2Dots: 15, elroy2Speed: 0.95,
    frightDuration: 5, frightFlashes: 5, bonusIndex: 1,
  },
  // Level 3
  {
    pacSpeed: 0.90, pacDotsSpeed: 0.79, pacFrightSpeed: 0.95, pacFrightDotsSpeed: 0.83,
    ghostSpeed: 0.85, ghostTunnelSpeed: 0.45, ghostFrightSpeed: 0.55,
    elroy1Dots: 40, elroy1Speed: 0.90, elroy2Dots: 20, elroy2Speed: 0.95,
    frightDuration: 4, frightFlashes: 5, bonusIndex: 2,
  },
  // Level 4
  {
    pacSpeed: 0.90, pacDotsSpeed: 0.79, pacFrightSpeed: 0.95, pacFrightDotsSpeed: 0.83,
    ghostSpeed: 0.85, ghostTunnelSpeed: 0.45, ghostFrightSpeed: 0.55,
    elroy1Dots: 40, elroy1Speed: 0.90, elroy2Dots: 20, elroy2Speed: 0.95,
    frightDuration: 3, frightFlashes: 5, bonusIndex: 2,
  },
  // Level 5
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 40, elroy1Speed: 1.00, elroy2Dots: 20, elroy2Speed: 1.05,
    frightDuration: 2, frightFlashes: 5, bonusIndex: 3,
  },
  // Level 6
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 50, elroy1Speed: 1.00, elroy2Dots: 25, elroy2Speed: 1.05,
    frightDuration: 5, frightFlashes: 5, bonusIndex: 3,
  },
  // Level 7
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 50, elroy1Speed: 1.00, elroy2Dots: 25, elroy2Speed: 1.05,
    frightDuration: 2, frightFlashes: 5, bonusIndex: 4,
  },
  // Level 8
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 50, elroy1Speed: 1.00, elroy2Dots: 25, elroy2Speed: 1.05,
    frightDuration: 2, frightFlashes: 5, bonusIndex: 4,
  },
  // Level 9
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 60, elroy1Speed: 1.00, elroy2Dots: 30, elroy2Speed: 1.05,
    frightDuration: 1, frightFlashes: 3, bonusIndex: 5,
  },
  // Level 10
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 60, elroy1Speed: 1.00, elroy2Dots: 30, elroy2Speed: 1.05,
    frightDuration: 5, frightFlashes: 5, bonusIndex: 5,
  },
  // Level 11
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 60, elroy1Speed: 1.00, elroy2Dots: 30, elroy2Speed: 1.05,
    frightDuration: 2, frightFlashes: 5, bonusIndex: 6,
  },
  // Level 12
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 80, elroy1Speed: 1.00, elroy2Dots: 40, elroy2Speed: 1.05,
    frightDuration: 1, frightFlashes: 3, bonusIndex: 6,
  },
  // Level 13
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 80, elroy1Speed: 1.00, elroy2Dots: 40, elroy2Speed: 1.05,
    frightDuration: 1, frightFlashes: 3, bonusIndex: 7,
  },
  // Level 14
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 80, elroy1Speed: 1.00, elroy2Dots: 40, elroy2Speed: 1.05,
    frightDuration: 3, frightFlashes: 5, bonusIndex: 7,
  },
  // Level 15
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 100, elroy1Speed: 1.00, elroy2Dots: 50, elroy2Speed: 1.05,
    frightDuration: 1, frightFlashes: 3, bonusIndex: 7,
  },
  // Level 16
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 100, elroy1Speed: 1.00, elroy2Dots: 50, elroy2Speed: 1.05,
    frightDuration: 1, frightFlashes: 3, bonusIndex: 7,
  },
  // Level 17
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 100, elroy1Speed: 1.00, elroy2Dots: 50, elroy2Speed: 1.05,
    frightDuration: 0, frightFlashes: 0, bonusIndex: 7,
  },
  // Level 18
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 100, elroy1Speed: 1.00, elroy2Dots: 50, elroy2Speed: 1.05,
    frightDuration: 1, frightFlashes: 3, bonusIndex: 7,
  },
  // Level 19
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 120, elroy1Speed: 1.00, elroy2Dots: 60, elroy2Speed: 1.05,
    frightDuration: 0, frightFlashes: 0, bonusIndex: 7,
  },
  // Level 20
  {
    pacSpeed: 1.00, pacDotsSpeed: 0.87, pacFrightSpeed: 1.00, pacFrightDotsSpeed: 0.87,
    ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
    elroy1Dots: 120, elroy1Speed: 1.00, elroy2Dots: 60, elroy2Speed: 1.05,
    frightDuration: 0, frightFlashes: 0, bonusIndex: 7,
  },
];

const LEVEL_21_PLUS = {
  pacSpeed: 0.90, pacDotsSpeed: 0.79, pacFrightSpeed: 0.90, pacFrightDotsSpeed: 0.79,
  ghostSpeed: 0.95, ghostTunnelSpeed: 0.50, ghostFrightSpeed: 0.60,
  elroy1Dots: 120, elroy1Speed: 1.00, elroy2Dots: 60, elroy2Speed: 1.05,
  frightDuration: 0, frightFlashes: 0, bonusIndex: 7,
};

export function getWaveSchedule(level) {
  if (level <= 1) {
    return [
      { mode: GHOST_MODE.SCATTER, duration: 7 },
      { mode: GHOST_MODE.CHASE, duration: 20 },
      { mode: GHOST_MODE.SCATTER, duration: 7 },
      { mode: GHOST_MODE.CHASE, duration: 20 },
      { mode: GHOST_MODE.SCATTER, duration: 5 },
      { mode: GHOST_MODE.CHASE, duration: 20 },
      { mode: GHOST_MODE.SCATTER, duration: 5 },
      { mode: GHOST_MODE.CHASE, duration: Infinity },
    ];
  }
  if (level <= 4) {
    return [
      { mode: GHOST_MODE.SCATTER, duration: 7 },
      { mode: GHOST_MODE.CHASE, duration: 20 },
      { mode: GHOST_MODE.SCATTER, duration: 7 },
      { mode: GHOST_MODE.CHASE, duration: 20 },
      { mode: GHOST_MODE.SCATTER, duration: 5 },
      { mode: GHOST_MODE.CHASE, duration: 1033 },
      { mode: GHOST_MODE.SCATTER, duration: 1 / 60 },
      { mode: GHOST_MODE.CHASE, duration: Infinity },
    ];
  }
  return [
    { mode: GHOST_MODE.SCATTER, duration: 5 },
    { mode: GHOST_MODE.CHASE, duration: 20 },
    { mode: GHOST_MODE.SCATTER, duration: 5 },
    { mode: GHOST_MODE.CHASE, duration: 20 },
    { mode: GHOST_MODE.SCATTER, duration: 5 },
    { mode: GHOST_MODE.CHASE, duration: 1037 },
    { mode: GHOST_MODE.SCATTER, duration: 1 / 60 },
    { mode: GHOST_MODE.CHASE, duration: Infinity },
  ];
}

export function getPersonalDotLimits(level) {
  if (level <= 1) return { pinky: 0, inky: 30, clyde: 60 };
  if (level === 2) return { pinky: 0, inky: 0, clyde: 50 };
  return { pinky: 0, inky: 0, clyde: 0 };
}

export function getInactivityTimeout(level) {
  return level <= 4 ? 4.0 : 3.0;
}

export function getLevelConfig(level, difficulty = DIFFICULTY.NORMAL, mode = 'classic') {
  const safeLevel = Math.max(1, Math.floor(level));
  const base = safeLevel <= 20 ? LEVEL_TABLE[safeLevel] : LEVEL_21_PLUS;
  const diff = DIFFICULTY_MODIFIERS[difficulty] || DIFFICULTY_MODIFIERS[DIFFICULTY.NORMAL];

  // Endless mode keeps scaling slightly past level 21
  const endlessBoost = mode === 'endless' && safeLevel > 10 ? Math.min(0.18, (safeLevel - 10) * 0.015) : 0;

  return {
    level: safeLevel,
    pacSpeed: base.pacSpeed * diff.playerSpeedMult,
    pacDotsSpeed: base.pacDotsSpeed * diff.playerSpeedMult,
    pacFrightSpeed: base.pacFrightSpeed * diff.playerSpeedMult,
    pacFrightDotsSpeed: base.pacFrightDotsSpeed * diff.playerSpeedMult,
    ghostSpeed: Math.min(1.25, (base.ghostSpeed + endlessBoost) * diff.ghostSpeedMult),
    ghostTunnelSpeed: Math.min(0.85, (base.ghostTunnelSpeed + endlessBoost * 0.5) * diff.ghostSpeedMult),
    ghostFrightSpeed: Math.min(0.85, base.ghostFrightSpeed * diff.ghostSpeedMult),
    elroy1Dots: base.elroy1Dots,
    elroy1Speed: Math.min(1.30, (base.elroy1Speed + endlessBoost) * diff.ghostSpeedMult),
    elroy2Dots: base.elroy2Dots,
    elroy2Speed: Math.min(1.35, (base.elroy2Speed + endlessBoost) * diff.ghostSpeedMult),
    frightDuration: base.frightDuration > 0 ? Math.max(0.8, base.frightDuration * diff.frightMult) : 0,
    frightFlashes: base.frightFlashes,
    bonusItem: BONUS_ITEMS[base.bonusIndex],
    waveSchedule: getWaveSchedule(safeLevel),
    personalDotLimits: getPersonalDotLimits(safeLevel),
    globalDotLimits: { pinky: 7, inky: 17, clyde: 32 },
    inactivityTimeout: getInactivityTimeout(safeLevel),
    hasIntermission: [2, 5, 9, 13, 17].includes(safeLevel),
  };
}
