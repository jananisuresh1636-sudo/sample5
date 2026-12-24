/**
 * Central configuration constants for Bridge Racer.
 * Logical playfield is fixed at 1280x720 with zero camera scrolling.
 */

export const GAME_CONFIG = {
  LOGICAL_WIDTH: 1280,
  LOGICAL_HEIGHT: 720,
  FIXED_DT: 1 / 60,
  MAX_FRAME_DT: 0.05,
  MODAL_INPUT_LOCKOUT: 0.35,
  STORAGE_KEY_BEST: 'bridge_racer_best_score_v1',
  STORAGE_KEY_MUTE: 'bridge_racer_mute_v1',
};

export const PLAYER_CONFIG = {
  WIDTH: 28,
  HEIGHT: 42,
  MAX_RUN_SPEED: 315,
  GROUND_ACCEL: 2600,
  GROUND_FRICTION: 2500,
  AIR_ACCEL: 1900,
  AIR_DRAG: 460,
  JUMP_VELOCITY: -520,
  JUMP_CUT_MULTIPLIER: 0.5,
  GRAVITY: 1550,
  FALL_GRAVITY: 2000,
  MAX_FALL_SPEED: 860,
  COYOTE_TIME: 0.11,
  JUMP_BUFFER: 0.13,
  BRIDGE_TRIGGER_RANGE: 330,
  BRIDGE_DROP_GRACE: 1.4,
};

export const SCORE_CONFIG = {
  FIRST_BRIDGE_CROSS: 150,
  TIME_BONUS_PER_SEC: 20,
  COMBO_WINDOW: 2.5,
  COMBO_STEP: 0.25,
  COMBO_MAX: 2.0,
};

export const COLORS = {
  skyTop: '#081226',
  skyMid: '#0f2042',
  skyBottom: '#16294f',
  gridLine: 'rgba(110, 175, 255, 0.07)',
  skylineFar: '#0b1730',
  skylineNear: '#0e1d3b',

  platformBody: '#1e2c48',
  platformDark: '#121c31',
  platformTop: '#3e6298',
  platformTrim: '#6fa4ec',
  oneWayBody: '#273a5e',
  oneWayTop: '#56c2ff',

  bridgeActive: '#22e6d6',
  bridgeActiveDark: '#0b7e86',
  bridgeWarning: '#ffba42',
  bridgeDanger: '#ff556b',
  bridgeGhost: 'rgba(34, 230, 214, 0.22)',
  bridgeCooldown: '#ff6f85',

  playerSuit: '#ff6b4a',
  playerSuitDark: '#c94127',
  playerHelmet: '#eef6ff',
  playerVisor: '#22e6d6',
  playerScarf: '#ffba42',

  coin: '#ffd84f',
  coinBonus: '#3df5e6',
  hazard: '#ff4765',
  hazardGlow: 'rgba(255, 71, 101, 0.35)',
  finishA: '#f5fbff',
  finishB: '#122038',
};

export const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_CLEAR: 'LEVEL_CLEAR',
  WIN: 'WIN',
  LOSE: 'LOSE',
};
