import { DIFFICULTY, GAME_MODE } from '../core/constants.js';
import { ACHIEVEMENTS } from '../data/achievements.js';

const STORAGE_KEY = 'maze_hunter_save_v1';

const VALID_MODES = new Set(Object.values(GAME_MODE));
const VALID_DIFFICULTIES = new Set(Object.values(DIFFICULTY));
const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));

export function createDefaultSaveData() {
  return {
    version: 1,
    selectedMode: GAME_MODE.CLASSIC,
    selectedDifficulty: DIFFICULTY.NORMAL,
    settings: {
      volume: 0.7,
      muted: false,
      showParticles: true,
      showTargetOverlay: false,
      authenticOverflowBug: true,
      swipeControls: true,
      touchPadMode: 'auto', // 'auto' | 'always' | 'off'
      scanlines: false,
    },
    highScores: {
      [GAME_MODE.CLASSIC]: [],
      [GAME_MODE.ENDLESS]: [],
      [GAME_MODE.TIME_ATTACK]: [],
      [GAME_MODE.CHALLENGE]: [],
    },
    stats: {
      gamesPlayed: 0,
      totalScore: 0,
      totalPellets: 0,
      totalEnergizers: 0,
      totalGhostsEaten: 0,
      totalBonuses: 0,
      highestLevel: 1,
      wins: 0,
    },
    achievements: {
      unlockedIds: [],
      unlockedAt: {},
    },
  };
}

function clampNumber(val, min, max, fallback) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function sanitizeScoreList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.score === 'number' &&
        Number.isFinite(item.score) &&
        item.score >= 0
    )
    .map((item) => ({
      score: Math.floor(item.score),
      level: clampNumber(item.level, 1, 9999, 1),
      difficulty: VALID_DIFFICULTIES.has(item.difficulty)
        ? item.difficulty
        : DIFFICULTY.NORMAL,
      date: typeof item.date === 'string' ? item.date.slice(0, 32) : '',
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

export function sanitizeSaveData(raw) {
  const def = createDefaultSaveData();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return def;
  }

  const selectedMode = VALID_MODES.has(raw.selectedMode)
    ? raw.selectedMode
    : def.selectedMode;
  const selectedDifficulty = VALID_DIFFICULTIES.has(raw.selectedDifficulty)
    ? raw.selectedDifficulty
    : def.selectedDifficulty;

  const rs = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const touchPadMode = ['auto', 'always', 'off'].includes(rs.touchPadMode)
    ? rs.touchPadMode
    : def.settings.touchPadMode;

  const settings = {
    volume: clampNumber(rs.volume, 0, 1, def.settings.volume),
    muted: typeof rs.muted === 'boolean' ? rs.muted : def.settings.muted,
    showParticles:
      typeof rs.showParticles === 'boolean'
        ? rs.showParticles
        : def.settings.showParticles,
    showTargetOverlay:
      typeof rs.showTargetOverlay === 'boolean'
        ? rs.showTargetOverlay
        : def.settings.showTargetOverlay,
    authenticOverflowBug:
      typeof rs.authenticOverflowBug === 'boolean'
        ? rs.authenticOverflowBug
        : def.settings.authenticOverflowBug,
    swipeControls:
      typeof rs.swipeControls === 'boolean'
        ? rs.swipeControls
        : def.settings.swipeControls,
    touchPadMode,
    scanlines:
      typeof rs.scanlines === 'boolean' ? rs.scanlines : def.settings.scanlines,
  };

  const rhs = raw.highScores && typeof raw.highScores === 'object' ? raw.highScores : {};
  const highScores = {
    [GAME_MODE.CLASSIC]: sanitizeScoreList(rhs[GAME_MODE.CLASSIC]),
    [GAME_MODE.ENDLESS]: sanitizeScoreList(rhs[GAME_MODE.ENDLESS]),
    [GAME_MODE.TIME_ATTACK]: sanitizeScoreList(rhs[GAME_MODE.TIME_ATTACK]),
    [GAME_MODE.CHALLENGE]: sanitizeScoreList(rhs[GAME_MODE.CHALLENGE]),
  };

  const rst = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const stats = {
    gamesPlayed: clampNumber(rst.gamesPlayed, 0, 1e9, 0),
    totalScore: clampNumber(rst.totalScore, 0, 1e12, 0),
    totalPellets: clampNumber(rst.totalPellets, 0, 1e10, 0),
    totalEnergizers: clampNumber(rst.totalEnergizers, 0, 1e9, 0),
    totalGhostsEaten: clampNumber(rst.totalGhostsEaten, 0, 1e9, 0),
    totalBonuses: clampNumber(rst.totalBonuses, 0, 1e9, 0),
    highestLevel: clampNumber(rst.highestLevel, 1, 9999, 1),
    wins: clampNumber(rst.wins, 0, 1e9, 0),
  };

  const rach =
    raw.achievements && typeof raw.achievements === 'object' ? raw.achievements : {};
  const unlockedIds = Array.isArray(rach.unlockedIds)
    ? [...new Set(rach.unlockedIds.filter((id) => VALID_ACHIEVEMENT_IDS.has(id)))]
    : [];
  const unlockedAt = {};
  if (rach.unlockedAt && typeof rach.unlockedAt === 'object') {
    for (const id of unlockedIds) {
      if (typeof rach.unlockedAt[id] === 'string') {
        unlockedAt[id] = rach.unlockedAt[id].slice(0, 32);
      }
    }
  }

  return {
    version: 1,
    selectedMode,
    selectedDifficulty,
    settings,
    highScores,
    stats,
    achievements: { unlockedIds, unlockedAt },
  };
}

export class StorageManager {
  constructor(storage = null) {
    this.storage = storage || StorageManager._detectStorage();
    this.data = this.load();
  }

  static _detectStorage() {
    try {
      if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
        return globalThis.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  load() {
    if (!this.storage) return createDefaultSaveData();
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSaveData();
      const parsed = JSON.parse(raw);
      return sanitizeSaveData(parsed);
    } catch {
      return createDefaultSaveData();
    }
  }

  save() {
    if (!this.storage) return false;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      return true;
    } catch {
      return false;
    }
  }

  resetAll() {
    this.data = createDefaultSaveData();
    this.save();
    return this.data;
  }

  getTopScore(mode = GAME_MODE.CLASSIC) {
    const list = this.data.highScores[mode] || [];
    return list.length > 0 ? list[0].score : 0;
  }

  getOverallHighScore() {
    let best = 0;
    for (const mode of VALID_MODES) {
      best = Math.max(best, this.getTopScore(mode));
    }
    return best;
  }

  recordRun({
    mode,
    difficulty,
    score,
    level,
    pelletsEaten = 0,
    energizersEaten = 0,
    ghostsEaten = 0,
    bonusesCollected = 0,
    won = false,
  }) {
    const safeMode = VALID_MODES.has(mode) ? mode : GAME_MODE.CLASSIC;
    const safeDiff = VALID_DIFFICULTIES.has(difficulty)
      ? difficulty
      : DIFFICULTY.NORMAL;
    const safeScore = Math.max(0, Math.floor(score || 0));

    this.data.stats.gamesPlayed++;
    this.data.stats.totalScore += safeScore;
    this.data.stats.totalPellets += Math.max(0, pelletsEaten);
    this.data.stats.totalEnergizers += Math.max(0, energizersEaten);
    this.data.stats.totalGhostsEaten += Math.max(0, ghostsEaten);
    this.data.stats.totalBonuses += Math.max(0, bonusesCollected);
    this.data.stats.highestLevel = Math.max(this.data.stats.highestLevel, level || 1);
    if (won) this.data.stats.wins++;

    if (safeScore > 0) {
      const entry = {
        score: safeScore,
        level: Math.max(1, level || 1),
        difficulty: safeDiff,
        date: new Date().toISOString().slice(0, 10),
      };
      const merged = [...(this.data.highScores[safeMode] || []), entry]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      this.data.highScores[safeMode] = merged;
    }

    this.save();
  }

  unlockAchievement(id) {
    if (!VALID_ACHIEVEMENT_IDS.has(id)) return false;
    if (this.data.achievements.unlockedIds.includes(id)) return false;
    this.data.achievements.unlockedIds.push(id);
    this.data.achievements.unlockedAt[id] = new Date().toISOString().slice(0, 10);
    this.save();
    return true;
  }

  updateSettings(partial) {
    this.data = sanitizeSaveData({
      ...this.data,
      settings: { ...this.data.settings, ...partial },
    });
    this.save();
    return this.data.settings;
  }

  setSelection(mode, difficulty) {
    if (VALID_MODES.has(mode)) this.data.selectedMode = mode;
    if (VALID_DIFFICULTIES.has(difficulty)) this.data.selectedDifficulty = difficulty;
    this.save();
  }
}
