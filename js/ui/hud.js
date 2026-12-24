import { GAME_STATES } from '../config.js';
import { BRIDGE_STATES } from '../entities/bridge.js';
import { LEVEL_COUNT } from '../levels/levelData.js';

/**
 * DOM HUD, Main Menu hub, sub-panel navigation & Modal controller.
 * Updates text only when values change to minimize layout churn.
 */
export function createHud(callbacks) {
  const appShell = document.getElementById('app-shell');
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
  const btnHudMenu = document.getElementById('btn-hud-menu');

  const overlayRoot = document.getElementById('overlay-root');
  const modals = {
    [GAME_STATES.MENU]: document.getElementById('modal-menu'),
    [GAME_STATES.PAUSED]: document.getElementById('modal-pause'),
    [GAME_STATES.LEVEL_CLEAR]: document.getElementById('modal-level-clear'),
    [GAME_STATES.WIN]: document.getElementById('modal-win'),
    [GAME_STATES.LOSE]: document.getElementById('modal-lose'),
  };

  // Main menu sub-views
  const menuViews = {
    home: document.getElementById('menu-view-home'),
    levels: document.getElementById('menu-view-levels'),
    instructions: document.getElementById('menu-view-instructions'),
    settings: document.getElementById('menu-view-settings'),
  };
  let activeMenuView = 'home';

  const elMenuBestScore = document.getElementById('menu-best-score');
  const trackCard0 = document.getElementById('track-card-0');
  const trackCard1 = document.getElementById('track-card-1');

  // Settings elements
  const btnSettingSfx = document.getElementById('btn-setting-sfx');
  const inputVolume = document.getElementById('input-volume');
  const labelVolume = document.getElementById('label-volume');
  const btnSettingShake = document.getElementById('btn-setting-shake');
  const elSettingBestVal = document.getElementById('setting-best-val');
  const btnResetBest = document.getElementById('btn-reset-best');
  let resetArmed = false;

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
    volumePct: null,
    shakeEnabled: null,
  };

  let bridgePills = [];

  function bindClick(id, handler) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('click', () => {
        callbacks.onUiClick();
        handler();
      });
    }
  }

  function disarmResetBest() {
    resetArmed = false;
    btnResetBest.textContent = 'Reset Best';
    btnResetBest.classList.remove('armed');
  }

  function setMenuView(viewName) {
    activeMenuView = menuViews[viewName] ? viewName : 'home';
    Object.entries(menuViews).forEach(([name, el]) => {
      el.classList.toggle('hidden', name !== activeMenuView);
    });
    if (activeMenuView !== 'settings') {
      disarmResetBest();
    }
  }

  // HUD bar controls
  btnRestart.addEventListener('click', callbacks.onRestart);
  btnPause.addEventListener('click', callbacks.onTogglePause);
  btnMute.addEventListener('click', callbacks.onToggleMute);
  btnHudMenu.addEventListener('click', () => {
    callbacks.onUiClick();
    callbacks.onReturnMenu();
  });

  // Main menu root navigation
  bindClick('btn-start', () => callbacks.onStartLevel(0));
  bindClick('btn-open-levels', () => setMenuView('levels'));
  bindClick('btn-open-instructions', () => setMenuView('instructions'));
  bindClick('btn-open-settings', () => setMenuView('settings'));

  // Sub-panel back buttons
  bindClick('btn-levels-back', () => setMenuView('home'));
  bindClick('btn-inst-back', () => setMenuView('home'));
  bindClick('btn-inst-play', () => callbacks.onStartLevel(0));
  bindClick('btn-settings-back', () => setMenuView('home'));

  // Level selection cards with live animated canvas preview on hover/focus
  [trackCard0, trackCard1].forEach((card, idx) => {
    if (!card) return;
    const highlight = () => {
      trackCard0.classList.toggle('selected', idx === 0);
      trackCard1.classList.toggle('selected', idx === 1);
      callbacks.onPreviewLevel(idx);
    };
    card.addEventListener('mouseenter', highlight);
    card.addEventListener('focus', highlight);
    card.addEventListener('click', () => {
      callbacks.onUiClick();
      callbacks.onStartLevel(idx);
    });
  });

  // Settings controls
  btnSettingSfx.addEventListener('click', () => {
    callbacks.onToggleMute();
    callbacks.onUiClick();
  });

  inputVolume.addEventListener('input', () => {
    const pct = Number.parseInt(inputVolume.value, 10);
    callbacks.onSetVolume(pct / 100);
  });

  btnSettingShake.addEventListener('click', () => {
    callbacks.onUiClick();
    callbacks.onToggleShake();
  });

  btnResetBest.addEventListener('click', () => {
    callbacks.onUiClick();
    if (!resetArmed) {
      resetArmed = true;
      btnResetBest.textContent = 'Confirm Reset?';
      btnResetBest.classList.add('armed');
      return;
    }
    callbacks.onResetBest();
    disarmResetBest();
  });

  // Pause / Clear / Win / Lose buttons (including Exit to Main Menu on every modal)
  bindClick('btn-resume', callbacks.onTogglePause);
  bindClick('btn-pause-restart', callbacks.onRestart);
  bindClick('btn-pause-menu', callbacks.onReturnMenu);

  bindClick('btn-next-level', callbacks.onNextLevel);
  bindClick('btn-clear-replay', callbacks.onRestart);
  bindClick('btn-clear-menu', callbacks.onReturnMenu);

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

  function updateSettingsUI(isMuted, volume, shakeEnabled) {
    if (cache.muted !== isMuted) {
      cache.muted = isMuted;
      elMuteIcon.textContent = isMuted ? 'MUTE' : 'SFX';
      btnMute.classList.toggle('muted', isMuted);
      btnSettingSfx.textContent = isMuted ? 'OFF' : 'ON';
      btnSettingSfx.classList.toggle('on', !isMuted);
      btnSettingSfx.setAttribute('aria-pressed', String(!isMuted));
    }

    const volPct = Math.round(volume * 100);
    if (cache.volumePct !== volPct) {
      cache.volumePct = volPct;
      inputVolume.value = String(volPct);
      labelVolume.textContent = `${volPct}%`;
    }

    if (cache.shakeEnabled !== shakeEnabled) {
      cache.shakeEnabled = shakeEnabled;
      btnSettingShake.textContent = shakeEnabled ? 'ON' : 'OFF';
      btnSettingShake.classList.toggle('on', shakeEnabled);
      btnSettingShake.setAttribute('aria-pressed', String(shakeEnabled));
    }
  }

  function update({ state, level, isMuted, volume, shakeEnabled }) {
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
      elMenuBestScore.textContent = bestText;
      elSettingBestVal.textContent = bestText;
    }

    updateSettingsUI(isMuted, volume, shakeEnabled);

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

    // Modal & mode visibility
    if (cache.mode !== state.mode) {
      cache.mode = state.mode;
      appShell.setAttribute('data-mode', state.mode);
      const showOverlay = state.mode !== GAME_STATES.PLAYING;
      overlayRoot.classList.toggle('overlay-hidden', !showOverlay);

      Object.values(modals).forEach((m) => m.classList.add('hidden'));
      const activeModal = modals[state.mode];
      if (activeModal) activeModal.classList.remove('hidden');

      if (state.mode === GAME_STATES.MENU) {
        setMenuView('home');
      } else if (state.mode === GAME_STATES.LEVEL_CLEAR) {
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

  return {
    update,
    getActiveMenuView: () => activeMenuView,
    setMenuView,
  };
}
