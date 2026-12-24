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
  STORAGE_KEY_VOLUME: 'bridge_racer_volume_v1',
  STORAGE_KEY_SHAKE: 'bridge_racer_shake_v1',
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

export const LEVEL_THEMES = [
  // Level 1: Skyway Crossing — vibrant golden-teal coastal morning sky
  {
    skyStops: [
      [0.0, '#102854'],
      [0.34, '#1f5389'],
      [0.68, '#4f96b8'],
      [0.9, '#f2b885'],
      [1.0, '#ffcf96'],
    ],
    sun: { x: 930, y: 245, r: 62, core: '#fff5dc', halo: 'rgba(255, 206, 128, 0.34)' },
    cloudColor: 'rgba(255, 240, 220, 0.62)',
    cloudShade: 'rgba(92, 134, 178, 0.28)',
    mountainFar: '#274d78',
    mountainNear: '#1d3c63',
    cityColor: '#172e4f',
    cityWindow: 'rgba(255, 224, 150, 0.34)',
    beaconColor: '#ff6d7a',
    waterTop: '#103b66',
    waterMid: '#0b2b4e',
    waterFoam: 'rgba(130, 232, 255, 0.36)',
    roadTop: '#2f3b52',
    roadEdge: '#526587',
    deckBody: '#1e2c44',
    deckDark: '#121b2e',
    curbA: '#f4514e',
    curbB: '#f5f8fc',
    stripe: '#ffe07a',
    oneWayBody: '#203f66',
    oneWayTop: '#36e3d4',
    moteColor: 'rgba(255, 242, 204, 0.55)',
    ambientGlow: 'rgba(255, 210, 145, 0.14)',
  },
  // Level 2: Overclock Foundry — dramatic coral-amber & indigo sunset sky
  {
    skyStops: [
      [0.0, '#161036'],
      [0.32, '#3a1f5d'],
      [0.64, '#8e3963'],
      [0.86, '#e06c53'],
      [1.0, '#ffb45f'],
    ],
    sun: { x: 350, y: 265, r: 68, core: '#ffe8b8', halo: 'rgba(255, 132, 78, 0.38)' },
    cloudColor: 'rgba(255, 198, 156, 0.52)',
    cloudShade: 'rgba(72, 28, 76, 0.34)',
    mountainFar: '#3d244f',
    mountainNear: '#2b1a3d',
    cityColor: '#1f1430',
    cityWindow: 'rgba(255, 190, 96, 0.38)',
    beaconColor: '#ff4f68',
    waterTop: '#3d1c3c',
    waterMid: '#241029',
    waterFoam: 'rgba(255, 152, 88, 0.34)',
    roadTop: '#323044',
    roadEdge: '#5b4f6e',
    deckBody: '#241f36',
    deckDark: '#161224',
    curbA: '#ff962f',
    curbB: '#1d1c29',
    stripe: '#ffdf78',
    oneWayBody: '#35264c',
    oneWayTop: '#ff9e42',
    moteColor: 'rgba(255, 194, 128, 0.55)',
    ambientGlow: 'rgba(255, 128, 76, 0.16)',
  },
];

export const COLORS = {
  skyTop: '#081226',
  skyMid: '#0f2042',
  skyBottom: '#16294f',
  gridLine: 'rgba(255, 255, 255, 0.04)',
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
  bridgeGhost: 'rgba(34, 230, 214, 0.28)',
  bridgeCooldown: '#ff6f85',

  playerSuit: '#ff5d3a',
  playerSuitDark: '#bf341b',
  playerHelmet: '#f8fbff',
  playerVisor: '#22e6d6',
  playerScarf: '#ffd24d',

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
