export const GRID_COLS = 28;
export const GRID_ROWS = 36;
export const PLAYFIELD_TOP_ROW = 3;
export const PLAYFIELD_BOTTOM_ROW = 33;

export const TILE_PX = 20;
export const CANVAS_WIDTH = GRID_COLS * TILE_PX; // 560
export const CANVAS_HEIGHT = GRID_ROWS * TILE_PX; // 720

export const TICK_RATE = 60;
export const FIXED_DT = 1 / TICK_RATE;
export const MAX_FRAME_DELTA = 0.1;

// Original arcade 100% speed = ~75.7575 px/s at 8px/tile => 9.4697 tiles/sec
export const BASE_SPEED_TILES_PER_SEC = 75.7575 / 8;

export const DIR = Object.freeze({
  NONE: 'NONE',
  UP: 'UP',
  LEFT: 'LEFT',
  DOWN: 'DOWN',
  RIGHT: 'RIGHT',
});

export const DIR_VECTOR = Object.freeze({
  NONE: { dx: 0, dy: 0 },
  UP: { dx: 0, dy: -1 },
  LEFT: { dx: -1, dy: 0 },
  DOWN: { dx: 0, dy: 1 },
  RIGHT: { dx: 1, dy: 0 },
});

export const OPPOSITE_DIR = Object.freeze({
  NONE: 'NONE',
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
});

// Authentic arcade tie-breaking hierarchy: Up > Left > Down > Right
export const TIE_BREAK_ORDER = Object.freeze([
  DIR.UP,
  DIR.LEFT,
  DIR.DOWN,
  DIR.RIGHT,
]);

export const TILE = Object.freeze({
  WALL: '#',
  CORRIDOR: ' ',
  PELLET: '.',
  ENERGIZER: 'o',
  GHOST_DOOR: '-',
  GHOST_HOUSE: 'G',
  TUNNEL: 'T',
});

export const GHOST_ID = Object.freeze({
  BLINKY: 'blinky',
  PINKY: 'pinky',
  INKY: 'inky',
  CLYDE: 'clyde',
});

export const GHOST_MODE = Object.freeze({
  IN_HOUSE: 'IN_HOUSE',
  EXITING_HOUSE: 'EXITING_HOUSE',
  SCATTER: 'SCATTER',
  CHASE: 'CHASE',
  FRIGHTENED: 'FRIGHTENED',
  EATEN: 'EATEN',
  ENTERING_HOUSE: 'ENTERING_HOUSE',
});

export const GAME_STATE = Object.freeze({
  MENU: 'MENU',
  READY: 'READY',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GHOST_EATEN_PAUSE: 'GHOST_EATEN_PAUSE',
  DYING: 'DYING',
  LEVEL_CLEAR: 'LEVEL_CLEAR',
  INTERMISSION: 'INTERMISSION',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

export const GAME_MODE = Object.freeze({
  CLASSIC: 'classic',
  ENDLESS: 'endless',
  TIME_ATTACK: 'timeAttack',
  CHALLENGE: 'challenge',
});

export const DIFFICULTY = Object.freeze({
  EASY: 'easy',
  NORMAL: 'normal',
  HARD: 'hard',
  NIGHTMARE: 'nightmare',
});

export const SCORING = Object.freeze({
  PELLET: 10,
  ENERGIZER: 50,
  GHOST_COMBO: [200, 400, 800, 1600],
  EXTRA_LIFE_THRESHOLD: 10000,
});
