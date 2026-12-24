import { COLORS, GAME_CONFIG, GAME_STATES, PLAYER_CONFIG, SCORE_CONFIG } from './config.js';
import { createGameLoop } from './engine/loop.js';
import { createInputController } from './engine/input.js';
import { createAudioEngine } from './engine/audio.js';
import {
  aabbOverlap,
  checkGapFall,
  getPlayerHurtbox,
  rectCircleOverlap,
  rectContainsPoint,
  resolveWorldCollisions,
  WATER_HAZARD_Y,
} from './engine/collision.js';
import { createPlayer } from './entities/player.js';
import { BRIDGE_STATES } from './entities/bridge.js';
import { loadLevel } from './levels/levelManager.js';
import { LEVEL_COUNT } from './levels/levelData.js';
import { createGameState } from './game/gameState.js';
import { createRenderer } from './game/renderer.js';
import { createHud } from './ui/hud.js';

/**
 * Bridge Racer main bootstrapper and game orchestrator.
 */
const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const input = createInputController();
const audio = createAudioEngine();
const state = createGameState();

let level = loadLevel(0);
const player = createPlayer(level.spawn);
let bridgeTriggerBuffer = 0;
let bufferedBridgeSlot = null;
let menuDemoTimer = 0.8;

function loadShakePref() {
  try {
    return window.localStorage.getItem(GAME_CONFIG.STORAGE_KEY_SHAKE) !== '0';
  } catch {
    return true;
  }
}

function saveShakePref(enabled) {
  try {
    window.localStorage.setItem(GAME_CONFIG.STORAGE_KEY_SHAKE, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

let shakeEnabled = loadShakePref();
renderer.setShakeEnabled(shakeEnabled);

const LOSE_HINTS = {
  'MISSED THE GAP!': 'Trigger the temporary bridge (E / 1-4 / Click) before leaping across.',
  'BRIDGE COLLAPSED!': 'Sprint across before the amber flicker turns red.',
  'HIT SECURITY DRONE!': 'Time your jump over or sprint beneath patrol drones.',
  "TIME'S UP!": 'Keep moving and chain bridges smoothly to beat the clock.',
};

function loadAndResetLevel(index, modeFn) {
  level = loadLevel(index);
  player.reset(level.spawn);
  bridgeTriggerBuffer = 0;
  bufferedBridgeSlot = null;
  renderer.clearEffects();
  modeFn(level);
  syncHud();
}

function startLevel(index) {
  audio.unlock();
  loadAndResetLevel(index, (lvl) => state.startNewRun(lvl.index, lvl.timeLimit));
}

function nextLevel() {
  audio.unlock();
  const targetIndex = level.index + 1;
  if (targetIndex < LEVEL_COUNT) {
    loadAndResetLevel(targetIndex, (lvl) => state.startLevel(lvl.index, lvl.timeLimit, true));
  } else {
    startLevel(0);
  }
}

function restartLevel() {
  audio.unlock();
  if (state.mode === GAME_STATES.WIN) {
    startLevel(0);
    return;
  }
  loadAndResetLevel(level.index, (lvl) => state.restartCurrentLevel(lvl.timeLimit));
}

function togglePause() {
  if (state.mode === GAME_STATES.PLAYING) {
    state.setMode(GAME_STATES.PAUSED, 0);
  } else if (state.mode === GAME_STATES.PAUSED) {
    state.setMode(GAME_STATES.PLAYING, 0);
  }
  syncHud();
}

function returnToMenu() {
  loadAndResetLevel(0, (lvl) => {
    state.timeRemaining = lvl.timeLimit;
    state.setMode(GAME_STATES.MENU, 0);
  });
}

function triggerLose(reason) {
  if (state.mode !== GAME_STATES.PLAYING) return;
  const center = player.getCenter();
  state.loseReason = reason;
  state.loseHint = LOSE_HINTS[reason] || 'Press R to try again.';
  state.setMode(GAME_STATES.LOSE, GAME_CONFIG.MODAL_INPUT_LOCKOUT);
  renderer.addShake(11);
  renderer.spawnParticles(center.x, Math.min(center.y, GAME_CONFIG.LOGICAL_HEIGHT - 12), 26, {
    color: COLORS.hazard,
    speedMin: 60,
    speedMax: 240,
    sizeMax: 6,
  });
  audio.playLose();
  syncHud();
}

function triggerBridge(bridge, playBusyFeedback = false) {
  if (!bridge) return false;
  if (!bridge.tryActivate()) {
    if (playBusyFeedback && bridge.state === BRIDGE_STATES.COOLDOWN) {
      audio.playBridgeBusy();
    }
    return false;
  }

  audio.playBridgeDeploy();
  // Emit hard-light deployment sparks along the bridge span
  for (let i = 0; i < 3; i++) {
    const px = bridge.x + (bridge.w * (i + 0.5)) / 3;
    renderer.spawnParticles(px, bridge.y + bridge.h / 2, 6, {
      color: COLORS.bridgeActive,
      speedMin: 35,
      speedMax: 145,
      gravity: 120,
      spread: Math.PI,
      angleOffset: -Math.PI / 2,
    });
  }
  return true;
}

function tryTriggerNearestBridge() {
  const pCenter = player.getCenter();
  const feetY = player.y + player.h;

  // Priority 1: bridge whose trigger zone the player is standing on
  for (const b of level.bridges) {
    if (b.state !== BRIDGE_STATES.INACTIVE) continue;
    if (rectContainsPoint(b.triggerZone, pCenter.x, feetY, 24)) {
      return triggerBridge(b);
    }
  }

  // Priority 2: closest inactive bridge ahead in the direction the player faces
  let bestAhead = null;
  let bestAheadDist = 460;
  let bestAny = null;
  let bestAnyDist = Math.max(PLAYER_CONFIG.BRIDGE_TRIGGER_RANGE, 360);

  for (const b of level.bridges) {
    if (b.state !== BRIDGE_STATES.INACTIVE) continue;
    const bx = b.x + b.w / 2;
    const dx = bx - pCenter.x;
    const dist = Math.hypot(dx, pCenter.y - b.y);
    const sameLevel = Math.abs(pCenter.y - b.y) < 150;

    if (sameLevel && Math.sign(dx) === player.facing && dist < bestAheadDist) {
      bestAheadDist = dist;
      bestAhead = b;
    }
    if (dist < bestAnyDist) {
      bestAnyDist = dist;
      bestAny = b;
    }
  }

  return triggerBridge(bestAhead || bestAny);
}

const hud = createHud({
  onStartLevel: startLevel,
  onNextLevel: nextLevel,
  onRestart: restartLevel,
  onTogglePause: togglePause,
  onToggleMute: () => {
    audio.toggleMute();
    syncHud();
  },
  onSetVolume: (vol) => {
    audio.setVolume(vol);
    syncHud();
  },
  onToggleShake: () => {
    shakeEnabled = !shakeEnabled;
    saveShakePref(shakeEnabled);
    renderer.setShakeEnabled(shakeEnabled);
    syncHud();
  },
  onResetBest: () => {
    state.resetBestScore();
    syncHud();
  },
  onPreviewLevel: (idx) => {
    if (state.mode !== GAME_STATES.MENU || level.index === idx) return;
    loadAndResetLevel(idx, (lvl) => {
      state.timeRemaining = lvl.timeLimit;
      menuDemoTimer = 0.6;
    });
  },
  onUiClick: () => {
    audio.unlock();
    audio.playUiClick();
  },
  onReturnMenu: returnToMenu,
});

function syncHud() {
  hud.update({
    state,
    level,
    isMuted: audio.isMuted(),
    volume: audio.getVolume(),
    shakeEnabled,
  });
}

// Canvas click activates clicked bridge gap or trigger pad
input.bindCanvasClick(canvas, (lx, ly) => {
  audio.unlock();
  if (state.mode !== GAME_STATES.PLAYING) return;
  for (const b of level.bridges) {
    if (
      rectContainsPoint(b.getClickBounds(), lx, ly, 12) ||
      rectContainsPoint(b.triggerZone, lx, ly, 24)
    ) {
      triggerBridge(b, true);
      break;
    }
  }
});

window.addEventListener('resize', () => renderer.resize());

function handleGlobalActions() {
  if (input.consume('mute')) {
    audio.toggleMute();
  }

  if (input.consume('pause')) {
    if (state.mode === GAME_STATES.MENU && hud.getActiveMenuView() !== 'home') {
      audio.playUiClick();
      hud.setMenuView('home');
    } else if (state.mode === GAME_STATES.PLAYING || state.mode === GAME_STATES.PAUSED) {
      togglePause();
    }
  }

  if (input.consume('restart')) {
    if (state.mode !== GAME_STATES.MENU) {
      restartLevel();
    }
  }

  if (input.consume('confirm') && state.modalLockout <= 0) {
    if (state.mode === GAME_STATES.MENU && hud.getActiveMenuView() === 'home') {
      startLevel(0);
    } else if (state.mode === GAME_STATES.LEVEL_CLEAR) {
      nextLevel();
    } else if (state.mode === GAME_STATES.WIN) {
      startLevel(0);
    } else if (state.mode === GAME_STATES.LOSE) {
      restartLevel();
    }
  }
}

function update(dt) {
  state.tickTimers(dt);
  renderer.updateEffects(dt);
  handleGlobalActions();

  if (state.mode === GAME_STATES.MENU) {
    // Living attract-mode background with animated orbs, drones, scarf & demo bridge cycle
    player.animTime += dt;
    player.updateScarf(dt);
    for (const c of level.collectibles) c.update(dt);
    for (const h of level.hazards) h.update(dt);
    for (const b of level.bridges) b.update(dt);
    menuDemoTimer -= dt;
    if (menuDemoTimer <= 0) {
      const demoBridge = level.bridges[0];
      if (demoBridge && demoBridge.state === BRIDGE_STATES.INACTIVE) {
        demoBridge.tryActivate();
      }
      menuDemoTimer = 4.6;
    }
    input.clearFrameActions();
    syncHud();
    return;
  }

  if (state.mode !== GAME_STATES.PLAYING) {
    input.clearFrameActions();
    syncHud();
    return;
  }

  // Time out check
  if (state.timeRemaining <= 0) {
    triggerLose("TIME'S UP!");
    input.clearFrameActions();
    return;
  }

  // Bridge trigger hotkeys with short responsiveness buffer (0.18s)
  if (bridgeTriggerBuffer > 0) {
    bridgeTriggerBuffer = Math.max(0, bridgeTriggerBuffer - dt);
  }
  if (input.consume('triggerBridge')) {
    if (!tryTriggerNearestBridge()) {
      bridgeTriggerBuffer = 0.18;
      bufferedBridgeSlot = null;
    } else {
      bridgeTriggerBuffer = 0;
    }
  }
  for (let i = 0; i < level.bridges.length; i++) {
    if (input.consume(`bridge${i + 1}`)) {
      if (!triggerBridge(level.bridges[i], true)) {
        // Buffer slot activation briefly in case cooldown is just about to finish
        if (level.bridges[i].state === BRIDGE_STATES.COOLDOWN) {
          bridgeTriggerBuffer = 0.18;
          bufferedBridgeSlot = i;
        }
      } else {
        bridgeTriggerBuffer = 0;
        bufferedBridgeSlot = null;
      }
    }
  }
  // Retry buffered bridge press smoothly once ready
  if (bridgeTriggerBuffer > 0) {
    if (bufferedBridgeSlot !== null) {
      const target = level.bridges[bufferedBridgeSlot];
      if (target && target.state === BRIDGE_STATES.INACTIVE) {
        triggerBridge(target);
        bridgeTriggerBuffer = 0;
        bufferedBridgeSlot = null;
      }
    } else if (tryTriggerNearestBridge()) {
      bridgeTriggerBuffer = 0;
    }
  }

  // Update bridges and collect active collision surfaces
  const prevStandingBridgeId = player.standingBridgeId;
  const activeBridgeRects = [];
  for (const b of level.bridges) {
    const event = b.update(dt);
    if (event === 'warningTick') {
      audio.playBridgeWarningTick();
    } else if (event === 'collapsed') {
      audio.playBridgeCollapse();
      renderer.addShake(4.8);
      for (let i = 0; i < 4; i++) {
        const px = b.x + (b.w * (i + 0.5)) / 4;
        renderer.spawnParticles(px, b.y + b.h / 2, 6, {
          color: COLORS.bridgeDanger,
          speedMin: 35,
          speedMax: 155,
          gravity: 540,
        });
      }
      const overBridge =
        player.x + player.w > b.x &&
        player.x < b.x + b.w &&
        player.y + player.h <= b.y + 18 &&
        player.y + player.h >= b.y - 64;
      if (prevStandingBridgeId === b.id || overBridge) {
        if (prevStandingBridgeId === b.id) player.grounded = false;
        player.lastBridgeDropTimer = PLAYER_CONFIG.BRIDGE_DROP_GRACE;
      }
    }

    const rect = b.getCollisionRect();
    if (rect) activeBridgeRects.push(rect);
  }

  // Player physics & movement
  const moveLeft = input.isHeld('left');
  const moveRight = input.isHeld('right');
  const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
  const jumpPressed = input.consume('jump');
  const jumpHeld = input.isHeld('jump');

  const motion = player.updatePhysics(dt, { moveDir, jumpPressed, jumpHeld });
  if (motion.didJump) {
    audio.playJump();
    renderer.spawnParticles(player.x + player.w / 2, player.y + player.h, 8, {
      color: '#bfe8ff',
      speedMin: 30,
      speedMax: 105,
      sizeMax: 3.8,
      lifeMax: 0.3,
      gravity: 160,
      spread: Math.PI * 0.9,
      angleOffset: -Math.PI / 2,
    });
  } else if (motion.skidding && Math.random() < 0.45) {
    renderer.spawnParticles(player.x + player.w / 2 + player.facing * 8, player.y + player.h - 2, 2, {
      color: '#ffe3a8',
      speedMin: 20,
      speedMax: 70,
      sizeMin: 1.5,
      sizeMax: 3,
      lifeMax: 0.24,
      gravity: 100,
      spread: 0.8,
      angleOffset: player.facing === 1 ? -Math.PI * 0.25 : -Math.PI * 0.75,
    });
  } else if (motion.footstep) {
    renderer.spawnParticles(player.x + player.w / 2 - player.facing * 6, player.y + player.h - 1, 2, {
      color: 'rgba(220, 232, 250, 0.85)',
      speedMin: 14,
      speedMax: 44,
      sizeMin: 1.5,
      sizeMax: 2.8,
      lifeMax: 0.2,
      gravity: 90,
      spread: 0.9,
      angleOffset: -Math.PI / 2,
    });
  }

  // Collision resolution against solid platforms, one-way steps, and solid bridges
  const oneWaySurfaces = [...level.oneWayPlatforms, ...activeBridgeRects];
  const collision = resolveWorldCollisions(
    player,
    level.solidPlatforms,
    oneWaySurfaces,
    dt,
    GAME_CONFIG.LOGICAL_WIDTH
  );
  player.standingBridgeId = collision.standingBridgeId;
  player.updateScarf(dt);

  if (collision.landed) {
    player.onLand();
    audio.playLand();
    renderer.spawnParticles(player.x + player.w / 2, player.y + player.h, 5, {
      color: '#b4c9e8',
      speedMin: 20,
      speedMax: 75,
      sizeMax: 3,
      lifeMax: 0.22,
      gravity: 120,
      spread: Math.PI,
      angleOffset: -Math.PI / 2,
    });
  }

  // First-time temporary bridge crossing score bonus
  if (collision.standingBridgeId !== null) {
    const bridge = level.bridges.find((b) => b.id === collision.standingBridgeId);
    if (bridge && !bridge.crossedAwarded) {
      bridge.crossedAwarded = true;
      state.addScore(SCORE_CONFIG.FIRST_BRIDGE_CROSS);
      audio.playBridgeCrossBonus();
      renderer.spawnPopup(
        player.x + player.w / 2,
        player.y - 10,
        `+${SCORE_CONFIG.FIRST_BRIDGE_CROSS} BRIDGE`,
        COLORS.bridgeActive
      );
    }
  }

  // Collectibles update & pickup check
  const pCenter = player.getCenter();
  for (const c of level.collectibles) {
    if (c.collected) continue;
    c.update(dt);
    if (rectCircleOverlap(player, c.x, c.y, c.radius + 4)) {
      c.collected = true;
      const result = state.registerPickup(c.value);
      audio.playPickup(result.comboStep);
      renderer.spawnParticles(c.x, c.y, c.bonus ? 14 : 9, {
        color: c.bonus ? COLORS.coinBonus : COLORS.coin,
        speedMin: 40,
        speedMax: 150,
        gravity: 220,
      });
      const label =
        result.multiplier > 1 ? `+${result.awarded} (${result.multiplier.toFixed(2).replace(/\.00$/, '')}x)` : `+${result.awarded}`;
      renderer.spawnPopup(c.x, c.y - 12, label, c.bonus ? COLORS.coinBonus : COLORS.coin);
    }
  }

  // Patrol hazards update & forgiving hurtbox hit check
  const hurtbox = getPlayerHurtbox(player);
  for (const h of level.hazards) {
    h.update(dt);
    if (rectCircleOverlap(hurtbox, h.x, h.y, h.radius * 0.78)) {
      triggerLose('HIT SECURITY DRONE!');
      input.clearFrameActions();
      return;
    }
  }

  // Uncovered gap / river canyon splash check
  const gapFall = checkGapFall(player, level);
  if (gapFall.fell) {
    renderer.spawnParticles(player.x + player.w / 2, Math.min(WATER_HAZARD_Y, player.y + player.h), 24, {
      color: level.index === 1 ? '#ff9e66' : '#80e8ff',
      speedMin: 60,
      speedMax: 220,
      sizeMin: 2.5,
      sizeMax: 5.5,
      lifeMax: 0.6,
      gravity: 420,
      spread: Math.PI * 0.85,
      angleOffset: -Math.PI / 2,
    });
    const reason =
      player.lastBridgeDropTimer > 0 ||
      (gapFall.gapBridge && gapFall.gapBridge.state === BRIDGE_STATES.COLLAPSING)
        ? 'BRIDGE COLLAPSED!'
        : 'MISSED THE GAP!';
    triggerLose(reason);
    input.clearFrameActions();
    return;
  }

  // Finish gate check
  if (aabbOverlap(player, level.finishGate)) {
    state.awardTimeBonus();
    audio.playLevelClear();
    renderer.spawnParticles(pCenter.x, pCenter.y, 38, {
      color: '#3ef2a8',
      speedMin: 70,
      speedMax: 290,
      sizeMax: 6,
      lifeMax: 0.9,
      gravity: 260,
    });
    if (level.index + 1 < LEVEL_COUNT) {
      state.setMode(GAME_STATES.LEVEL_CLEAR, GAME_CONFIG.MODAL_INPUT_LOCKOUT);
    } else {
      state.setMode(GAME_STATES.WIN, GAME_CONFIG.MODAL_INPUT_LOCKOUT);
    }
    syncHud();
    input.clearFrameActions();
    return;
  }

  input.clearFrameActions();
  syncHud();
}

function render() {
  renderer.render({ level, player });
}

const loop = createGameLoop({
  update,
  render,
  fixedDt: GAME_CONFIG.FIXED_DT,
  maxFrameDt: GAME_CONFIG.MAX_FRAME_DT,
});

syncHud();
loop.start();
