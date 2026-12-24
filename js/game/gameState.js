import { GAME_CONFIG, GAME_STATES, SCORE_CONFIG } from '../config.js';

/**
 * Central game state store with safe localStorage best-score persistence.
 */
export function createGameState() {
  function loadBestScore() {
    try {
      const raw = window.localStorage.getItem(GAME_CONFIG.STORAGE_KEY_BEST);
      const parsed = Number.parseInt(raw || '0', 10);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(value) {
    try {
      window.localStorage.setItem(GAME_CONFIG.STORAGE_KEY_BEST, String(value));
    } catch {
      // Ignore storage errors
    }
  }

  const state = {
    mode: GAME_STATES.MENU,
    currentLevelIndex: 0,
    score: 0,
    levelStartScore: 0,
    bestScore: loadBestScore(),
    newBestAchieved: false,
    timeRemaining: 55,
    totalRunTime: 0,
    lastTimeBonus: 0,
    loseReason: '',
    loseHint: '',
    modalLockout: 0,
    comboCount: 0,
    comboTimer: 0,

    setMode(nextMode, lockout = 0) {
      this.mode = nextMode;
      this.modalLockout = lockout;
    },

    startNewRun(levelIndex, timeLimit) {
      this.currentLevelIndex = levelIndex;
      this.score = 0;
      this.levelStartScore = 0;
      this.newBestAchieved = false;
      this.timeRemaining = timeLimit;
      this.totalRunTime = 0;
      this.lastTimeBonus = 0;
      this.loseReason = '';
      this.loseHint = '';
      this.comboCount = 0;
      this.comboTimer = 0;
      this.setMode(GAME_STATES.PLAYING, 0);
    },

    startLevel(levelIndex, timeLimit, preserveScore = true) {
      this.currentLevelIndex = levelIndex;
      if (preserveScore) {
        this.levelStartScore = this.score;
      } else {
        this.score = 0;
        this.levelStartScore = 0;
        this.totalRunTime = 0;
        this.newBestAchieved = false;
      }
      this.timeRemaining = timeLimit;
      this.lastTimeBonus = 0;
      this.loseReason = '';
      this.loseHint = '';
      this.comboCount = 0;
      this.comboTimer = 0;
      this.setMode(GAME_STATES.PLAYING, 0);
    },

    restartCurrentLevel(timeLimit) {
      this.score = this.levelStartScore;
      this.timeRemaining = timeLimit;
      this.lastTimeBonus = 0;
      this.loseReason = '';
      this.loseHint = '';
      this.comboCount = 0;
      this.comboTimer = 0;
      this.setMode(GAME_STATES.PLAYING, 0);
    },

    addScore(points) {
      this.score += Math.round(points);
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        this.newBestAchieved = true;
        saveBestScore(this.bestScore);
      }
    },

    resetBestScore() {
      this.bestScore = 0;
      this.newBestAchieved = false;
      saveBestScore(0);
    },

    registerPickup(baseValue) {
      if (this.comboTimer > 0) {
        this.comboCount = Math.min(this.comboCount + 1, 4);
      } else {
        this.comboCount = 0;
      }
      this.comboTimer = SCORE_CONFIG.COMBO_WINDOW;
      const mult = Math.min(SCORE_CONFIG.COMBO_MAX, 1 + this.comboCount * SCORE_CONFIG.COMBO_STEP);
      const awarded = Math.round(baseValue * mult);
      this.addScore(awarded);
      return { awarded, comboStep: this.comboCount, multiplier: mult };
    },

    awardTimeBonus() {
      const bonus = Math.max(0, Math.ceil(this.timeRemaining) * SCORE_CONFIG.TIME_BONUS_PER_SEC);
      this.lastTimeBonus = bonus;
      this.addScore(bonus);
      return bonus;
    },

    tickTimers(dt) {
      if (this.modalLockout > 0) {
        this.modalLockout = Math.max(0, this.modalLockout - dt);
      }
      if (this.mode === GAME_STATES.PLAYING) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        this.totalRunTime += dt;
        if (this.comboTimer > 0) {
          this.comboTimer = Math.max(0, this.comboTimer - dt);
          if (this.comboTimer === 0) {
            this.comboCount = 0;
          }
        }
      }
    },
  };

  return state;
}
