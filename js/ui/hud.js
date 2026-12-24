import { GAME_STATES } from '../config.js';
import { BRIDGE_STATES } from '../entities/bridge.js';
import { LEVEL_COUNT } from '../levels/levelData.js';

/**
 * DOM HUD & Modal controller. Updates text only when values change.
 */
export function createHud(callbacks) {
  const elLevel = document.getElementById('hud-level');
  const elLevelName = document.getElementById('hud-level-name');
  const elBridges = document.getElementById('hud-bridges');
  const elTimer = document.getElementById('hud-timer');
  const elScore = document.getElementById('hud-score');
  const elBest = document.getElementById('hud-best');
  const btnMute = document.getElementById('btn-mute');
  const elMuteIcon = document.getElementById('mute-icon');
  const btnPause = document.getElementById('btn-pause');
  const btnRestart = document.getElementById('btn-restart');

  const overlayRoot = document.getElementById('overlay-root');
  const modals = {
    [GAME_STATES.MENU]: document.getElementById('modal-menu'),
    [GAME_STATES.PAUSED]: document.getElementById('modal-pause'),
    [GAME_STATES.LEVEL_CLEAR]: document.getElementById('modal-level-clear'),
    [GAME_STATES.WIN]: document.getElementById('modal-win'),
    [GAME_STATES.LOSE]: document.getElementById('modal-lose'),
  };

  // Clear modal elements
  const elClearTime = document.getElementById('clear-time');
  const elClearBonus = document.getElementById('clear-bonus');
  const elClearScore = document.getElementById('clear-score');

  // Win modal elements
  const elWinScore = document.getElementById('win-score');
  const elWinBest = document.getElementById('win-best');
  const elWinTime = document.getElementById('win-time');
  const elWinNewBest = document.getElementById('win-new-best');

  // Lose modal elements
  const elLoseTitle = document.getElementById('lose-title');
  const elLoseHint = document.getElementById('lose-hint');
  const elLoseScore = document.getElementById('lose-score');
  const elLoseTime = document.getElementById('lose-time');

  // Cache previous values to prevent unnecessary DOM churn
  const cache = {
    levelText: '',
    levelName: '',
    timerText: '',
    timerClass: '',
    scoreText: '',
    bestText: '',
    mode: null,
    bridgeKey: '',
    muted: null,
  };

  let bridgePills = [];

  function bindClick(id, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', handler);
  }

  // Wire buttons
  btnRestart.addEventListener('click', callbacks.onRestart);
  btnPause.addEventListener('click', callbacks.onTogglePause);
  btnMute.addEventListener('click', callbacks.onToggleMute);

  bindClick('btn-start', () => callbacks.onStartLevel(0));
  document.querySelectorAll('[data-start-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number.parseInt(btn.getAttribute('data-start-level') || '0', 10);
      callbacks.onStartLevel(idx);
    });
  });

  bindClick('btn-resume', callbacks.onTogglePause);
  bindClick('btn-pause-restart', callbacks.onRestart);
  bindClick('btn-pause-menu', callbacks.onReturnMenu);

  bindClick('btn-next-level', callbacks.onNextLevel);
  bindClick('btn-clear-replay', callbacks.onRestart);

  bindClick('btn-play-again', () => callbacks.onStartLevel(0));
  bindClick('btn-win-menu', callbacks.onReturnMenu);

  bindClick('btn-try-again', callbacks.onRestart);
  bindClick('btn-lose-menu', callbacks.onReturnMenu);

  function rebuildBridgePills(count) {
    elBridges.innerHTML = '';
    bridgePills = [];
    for (let i = 0; i < count; i++) {
      const pill = document.createElement('span');
      pill.className = 'bridge-pill ready';
      pill.textContent = String(i + 1);
      pill.title = `Bridge ${i + 1} [Key ${i + 1}]`;
      elBridges.appendChild(pill);
      bridgePills.push(pill);
    }
  }

  function updateMute(isMuted) {
    if (cache.muted === isMuted) return;
    cache.muted = isMuted;
    elMuteIcon.textContent = isMuted ? 'MUTE' : 'SFX';
    btnMute.classList.toggle('muted', isMuted);
  }

  function update({ state, level, isMuted }) {
    const levelText = `${level.id}/${LEVEL_COUNT}`;
    if (cache.levelText !== levelText) {
      cache.levelText = levelText;
      elLevel.textContent = levelText;
    }
    if (cache.levelName !== level.name) {
      cache.levelName = level.name;
      elLevelName.textContent = level.name;
    }

    const timerText = state.timeRemaining.toFixed(1);
    if (cache.timerText !== timerText) {
      cache.timerText = timerText;
      elTimer.textContent = timerText;
    }
    const timerClass =
      state.timeRemaining <= 8
        ? 'hud-value tabular danger'
        : state.timeRemaining <= 15
        ? 'hud-value tabular warn'
        : 'hud-value tabular';
    if (cache.timerClass !== timerClass) {
      cache.timerClass = timerClass;
      elTimer.className = timerClass;
    }

    const scoreText = String(state.score);
    if (cache.scoreText !== scoreText) {
      cache.scoreText = scoreText;
      elScore.textContent = scoreText;
    }
    const bestText = String(state.bestScore);
    if (cache.bestText !== bestText) {
      cache.bestText = bestText;
      elBest.textContent = bestText;
    }

    updateMute(isMuted);

    // Bridge status pills
    if (bridgePills.length !== level.bridges.length) {
      rebuildBridgePills(level.bridges.length);
      cache.bridgeKey = '';
    }
    const bridgeKey = level.bridges
      .map((b) => `${b.state}:${Math.round(b.getRemainingRatio() * 20)}`)
      .join('|');
    if (cache.bridgeKey !== bridgeKey) {
      cache.bridgeKey = bridgeKey;
      level.bridges.forEach((b, i) => {
        const pill = bridgePills[i];
        if (!pill) return;
        let cls = 'bridge-pill ';
        if (b.state === BRIDGE_STATES.INACTIVE) {
          cls += 'ready';
          pill.style.background = '';
          pill.textContent = String(i + 1);
          pill.title = `Bridge ${i + 1} Ready [Key ${i + 1}]`;
        } else if (b.state === BRIDGE_STATES.DEPLOYING) {
          cls += 'deploying';
          pill.style.background = '';
          pill.textContent = String(i + 1);
          pill.title = `Bridge ${i + 1} Deploying`;
        } else if (b.state === BRIDGE_STATES.ACTIVE) {
          cls += 'active';
          const pct = Math.round(b.getRemainingRatio() * 100);
          pill.style.background = `linear-gradient(to top, rgba(34,230,214,0.45) ${pct}%, rgba(14,24,45,0.88) ${pct}%)`;
          pill.textContent = String(Math.max(1, Math.ceil(b.getRemainingSeconds())));
          pill.title = `Bridge ${i + 1} Active (${b.getRemainingSeconds().toFixed(1)}s)`;
        } else if (b.state === BRIDGE_STATES.WARNING) {
          cls += 'warning';
          const pct = Math.round(b.getRemainingRatio() * 100);
          pill.style.background = `linear-gradient(to top, rgba(255,186,66,0.5) ${pct}%, rgba(42,20,24,0.9) ${pct}%)`;
          pill.textContent = String(Math.max(1, Math.ceil(b.getRemainingSeconds())));
          pill.title = `Bridge ${i + 1} Expiring (${b.getRemainingSeconds().toFixed(1)}s)`;
        } else {
          cls += 'cooldown';
          const pct = Math.round(b.getRemainingRatio() * 100);
          pill.style.background = `linear-gradient(to top, rgba(255,85,107,0.34) ${pct}%, rgba(14,24,45,0.88) ${pct}%)`;
          pill.textContent = String(i + 1);
          pill.title = `Bridge ${i + 1} Recharging (${b.getRemainingSeconds().toFixed(1)}s)`;
        }
        pill.className = cls;
      });
    }

    // Modal visibility
    if (cache.mode !== state.mode) {
      cache.mode = state.mode;
      const showOverlay = state.mode !== GAME_STATES.PLAYING;
      overlayRoot.classList.toggle('overlay-hidden', !showOverlay);

      Object.values(modals).forEach((m) => m.classList.add('hidden'));
      const activeModal = modals[state.mode];
      if (activeModal) activeModal.classList.remove('hidden');

      if (state.mode === GAME_STATES.LEVEL_CLEAR) {
        elClearTime.textContent = `${state.timeRemaining.toFixed(1)}s`;
        elClearBonus.textContent = `+${state.lastTimeBonus}`;
        elClearScore.textContent = String(state.score);
      } else if (state.mode === GAME_STATES.WIN) {
        elWinScore.textContent = String(state.score);
        elWinBest.textContent = String(state.bestScore);
        elWinTime.textContent = `${state.totalRunTime.toFixed(1)}s`;
        elWinNewBest.classList.toggle('hidden', !state.newBestAchieved);
      } else if (state.mode === GAME_STATES.LOSE) {
        elLoseTitle.textContent = state.loseReason || 'RUN FAILED';
        elLoseHint.textContent = state.loseHint || 'Press R to try again.';
        elLoseScore.textContent = String(state.score);
        elLoseTime.textContent = `${state.timeRemaining.toFixed(1)}s`;
      }
    }
  }

  return { update };
}
