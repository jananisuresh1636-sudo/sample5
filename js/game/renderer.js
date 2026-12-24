import { COLORS, GAME_CONFIG } from '../config.js';
import { BRIDGE_STATES } from '../entities/bridge.js';
import { rectContainsPoint } from '../engine/collision.js';

/**
 * Layered 2D HTML5 Canvas renderer for Bridge Racer.
 * Handles background atmosphere, platforms, bridges & telegraphing, collectibles,
 * patrol hazards, procedural animated player sprite, particles, popups & shake.
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  const popups = [];
  const MAX_PARTICLES = 160;
  let shakeIntensity = 0;
  let ambientTime = 0;

  // Deterministic skyline silhouettes (far and near)
  const farSkyline = [
    { x: 0, w: 92, h: 175 },
    { x: 96, w: 68, h: 245 },
    { x: 170, w: 120, h: 150 },
    { x: 300, w: 78, h: 290 },
    { x: 386, w: 112, h: 210 },
    { x: 506, w: 86, h: 265 },
    { x: 602, w: 132, h: 170 },
    { x: 742, w: 72, h: 310 },
    { x: 822, w: 116, h: 225 },
    { x: 948, w: 90, h: 255 },
    { x: 1046, w: 124, h: 185 },
    { x: 1178, w: 104, h: 270 },
  ];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME_CONFIG.LOGICAL_WIDTH * dpr;
    canvas.height = GAME_CONFIG.LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addShake(amount) {
    shakeIntensity = Math.max(shakeIntensity, amount);
  }

  function spawnParticles(x, y, count, options = {}) {
    const {
      color = COLORS.bridgeActive,
      speedMin = 40,
      speedMax = 160,
      sizeMin = 2,
      sizeMax = 5,
      lifeMin = 0.25,
      lifeMax = 0.55,
      gravity = 360,
      spread = Math.PI * 2,
      angleOffset = -Math.PI / 2,
    } = options;

    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) particles.shift();
      const angle = angleOffset + (Math.random() - 0.5) * spread;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        life: lifeMin + Math.random() * (lifeMax - lifeMin),
        maxLife: lifeMax,
        color,
        gravity,
      });
    }
  }

  function spawnPopup(x, y, text, color = '#ffe37a') {
    popups.push({
      x,
      y,
      text,
      color,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  function clearEffects() {
    particles.length = 0;
    popups.length = 0;
    shakeIntensity = 0;
  }

  function updateEffects(dt) {
    ambientTime += dt;
    if (shakeIntensity > 0) {
      shakeIntensity = Math.max(0, shakeIntensity - dt * 28);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.life -= dt;
      if (pop.life <= 0) {
        popups.splice(i, 1);
        continue;
      }
      pop.y -= 44 * dt;
    }
  }

  function drawBackground(levelIndex) {
    const W = GAME_CONFIG.LOGICAL_WIDTH;
    const H = GAME_CONFIG.LOGICAL_HEIGHT;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    if (levelIndex === 1) {
      // Warmer industrial dusk for Level 2 (Foundry)
      skyGrad.addColorStop(0, '#140f26');
      skyGrad.addColorStop(0.55, '#1f1c3d');
      skyGrad.addColorStop(1, '#2b1e39');
    } else {
      // Cool twilight skyline for Level 1 (Skyway)
      skyGrad.addColorStop(0, COLORS.skyTop);
      skyGrad.addColorStop(0.55, COLORS.skyMid);
      skyGrad.addColorStop(1, COLORS.skyBottom);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Distant radial glow
    const glow = ctx.createRadialGradient(W * 0.5, 190, 40, W * 0.5, 220, 560);
    glow.addColorStop(0, levelIndex === 1 ? 'rgba(255, 130, 82, 0.14)' : 'rgba(34, 230, 214, 0.12)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Faint architectural grid
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 64) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = 0; y <= H; y += 64) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    // Skyline silhouettes
    ctx.fillStyle = levelIndex === 1 ? '#121024' : COLORS.skylineFar;
    for (const b of farSkyline) {
      ctx.fillRect(b.x, H - b.h - 45, b.w, b.h + 45);
      // Tiny window dots
      ctx.fillStyle = levelIndex === 1 ? 'rgba(255, 178, 92, 0.12)' : 'rgba(130, 210, 255, 0.1)';
      for (let wy = H - b.h - 28; wy < H - 110; wy += 24) {
        for (let wx = b.x + 12; wx < b.x + b.w - 14; wx += 18) {
          if ((wx + wy) % 3 !== 0) {
            ctx.fillRect(wx, wy, 5, 8);
          }
        }
      }
      ctx.fillStyle = levelIndex === 1 ? '#121024' : COLORS.skylineFar;
    }

    // Bottom abyss energy trench
    const trenchGrad = ctx.createLinearGradient(0, H - 72, 0, H);
    trenchGrad.addColorStop(0, 'rgba(255, 65, 98, 0)');
    trenchGrad.addColorStop(1, 'rgba(255, 65, 98, 0.34)');
    ctx.fillStyle = trenchGrad;
    ctx.fillRect(0, H - 72, W, 72);

    ctx.strokeStyle = 'rgba(255, 90, 118, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H - 4);
    ctx.lineTo(W, H - 4);
    ctx.stroke();
  }

  function drawPlatforms(level) {
    for (const p of level.platforms) {
      if (p.oneWay) {
        // Slim floating jump step
        ctx.fillStyle = COLORS.oneWayBody;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        ctx.fillStyle = COLORS.oneWayTop;
        ctx.fillRect(p.x, p.y, p.w, 5);

        ctx.strokeStyle = 'rgba(110, 210, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);

        // Directional chevron dashes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        for (let dx = p.x + 14; dx < p.x + p.w - 18; dx += 26) {
          ctx.fillRect(dx, p.y + 10, 10, 3);
        }
      } else {
        // Solid industrial deck
        const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
        grad.addColorStop(0, COLORS.platformBody);
        grad.addColorStop(1, COLORS.platformDark);
        ctx.fillStyle = grad;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Bevel top surface
        ctx.fillStyle = COLORS.platformTop;
        ctx.fillRect(p.x, p.y, p.w, 10);
        ctx.fillStyle = COLORS.platformTrim;
        ctx.fillRect(p.x, p.y, p.w, 3);

        // Subtle panel seams
        ctx.strokeStyle = 'rgba(155, 198, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let sx = p.x + 48; sx < p.x + p.w - 10; sx += 48) {
          ctx.moveTo(sx, p.y + 10);
          ctx.lineTo(sx, p.y + Math.min(p.h, 48));
        }
        ctx.stroke();

        // Outer stroke
        ctx.strokeStyle = 'rgba(130, 182, 255, 0.25)';
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);

        // Optional START / FINISH stencil label
        if (p.label) {
          ctx.save();
          ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
          ctx.fillStyle = p.label === 'FINISH' ? 'rgba(62, 242, 168, 0.65)' : 'rgba(130, 200, 255, 0.55)';
          ctx.fillText(p.label, p.x + 14, p.y + 24);
          ctx.restore();
        }
      }
    }
  }

  function drawFinishGate(gate) {
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 5);

    // Outer glow aura
    const aura = ctx.createRadialGradient(
      gate.x + gate.w / 2,
      gate.y + gate.h / 2,
      10,
      gate.x + gate.w / 2,
      gate.y + gate.h / 2,
      68
    );
    aura.addColorStop(0, `rgba(62, 242, 168, ${0.32 + pulse * 0.16})`);
    aura.addColorStop(1, 'rgba(62, 242, 168, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(gate.x - 40, gate.y - 30, gate.w + 80, gate.h + 50);

    // Side pillars
    ctx.fillStyle = '#25395a';
    ctx.fillRect(gate.x, gate.y, 10, gate.h);
    ctx.fillRect(gate.x + gate.w - 10, gate.y, 10, gate.h);

    // Arch header
    ctx.fillStyle = '#3ef2a8';
    ctx.fillRect(gate.x - 4, gate.y - 8, gate.w + 8, 12);

    // Checkered inner banner
    const cell = 10;
    const innerX = gate.x + 10;
    const innerY = gate.y + 4;
    const cols = Math.floor((gate.w - 20) / cell);
    const rows = Math.floor((gate.h - 4) / cell);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(245, 251, 255, 0.85)' : 'rgba(18, 32, 56, 0.6)';
        ctx.fillRect(innerX + c * cell, innerY + r * cell, cell, cell);
      }
    }

    // Small flag label
    ctx.save();
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dfffee';
    ctx.fillText('FINISH', gate.x + gate.w / 2, gate.y - 14);
    ctx.restore();
  }

  function drawBridges(level, player) {
    const pCenter = player.getCenter();

    for (const b of level.bridges) {
      const tz = b.triggerZone;
      const tzCenterX = tz.x + tz.w / 2;
      const tzCenterY = tz.y + tz.h / 2;
      const bridgeCenterX = b.x + b.w / 2;
      const bridgeCenterY = b.y + b.h / 2;
      const playerOnPad = rectContainsPoint(tz, pCenter.x, player.y + player.h, 16);

      // Tether line from trigger pad to bridge anchor
      const tetherAlpha =
        playerOnPad || b.state === BRIDGE_STATES.ACTIVE || b.state === BRIDGE_STATES.WARNING
          ? 0.72
          : 0.24;
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = playerOnPad ? 2.5 : 1.5;
      ctx.strokeStyle =
        b.state === BRIDGE_STATES.WARNING
          ? `rgba(255, 186, 66, ${tetherAlpha})`
          : `rgba(34, 230, 214, ${tetherAlpha})`;
      ctx.beginPath();
      ctx.moveTo(tzCenterX, tzCenterY + 6);
      ctx.quadraticCurveTo(
        (tzCenterX + bridgeCenterX) / 2,
        b.y + 42,
        b.deployDir === 1 ? b.x + 8 : b.x + b.w - 8,
        b.y + b.h / 2
      );
      ctx.stroke();
      ctx.restore();

      // Anchor pylons on both sides of the gap
      const pylonColor =
        b.state === BRIDGE_STATES.WARNING
          ? COLORS.bridgeWarning
          : b.state === BRIDGE_STATES.COOLDOWN || b.state === BRIDGE_STATES.COLLAPSING
          ? COLORS.bridgeDanger
          : COLORS.bridgeActive;

      ctx.fillStyle = '#25395b';
      ctx.fillRect(b.x - 4, b.y - 4, 8, b.h + 12);
      ctx.fillRect(b.x + b.w - 4, b.y - 4, 8, b.h + 12);
      ctx.fillStyle = pylonColor;
      ctx.fillRect(b.x - 2, b.y - 2, 4, 10);
      ctx.fillRect(b.x + b.w - 2, b.y - 2, 4, 10);

      // Trigger pad on platform
      const padReady = b.state === BRIDGE_STATES.INACTIVE;
      ctx.fillStyle = padReady
        ? playerOnPad
          ? '#2ef5e4'
          : 'rgba(34, 230, 214, 0.72)'
        : b.state === BRIDGE_STATES.COOLDOWN
        ? 'rgba(255, 85, 107, 0.5)'
        : 'rgba(255, 186, 66, 0.65)';
      ctx.fillRect(tz.x, tz.y + 6, tz.w, 8);

      // Floating key hint badge above pad
      ctx.save();
      const badgeY = tz.y - 16 + (playerOnPad ? Math.sin(ambientTime * 9) * 2.5 : 0);
      ctx.fillStyle = padReady
        ? playerOnPad
          ? 'rgba(34, 230, 214, 0.96)'
          : 'rgba(13, 28, 52, 0.88)'
        : 'rgba(22, 24, 38, 0.85)';
      ctx.strokeStyle = padReady ? COLORS.bridgeActive : 'rgba(255, 120, 140, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tzCenterX - 23, badgeY - 12, 46, 20, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = padReady && playerOnPad ? '#072228' : '#e6f6ff';
      ctx.fillText(padReady ? `E / ${b.keyHint}` : b.state === BRIDGE_STATES.COOLDOWN ? 'WAIT' : 'ON', tzCenterX, badgeY - 2);
      ctx.restore();

      // Bridge gap hologram outline when inactive or cooling down
      if (b.state === BRIDGE_STATES.INACTIVE || b.state === BRIDGE_STATES.COOLDOWN) {
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 2;
        ctx.strokeStyle =
          b.state === BRIDGE_STATES.COOLDOWN ? 'rgba(255, 100, 125, 0.3)' : COLORS.bridgeGhost;
        ctx.strokeRect(b.x + 2, b.y + 1, b.w - 4, b.h - 2);
        ctx.restore();

        // Centered gap hint label
        ctx.save();
        ctx.font = '800 12px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle =
          b.state === BRIDGE_STATES.COOLDOWN ? 'rgba(255, 140, 158, 0.65)' : 'rgba(130, 240, 232, 0.5)';
        ctx.fillText(
          b.state === BRIDGE_STATES.COOLDOWN ? 'RECHARGING' : `[${b.keyHint}] BRIDGE`,
          bridgeCenterX,
          bridgeCenterY + 4
        );
        ctx.restore();

        if (b.state === BRIDGE_STATES.COOLDOWN) {
          // Recharge bar
          const ratio = b.getRemainingRatio();
          ctx.fillStyle = 'rgba(255, 85, 107, 0.25)';
          ctx.fillRect(b.x + 12, b.y + b.h + 6, b.w - 24, 4);
          ctx.fillStyle = COLORS.bridgeCooldown;
          ctx.fillRect(b.x + 12, b.y + b.h + 6, (b.w - 24) * ratio, 4);
        }
        continue;
      }

      // Active / Deploying / Warning / Collapsing deck
      const progress = b.getDeployProgress();
      const spanW = b.w * progress;
      const drawX = b.deployDir === 1 ? b.x : b.x + (b.w - spanW);

      let flickerAlpha = 1;
      let mainColor = COLORS.bridgeActive;
      let darkColor = COLORS.bridgeActiveDark;
      let dropOffset = 0;

      if (b.state === BRIDGE_STATES.WARNING) {
        const flash = Math.sin(ambientTime * 30) > 0;
        mainColor = flash ? COLORS.bridgeWarning : COLORS.bridgeDanger;
        darkColor = flash ? '#9e6210' : '#8e1b2d';
        flickerAlpha = flash ? 1 : 0.72;
      } else if (b.state === BRIDGE_STATES.COLLAPSING) {
        mainColor = COLORS.bridgeDanger;
        darkColor = '#661423';
        flickerAlpha = Math.max(0, progress);
        dropOffset = (1 - progress) * 26;
      }

      ctx.save();
      ctx.globalAlpha = flickerAlpha;

      // Soft underglow
      ctx.shadowColor = mainColor;
      ctx.shadowBlur = b.state === BRIDGE_STATES.WARNING ? 18 : 14;

      // Bridge slab
      const grad = ctx.createLinearGradient(0, b.y + dropOffset, 0, b.y + b.h + dropOffset);
      grad.addColorStop(0, '#eafffd');
      grad.addColorStop(0.26, mainColor);
      grad.addColorStop(1, darkColor);
      ctx.fillStyle = grad;
      ctx.fillRect(drawX, b.y + dropOffset, spanW, b.h);

      ctx.shadowBlur = 0;

      // Scrolling chevron segments along deck
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      const step = 28;
      const scroll = ((ambientTime * 55 * b.deployDir) % step + step) % step;
      for (let cx = drawX + scroll; cx < drawX + spanW - 10; cx += step) {
        ctx.fillRect(cx, b.y + 5 + dropOffset, 10, 6);
      }

      ctx.restore();

      // Remaining duration countdown bar under active/warning bridge
      if (b.state === BRIDGE_STATES.ACTIVE || b.state === BRIDGE_STATES.WARNING) {
        const ratio = b.getRemainingRatio();
        const barW = b.w - 16;
        const barX = b.x + 8;
        const barY = b.y + b.h + 6;
        ctx.fillStyle = 'rgba(8, 16, 32, 0.75)';
        ctx.fillRect(barX, barY, barW, 5);
        ctx.fillStyle =
          b.state === BRIDGE_STATES.WARNING
            ? ratio < 0.16
              ? COLORS.bridgeDanger
              : COLORS.bridgeWarning
            : COLORS.bridgeActive;
        ctx.fillRect(barX, barY, barW * ratio, 5);
      }
    }
  }

  function drawCollectibles(level) {
    for (const c of level.collectibles) {
      if (c.collected) continue;
      const pulse = 0.5 + 0.5 * Math.sin(c.phase * 1.4);

      ctx.save();
      ctx.translate(c.x, c.y);

      // Soft halo
      ctx.fillStyle = c.bonus
        ? `rgba(61, 245, 230, ${0.18 + pulse * 0.14})`
        : `rgba(255, 216, 79, ${0.18 + pulse * 0.12})`;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius + 7, 0, Math.PI * 2);
      ctx.fill();

      // Diamond / orb core
      ctx.fillStyle = c.bonus ? COLORS.coinBonus : COLORS.coin;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      if (c.bonus) {
        ctx.beginPath();
        ctx.moveTo(0, -c.radius);
        ctx.lineTo(c.radius * 0.85, 0);
        ctx.lineTo(0, c.radius);
        ctx.lineTo(-c.radius * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function drawHazards(level) {
    for (const h of level.hazards) {
      // Draw patrol rail so timing is unmistakable
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 92, 118, 0.28)';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      if (h.axis === 'x') {
        ctx.moveTo(h.minX, h.y);
        ctx.lineTo(h.maxX, h.y);
      } else {
        ctx.moveTo(h.x, h.minY);
        ctx.lineTo(h.x, h.maxY);
      }
      ctx.stroke();
      ctx.restore();

      // Rail endpoint caps
      ctx.fillStyle = 'rgba(255, 92, 118, 0.5)';
      if (h.axis === 'x') {
        ctx.fillRect(h.minX - 3, h.y - 6, 6, 12);
        ctx.fillRect(h.maxX - 3, h.y - 6, 6, 12);
      } else {
        ctx.fillRect(h.x - 6, h.minY - 3, 12, 6);
        ctx.fillRect(h.x - 6, h.maxY - 3, 12, 6);
      }

      // Drone body
      const pulse = 0.5 + 0.5 * Math.sin(h.pulsePhase);
      ctx.save();
      ctx.translate(h.x, h.y);

      // Danger aura
      ctx.fillStyle = `rgba(255, 71, 101, ${0.24 + pulse * 0.16})`;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius + 9, 0, Math.PI * 2);
      ctx.fill();

      // Spinning outer spikes
      ctx.rotate(ambientTime * 3.8);
      ctx.fillStyle = '#2d1729';
      ctx.strokeStyle = COLORS.hazard;
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(-4, -h.radius + 2);
        ctx.lineTo(0, -h.radius - 6);
        ctx.lineTo(4, -h.radius + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Core orb
      ctx.beginPath();
      ctx.arc(0, 0, h.radius - 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff0f3';
      ctx.beginPath();
      ctx.arc(0, 0, 5 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPlayer(player) {
    // Motion ribbon afterimage
    for (const t of player.trail) {
      const a = (t.life / t.maxLife) * 0.22;
      ctx.fillStyle = `rgba(255, 130, 88, ${a})`;
      ctx.beginPath();
      ctx.roundRect(t.x - 10, t.y - 16, 20, 32, 6);
      ctx.fill();
    }

    const footX = player.x + player.w / 2;
    const footY = player.y + player.h;

    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(player.facing * player.squashX, player.squashY);

    // Slight forward lean while running
    const lean = player.animState === 'run' ? 0.14 : player.animState === 'jump' ? 0.06 : 0;
    ctx.rotate(lean);

    const t = player.animTime * 15;
    const bob =
      player.animState === 'run'
        ? Math.abs(Math.sin(t)) * -3
        : player.animState === 'idle'
        ? Math.sin(ambientTime * 4) * -1.4
        : 0;

    // Grounded contact shadow
    if (player.grounded) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Trailing energy scarf
    const scarfWave = Math.sin(ambientTime * 14) * 3;
    ctx.strokeStyle = COLORS.playerScarf;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -27 + bob);
    ctx.quadraticCurveTo(-14, -25 + scarfWave + bob, -22, -21 - scarfWave * 0.5 + bob);
    ctx.stroke();

    // Animated legs
    let legSwing = 0;
    if (player.animState === 'run') {
      legSwing = Math.sin(t) * 9;
    } else if (player.animState === 'jump') {
      legSwing = 6;
    } else if (player.animState === 'fall') {
      legSwing = -5;
    }

    // Back leg
    ctx.strokeStyle = COLORS.playerSuitDark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-2, -14 + bob);
    ctx.lineTo(-2 - legSwing, -3);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = COLORS.playerSuit;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(2, -14 + bob);
    ctx.lineTo(2 + legSwing, -3);
    ctx.stroke();

    // Torso
    ctx.fillStyle = COLORS.playerSuit;
    ctx.beginPath();
    ctx.roundRect(-9, -30 + bob, 18, 19, 6);
    ctx.fill();

    // Racing stripe
    ctx.fillStyle = '#fff3e8';
    ctx.fillRect(1, -28 + bob, 4, 15);

    // Front arm
    ctx.strokeStyle = '#ff9677';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(2, -25 + bob);
    ctx.lineTo(2 - legSwing * 0.7, -16 + bob);
    ctx.stroke();

    // Aero helmet
    ctx.fillStyle = COLORS.playerHelmet;
    ctx.beginPath();
    ctx.roundRect(-10, -43 + bob, 21, 16, 7);
    ctx.fill();

    // Glowing cyan visor
    ctx.fillStyle = COLORS.playerVisor;
    ctx.beginPath();
    ctx.roundRect(1, -39 + bob, 9, 7, 3);
    ctx.fill();

    // Helmet accent stripe
    ctx.fillStyle = COLORS.playerSuit;
    ctx.fillRect(-8, -43 + bob, 10, 3);

    ctx.restore();
  }

  function drawParticlesAndPopups() {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const pop of popups) {
      const alpha = Math.max(0, pop.life / pop.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#071122';
      ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function render({ level, player }) {
    ctx.save();

    if (shakeIntensity > 0.2) {
      const sx = (Math.random() - 0.5) * shakeIntensity;
      const sy = (Math.random() - 0.5) * shakeIntensity;
      ctx.translate(sx, sy);
    }

    drawBackground(level.index);
    drawPlatforms(level);
    drawFinishGate(level.finishGate);
    drawBridges(level, player);
    drawCollectibles(level);
    drawHazards(level);
    drawPlayer(player);
    drawParticlesAndPopups();

    ctx.restore();
  }

  resize();

  return {
    resize,
    render,
    addShake,
    spawnParticles,
    spawnPopup,
    clearEffects,
    updateEffects,
  };
}
