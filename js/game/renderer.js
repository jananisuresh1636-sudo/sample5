import { COLORS, GAME_CONFIG, LEVEL_THEMES } from '../config.js';
import { BRIDGE_STATES } from '../entities/bridge.js';
import { rectContainsPoint } from '../engine/collision.js';

/**
 * Layered 2D HTML5 Canvas renderer for Bridge Racer.
 * Renders vibrant skies, sun & clouds, distant mountain ridges, suspension
 * bridge scenery, city skyline, animated river/canyon valley, asphalt racing
 * roads with rumble curbs & trusses, glowing gaps, grand prix finish gantry,
 * animated bridges, collectibles, patrol drones, player sprite & VFX.
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];
  const popups = [];
  const MAX_PARTICLES = 160;
  let shakeIntensity = 0;
  let shakeEnabled = true;
  let ambientTime = 0;

  // Drifting stylized clouds
  const clouds = [
    { x: 110, y: 112, scale: 1.05, speed: 9 },
    { x: 460, y: 82, scale: 0.85, speed: 6 },
    { x: 760, y: 140, scale: 1.2, speed: 11 },
    { x: 1090, y: 98, scale: 0.9, speed: 7 },
    { x: 290, y: 190, scale: 0.72, speed: 5 },
  ];

  // Atmospheric drifting light motes
  const motes = Array.from({ length: 28 }, (_, i) => ({
    x: (i * 97) % GAME_CONFIG.LOGICAL_WIDTH,
    y: 40 + ((i * 53) % 520),
    r: 1 + (i % 3) * 0.7,
    speedX: 8 + (i % 4) * 5,
    phase: i * 0.9,
  }));

  // Deterministic city / refinery skyline silhouettes
  const skyline = [
    { x: 0, w: 88, h: 165, spire: false },
    { x: 82, w: 58, h: 235, spire: true },
    { x: 138, w: 96, h: 145, spire: false },
    { x: 238, w: 72, h: 210, spire: false },
    { x: 316, w: 66, h: 280, spire: true },
    { x: 380, w: 112, h: 195, spire: false },
    { x: 498, w: 84, h: 255, spire: false },
    { x: 588, w: 120, h: 160, spire: false },
    { x: 716, w: 68, h: 300, spire: true },
    { x: 788, w: 108, h: 218, spire: false },
    { x: 904, w: 82, h: 248, spire: false },
    { x: 992, w: 116, h: 175, spire: false },
    { x: 1114, w: 74, h: 268, spire: true },
    { x: 1192, w: 92, h: 190, spire: false },
  ];

  // Subtle decorative birds gliding across the sky in Level 1
  const birds = [
    { x: 210, y: 155, speed: 22, phase: 0.2 },
    { x: 234, y: 142, speed: 22, phase: 1.1 },
    { x: 640, y: 122, speed: 18, phase: 2.3 },
    { x: 662, y: 132, speed: 18, phase: 3.1 },
  ];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME_CONFIG.LOGICAL_WIDTH * dpr;
    canvas.height = GAME_CONFIG.LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setShakeEnabled(enabled) {
    shakeEnabled = Boolean(enabled);
    if (!shakeEnabled) shakeIntensity = 0;
  }

  function addShake(amount) {
    if (!shakeEnabled) return;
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

  function drawCloud(x, y, scale, topColor, shadeColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    // Underside shadow
    ctx.fillStyle = shadeColor;
    ctx.beginPath();
    ctx.roundRect(-54, -4, 108, 22, 11);
    ctx.fill();

    // Fluffy cloud puffs
    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.arc(-28, 0, 18, 0, Math.PI * 2);
    ctx.arc(0, -10, 26, 0, Math.PI * 2);
    ctx.arc(28, -2, 20, 0, Math.PI * 2);
    ctx.arc(44, 6, 13, 0, Math.PI * 2);
    ctx.arc(-44, 6, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMountainRidge(points, fillStyle, strokeStyle) {
    const H = GAME_CONFIG.LOGICAL_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (const [mx, my] of points) {
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(GAME_CONFIG.LOGICAL_WIDTH, H);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();

    if (strokeStyle) {
      ctx.beginPath();
      points.forEach(([mx, my], i) => {
        if (i === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawSuspensionBackdrop(levelIndex) {
    const H = GAME_CONFIG.LOGICAL_HEIGHT;
    const color = levelIndex === 1 ? 'rgba(62, 34, 68, 0.55)' : 'rgba(26, 56, 94, 0.45)';
    const cableColor = levelIndex === 1 ? 'rgba(255, 168, 112, 0.22)' : 'rgba(205, 240, 255, 0.2)';

    const towerA = 250;
    const towerB = 1030;
    const towerTop = 275;
    const deckY = 472;

    ctx.save();
    // Main suspension cables
    ctx.strokeStyle = cableColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, deckY);
    ctx.quadraticCurveTo(130, towerTop + 175, towerA, towerTop);
    ctx.quadraticCurveTo(640, deckY + 28, towerB, towerTop);
    ctx.quadraticCurveTo(1150, towerTop + 175, 1280, deckY);
    ctx.stroke();

    // Vertical hanger cables
    ctx.lineWidth = 1;
    for (let x = 280; x < 1010; x += 34) {
      const t = (x - towerA) / (towerB - towerA);
      // Match quadratic curve roughly
      const cableY = towerTop + 4 * t * (1 - t) * (deckY - towerTop - 16);
      ctx.beginPath();
      ctx.moveTo(x, cableY);
      ctx.lineTo(x, deckY);
      ctx.stroke();
    }

    // Distant towers
    ctx.fillStyle = color;
    for (const tx of [towerA, towerB]) {
      ctx.fillRect(tx - 10, towerTop, 8, H - towerTop - 60);
      ctx.fillRect(tx + 10, towerTop, 8, H - towerTop - 60);
      ctx.fillRect(tx - 10, towerTop + 16, 28, 7);
      ctx.fillRect(tx - 10, towerTop + 86, 28, 7);
      ctx.fillRect(tx - 12, towerTop + 166, 32, 8);
    }
    ctx.restore();
  }

  function drawSkyAndScenery(levelIndex) {
    const W = GAME_CONFIG.LOGICAL_WIDTH;
    const H = GAME_CONFIG.LOGICAL_HEIGHT;
    const theme = LEVEL_THEMES[levelIndex] || LEVEL_THEMES[0];

    // Multi-stop sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
    for (const [stop, col] of theme.skyStops) {
      skyGrad.addColorStop(stop, col);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle upper-sky star twinkles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 20; i++) {
      const sx = ((i * 173) % W) + 12;
      const sy = 16 + ((i * 47) % 130);
      const tw = 0.4 + 0.6 * Math.sin(ambientTime * 2.2 + i * 1.7);
      ctx.globalAlpha = tw * 0.65;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Radiant sun + soft atmospheric glow
    const sun = theme.sun;
    const sunHalo = ctx.createRadialGradient(sun.x, sun.y, sun.r * 0.4, sun.x, sun.y, sun.r * 4.2);
    sunHalo.addColorStop(0, sun.halo);
    sunHalo.addColorStop(1, 'rgba(255, 210, 140, 0)');
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r * 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = sun.core;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle sun ring highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, sun.r + 10 + Math.sin(ambientTime * 1.5) * 3, 0, Math.PI * 2);
    ctx.stroke();

    // Drifting clouds
    for (const c of clouds) {
      const cx = ((c.x + ambientTime * c.speed) % (W + 220)) - 110;
      drawCloud(cx, c.y, c.scale, theme.cloudColor, theme.cloudShade);
    }

    // Gliding distant birds (Level 1 coastal vibe)
    if (levelIndex === 0) {
      ctx.strokeStyle = 'rgba(18, 42, 74, 0.55)';
      ctx.lineWidth = 1.8;
      for (const bird of birds) {
        const bx = ((bird.x + ambientTime * bird.speed) % (W + 80)) - 40;
        const flap = Math.sin(ambientTime * 6 + bird.phase) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 8, bird.y + flap);
        ctx.quadraticCurveTo(bx - 3, bird.y - 4, bx, bird.y);
        ctx.quadraticCurveTo(bx + 3, bird.y - 4, bx + 8, bird.y + flap);
        ctx.stroke();
      }
    }

    // Far & near mountain ridges
    drawMountainRidge(
      [
        [0, 445], [140, 392], [290, 430], [450, 355], [610, 412],
        [790, 342], [960, 405], [1120, 362], [1280, 418],
      ],
      theme.mountainFar,
      'rgba(255, 232, 200, 0.12)'
    );

    drawMountainRidge(
      [
        [0, 488], [180, 442], [350, 476], [520, 428], [690, 466],
        [870, 435], [1060, 474], [1280, 448],
      ],
      theme.mountainNear,
      null
    );

    // Distant suspension bridge silhouette
    drawSuspensionBackdrop(levelIndex);

    // City / foundry skyline with illuminated windows & blinking roof beacons
    const waterTopY = 638;
    for (let i = 0; i < skyline.length; i++) {
      const b = skyline[i];
      const by = waterTopY - b.h + 26;
      ctx.fillStyle = theme.cityColor;
      ctx.fillRect(b.x, by, b.w, b.h + 20);

      // Rooftop rim highlight
      ctx.fillStyle = levelIndex === 1 ? 'rgba(255, 165, 108, 0.18)' : 'rgba(170, 224, 255, 0.16)';
      ctx.fillRect(b.x, by, b.w, 2);

      // Antenna spire + blinking beacon
      if (b.spire) {
        const ax = b.x + b.w * 0.5;
        ctx.fillStyle = theme.cityColor;
        ctx.fillRect(ax - 1.5, by - 26, 3, 26);
        const blink = 0.4 + 0.6 * Math.sin(ambientTime * 3.5 + i);
        ctx.fillStyle = theme.beaconColor;
        ctx.globalAlpha = blink;
        ctx.beginPath();
        ctx.arc(ax, by - 28, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Lit windows
      ctx.fillStyle = theme.cityWindow;
      for (let wy = by + 16; wy < waterTopY - 20; wy += 18) {
        for (let wx = b.x + 10; wx < b.x + b.w - 14; wx += 14) {
          if ((wx * 3 + wy) % 5 !== 0) {
            ctx.fillRect(wx, wy, 5, 8);
          }
        }
      }
    }

    // Horizon mist band separating background scenery from active raceway
    const mistGrad = ctx.createLinearGradient(0, 440, 0, 645);
    mistGrad.addColorStop(0, 'rgba(255, 220, 180, 0)');
    mistGrad.addColorStop(1, theme.ambientGlow);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 440, W, 205);

    // Floating sunlight / ember motes
    ctx.fillStyle = theme.moteColor;
    for (const m of motes) {
      const mx = (m.x + ambientTime * m.speedX) % W;
      const my = m.y + Math.sin(ambientTime * 1.4 + m.phase) * 10;
      ctx.globalAlpha = 0.25 + 0.35 * Math.sin(ambientTime * 2 + m.phase);
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Animated canyon river / energy valley below all bridge gaps
    const waterGrad = ctx.createLinearGradient(0, waterTopY, 0, H);
    waterGrad.addColorStop(0, theme.waterTop);
    waterGrad.addColorStop(1, theme.waterMid);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, waterTopY, W, H - waterTopY);

    // Sun shimmer reflection on the water
    const reflGrad = ctx.createLinearGradient(sun.x - 140, 0, sun.x + 140, 0);
    reflGrad.addColorStop(0, 'rgba(255, 210, 140, 0)');
    reflGrad.addColorStop(0.5, levelIndex === 1 ? 'rgba(255, 160, 96, 0.28)' : 'rgba(255, 232, 175, 0.28)');
    reflGrad.addColorStop(1, 'rgba(255, 210, 140, 0)');
    ctx.fillStyle = reflGrad;
    ctx.fillRect(sun.x - 140, waterTopY, 280, H - waterTopY);

    // Animated wave ribbons
    ctx.strokeStyle = theme.waterFoam;
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      const wy = waterTopY + 12 + row * 19;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 28) {
        const yOff = Math.sin(x * 0.018 + ambientTime * (1.8 + row * 0.35) + row * 1.4) * 3.5;
        if (x === 0) ctx.moveTo(x, wy + yOff);
        else ctx.lineTo(x, wy + yOff);
      }
      ctx.stroke();
    }

    // Danger glow rim right at the bottom abyss edge
    const dangerGrad = ctx.createLinearGradient(0, H - 28, 0, H);
    dangerGrad.addColorStop(0, 'rgba(255, 70, 98, 0)');
    dangerGrad.addColorStop(1, 'rgba(255, 70, 98, 0.38)');
    ctx.fillStyle = dangerGrad;
    ctx.fillRect(0, H - 28, W, 28);
  }

  function drawCurbStrip(x, y, w, h, colorA, colorB) {
    const segW = 14;
    let toggle = true;
    for (let sx = x; sx < x + w; sx += segW) {
      const width = Math.min(segW, x + w - sx);
      ctx.fillStyle = toggle ? colorA : colorB;
      ctx.fillRect(sx, y, width, h);
      toggle = !toggle;
    }
  }

  function drawPlatforms(level) {
    const theme = LEVEL_THEMES[level.index] || LEVEL_THEMES[0];

    // Draw support piers under upper solid decks for realistic structural grounding
    for (const p of level.platforms) {
      if (!p.oneWay && p.y < 420) {
        const colPositions = [p.x + 28, p.x + p.w - 28];
        if (p.w > 340) colPositions.push(p.x + p.w * 0.5);
        for (const cx of colPositions) {
          ctx.fillStyle = 'rgba(14, 24, 42, 0.52)';
          ctx.fillRect(cx - 10, p.y + p.h, 20, GAME_CONFIG.LOGICAL_HEIGHT - (p.y + p.h));
          ctx.fillStyle = 'rgba(140, 185, 245, 0.14)';
          ctx.fillRect(cx - 10, p.y + p.h, 3, GAME_CONFIG.LOGICAL_HEIGHT - (p.y + p.h));
        }
      }
    }

    for (const p of level.platforms) {
      if (p.oneWay) {
        // Angled underside brackets for sky-ramp feel
        ctx.fillStyle = 'rgba(10, 20, 38, 0.55)';
        ctx.beginPath();
        ctx.moveTo(p.x + 12, p.y + p.h);
        ctx.lineTo(p.x + 26, p.y + p.h + 10);
        ctx.lineTo(p.x + p.w - 26, p.y + p.h + 10);
        ctx.lineTo(p.x + p.w - 12, p.y + p.h);
        ctx.closePath();
        ctx.fill();

        // Main steel catwalk body
        ctx.fillStyle = theme.oneWayBody;
        ctx.beginPath();
        ctx.roundRect(p.x, p.y, p.w, p.h, 4);
        ctx.fill();

        // Glowing top deck edge
        ctx.fillStyle = theme.oneWayTop;
        ctx.fillRect(p.x + 2, p.y, p.w - 4, 5);

        // Subtle racing dashed stripe & upward arrow hint
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        for (let dx = p.x + 16; dx < p.x + p.w - 18; dx += 24) {
          ctx.fillRect(dx, p.y + 10, 12, 3);
        }

        // Up-arrow glyph at center
        ctx.save();
        ctx.fillStyle = theme.oneWayTop;
        ctx.globalAlpha = 0.72;
        const ax = p.x + p.w / 2;
        ctx.beginPath();
        ctx.moveTo(ax, p.y - 8);
        ctx.lineTo(ax - 5, p.y - 2);
        ctx.lineTo(ax + 5, p.y - 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Concrete/steel base girder structure
        const bodyGrad = ctx.createLinearGradient(0, p.y + 18, 0, p.y + p.h);
        bodyGrad.addColorStop(0, theme.deckBody);
        bodyGrad.addColorStop(1, theme.deckDark);
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(p.x, p.y, p.w, p.h);

        // Subtle diagonal truss cross-bracing on tall foundation decks
        if (p.h >= 80) {
          ctx.strokeStyle = 'rgba(130, 175, 235, 0.1)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let tx = p.x; tx < p.x + p.w - 20; tx += 52) {
            const tw = Math.min(52, p.x + p.w - tx);
            ctx.moveTo(tx, p.y + 24);
            ctx.lineTo(tx + tw, p.y + 84);
            ctx.moveTo(tx + tw, p.y + 24);
            ctx.lineTo(tx, p.y + 84);
          }
          ctx.stroke();

          // Horizontal steel girder beam
          ctx.fillStyle = 'rgba(90, 130, 190, 0.14)';
          ctx.fillRect(p.x, p.y + 22, p.w, 6);
          ctx.fillRect(p.x, p.y + 82, p.w, 5);
        } else {
          // Thin upper deck steel belly trim
          ctx.fillStyle = 'rgba(155, 200, 255, 0.16)';
          ctx.fillRect(p.x, p.y + p.h - 4, p.w, 4);
        }

        // Asphalt top road deck
        ctx.fillStyle = theme.roadTop;
        ctx.fillRect(p.x, p.y, p.w, 16);

        // Subtle road shoulder highlight
        ctx.fillStyle = theme.roadEdge;
        ctx.fillRect(p.x, p.y, p.w, 3);

        // Painted racing center dashed lane line
        ctx.fillStyle = theme.stripe;
        for (let sx = p.x + 18; sx < p.x + p.w - 22; sx += 36) {
          ctx.fillRect(sx, p.y + 7, 18, 3);
        }

        // Red-white (or amber-black) racing rumble curbs along the front edge
        drawCurbStrip(p.x, p.y + 15, p.w, 5, theme.curbA, theme.curbB);

        // Clean border & corner rivets
        ctx.strokeStyle = 'rgba(165, 210, 255, 0.24)';
        ctx.lineWidth = 1;
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);

        // START grid markings and flag pole
        if (p.label === 'START') {
          drawStartBanner(p.x + 16, p.y);
          // Starting grid box on road
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x + 32, p.y + 2, 46, 12);
        }

        // FINISH painted checkered line flush on the road deck
        if (p.label === 'FINISH') {
          const gate = level.finishGate;
          const cell = 6;
          for (let r = 0; r < 2; r++) {
            for (let c = 0; c < Math.ceil(gate.w / cell); c++) {
              ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#101b2e';
              ctx.fillRect(gate.x + c * cell, p.y + 1 + r * cell, cell, cell);
            }
          }
        }
      }
    }
  }

  function drawStartBanner(x, roadY) {
    ctx.save();
    // Pole
    ctx.fillStyle = '#31496e';
    ctx.fillRect(x, roadY - 76, 5, 76);
    ctx.fillStyle = '#22e6d6';
    ctx.beginPath();
    ctx.arc(x + 2.5, roadY - 78, 4, 0, Math.PI * 2);
    ctx.fill();

    // Fluttering racing pennant
    const wave = Math.sin(ambientTime * 5) * 3;
    ctx.fillStyle = '#22e6d6';
    ctx.beginPath();
    ctx.moveTo(x + 5, roadY - 74);
    ctx.lineTo(x + 54, roadY - 68 + wave);
    ctx.lineTo(x + 44, roadY - 58 + wave * 0.6);
    ctx.lineTo(x + 54, roadY - 48 + wave * 0.4);
    ctx.lineTo(x + 5, roadY - 46);
    ctx.closePath();
    ctx.fill();

    ctx.font = '900 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#072229';
    ctx.fillText('START', x + 9, roadY - 56 + wave * 0.3);
    ctx.restore();
  }

  function drawFinishGate(gate) {
    const pulse = 0.5 + 0.5 * Math.sin(ambientTime * 5);

    // Outer celebratory glow aura
    const aura = ctx.createRadialGradient(
      gate.x + gate.w / 2,
      gate.y + gate.h / 2,
      12,
      gate.x + gate.w / 2,
      gate.y + gate.h / 2,
      86
    );
    aura.addColorStop(0, `rgba(62, 242, 168, ${0.32 + pulse * 0.16})`);
    aura.addColorStop(1, 'rgba(62, 242, 168, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(gate.x - 56, gate.y - 42, gate.w + 112, gate.h + 62);

    // Gantry steel pillars
    ctx.fillStyle = '#1b2b46';
    ctx.fillRect(gate.x - 2, gate.y - 12, 12, gate.h + 12);
    ctx.fillRect(gate.x + gate.w - 10, gate.y - 12, 12, gate.h + 12);

    // Chasing beacon bulbs on pillars
    for (let i = 0; i < 4; i++) {
      const lit = Math.floor(ambientTime * 8 + i) % 4 === 0;
      ctx.fillStyle = lit ? '#45ffc0' : '#1b574d';
      ctx.beginPath();
      ctx.arc(gate.x + 4, gate.y + 16 + i * 20, 3, 0, Math.PI * 2);
      ctx.arc(gate.x + gate.w - 4, gate.y + 16 + i * 20, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Checkered inner finish curtain
    const cell = 10;
    const innerX = gate.x + 10;
    const innerY = gate.y + 4;
    const cols = Math.floor((gate.w - 20) / cell);
    const rows = Math.floor((gate.h - 4) / cell);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255, 255, 255, 0.92)' : 'rgba(14, 24, 42, 0.72)';
        ctx.fillRect(innerX + c * cell, innerY + r * cell, cell, cell);
      }
    }

    // Overhead Grand Prix marquee sign
    ctx.save();
    ctx.fillStyle = '#13223b';
    ctx.strokeStyle = '#42f5ad';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(gate.x - 16, gate.y - 30, gate.w + 32, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '900 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8fff5';
    ctx.fillText('FINISH', gate.x + gate.w / 2, gate.y - 17);

    // Side pennant flags fluttering from gantry
    const wave = Math.sin(ambientTime * 6) * 3;
    ctx.fillStyle = '#ff5c5c';
    ctx.beginPath();
    ctx.moveTo(gate.x + gate.w + 16, gate.y - 26);
    ctx.lineTo(gate.x + gate.w + 42, gate.y - 20 + wave);
    ctx.lineTo(gate.x + gate.w + 16, gate.y - 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffda59';
    ctx.beginPath();
    ctx.moveTo(gate.x - 16, gate.y - 26);
    ctx.lineTo(gate.x - 42, gate.y - 20 - wave);
    ctx.lineTo(gate.x - 16, gate.y - 10);
    ctx.closePath();
    ctx.fill();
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

      // Subtle vertical canyon shade framing each open gap
      if (b.state === BRIDGE_STATES.INACTIVE || b.state === BRIDGE_STATES.COOLDOWN) {
        const gapShade = ctx.createLinearGradient(0, b.y, 0, b.y + 90);
        gapShade.addColorStop(0, 'rgba(0, 0, 0, 0.24)');
        gapShade.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gapShade;
        ctx.fillRect(b.x, b.y, b.w, 90);
      }

      // Tether line from trigger pad to bridge anchor
      const tetherAlpha =
        playerOnPad || b.state === BRIDGE_STATES.ACTIVE || b.state === BRIDGE_STATES.WARNING
          ? 0.8
          : 0.3;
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

      ctx.fillStyle = '#20314f';
      ctx.fillRect(b.x - 5, b.y - 6, 10, b.h + 16);
      ctx.fillRect(b.x + b.w - 5, b.y - 6, 10, b.h + 16);
      ctx.fillStyle = pylonColor;
      ctx.fillRect(b.x - 3, b.y - 4, 6, 10);
      ctx.fillRect(b.x + b.w - 3, b.y - 4, 6, 10);

      // Trigger pad on platform
      const padReady = b.state === BRIDGE_STATES.INACTIVE;
      ctx.fillStyle = padReady
        ? playerOnPad
          ? '#2ef5e4'
          : 'rgba(34, 230, 214, 0.82)'
        : b.state === BRIDGE_STATES.COOLDOWN
        ? 'rgba(255, 85, 107, 0.6)'
        : 'rgba(255, 186, 66, 0.75)';
      ctx.fillRect(tz.x, tz.y + 6, tz.w, 8);

      // Floating key hint badge above pad
      ctx.save();
      const badgeY = tz.y - 18 + (playerOnPad ? Math.sin(ambientTime * 9) * 2.5 : 0);
      ctx.fillStyle = padReady
        ? playerOnPad
          ? 'rgba(34, 230, 214, 0.96)'
          : 'rgba(13, 28, 52, 0.9)'
        : 'rgba(22, 24, 38, 0.88)';
      ctx.strokeStyle = padReady ? COLORS.bridgeActive : 'rgba(255, 120, 140, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tzCenterX - 24, badgeY - 12, 48, 21, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = '800 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = padReady && playerOnPad ? '#072228' : '#e6f6ff';
      ctx.fillText(
        padReady ? `E / ${b.keyHint}` : b.state === BRIDGE_STATES.COOLDOWN ? 'WAIT' : 'ON',
        tzCenterX,
        badgeY - 1.5
      );
      ctx.restore();

      // Gap hologram outline when inactive or cooling down
      if (b.state === BRIDGE_STATES.INACTIVE || b.state === BRIDGE_STATES.COOLDOWN) {
        const rejectPulse = b.rejectFlash > 0 ? Math.sin(ambientTime * 60) * 3 : 0;
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = b.rejectFlash > 0 ? 3 : 2;
        ctx.strokeStyle =
          b.rejectFlash > 0
            ? 'rgba(255, 85, 107, 0.95)'
            : b.state === BRIDGE_STATES.COOLDOWN
            ? 'rgba(255, 110, 130, 0.48)'
            : 'rgba(105, 250, 240, 0.5)';
        ctx.strokeRect(b.x + 2 + rejectPulse, b.y + 1, b.w - 4, b.h - 2);
        ctx.restore();

        // Centered gap hint label with dark pill backdrop for contrast against bright sky
        ctx.save();
        const labelText =
          b.state === BRIDGE_STATES.COOLDOWN
            ? `WAIT ${b.getRemainingSeconds().toFixed(1)}s`
            : `[${b.keyHint}] BRIDGE`;
        ctx.font = '800 11px ui-monospace, Consolas, monospace';
        const textW = ctx.measureText(labelText).width + 14;
        ctx.fillStyle = b.rejectFlash > 0 ? 'rgba(95, 22, 38, 0.9)' : 'rgba(10, 20, 38, 0.72)';
        ctx.beginPath();
        ctx.roundRect(bridgeCenterX - textW / 2 + rejectPulse, bridgeCenterY - 10, textW, 20, 5);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle =
          b.state === BRIDGE_STATES.COOLDOWN ? 'rgba(255, 175, 186, 0.96)' : 'rgba(180, 255, 248, 0.92)';
        ctx.fillText(labelText, bridgeCenterX + rejectPulse, bridgeCenterY);
        ctx.restore();

        if (b.state === BRIDGE_STATES.COOLDOWN) {
          const ratio = b.getRemainingRatio();
          ctx.fillStyle = 'rgba(255, 85, 107, 0.32)';
          ctx.fillRect(b.x + 12, b.y + b.h + 6, b.w - 24, 5);
          ctx.fillStyle = COLORS.bridgeCooldown;
          ctx.fillRect(b.x + 12, b.y + b.h + 6, (b.w - 24) * ratio, 5);
        }
        continue;
      }

      // Active / Deploying / Warning / Collapsing hard-light bridge deck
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
        flickerAlpha = flash ? 1 : 0.74;
      } else if (b.state === BRIDGE_STATES.COLLAPSING) {
        mainColor = COLORS.bridgeDanger;
        darkColor = '#661423';
        flickerAlpha = Math.max(0, progress);
        dropOffset = (1 - progress) * 28;
      }

      ctx.save();
      ctx.globalAlpha = flickerAlpha;
      ctx.shadowColor = mainColor;
      ctx.shadowBlur = b.state === BRIDGE_STATES.WARNING ? 18 : 14;

      const grad = ctx.createLinearGradient(0, b.y + dropOffset, 0, b.y + b.h + dropOffset);
      grad.addColorStop(0, '#f2fffe');
      grad.addColorStop(0.28, mainColor);
      grad.addColorStop(1, darkColor);
      ctx.fillStyle = grad;
      ctx.fillRect(drawX, b.y + dropOffset, spanW, b.h);

      // Bright leading-edge deploy laser beam cap while extending
      if (b.state === BRIDGE_STATES.DEPLOYING) {
        const capX = b.deployDir === 1 ? drawX + spanW - 4 : drawX;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(capX, b.y - 4 + dropOffset, 5, b.h + 8);
      }

      ctx.shadowBlur = 0;

      // Scrolling directional chevrons
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      const step = 28;
      const scroll = ((ambientTime * 55 * b.deployDir) % step + step) % step;
      for (let cx = drawX + scroll; cx < drawX + spanW - 10; cx += step) {
        ctx.fillRect(cx, b.y + 5 + dropOffset, 10, 6);
      }

      ctx.restore();

      // Remaining duration countdown bar + live numeric timer under active/warning bridge
      if (b.state === BRIDGE_STATES.ACTIVE || b.state === BRIDGE_STATES.WARNING) {
        const ratio = b.getRemainingRatio();
        const barW = b.w - 16;
        const barX = b.x + 8;
        const barY = b.y + b.h + 6;
        ctx.fillStyle = 'rgba(8, 16, 32, 0.78)';
        ctx.fillRect(barX, barY, barW, 6);
        ctx.fillStyle =
          b.state === BRIDGE_STATES.WARNING
            ? ratio < 0.16
              ? COLORS.bridgeDanger
              : COLORS.bridgeWarning
            : COLORS.bridgeActive;
        ctx.fillRect(barX, barY, barW * ratio, 6);

        // Numeric seconds pill beneath the bar
        const secLabel = `${b.getRemainingSeconds().toFixed(1)}s`;
        ctx.save();
        ctx.font = '800 11px ui-monospace, Consolas, monospace';
        const pillW = 42;
        ctx.fillStyle = 'rgba(8, 16, 32, 0.8)';
        ctx.beginPath();
        ctx.roundRect(bridgeCenterX - pillW / 2, barY + 9, pillW, 17, 4);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle =
          b.state === BRIDGE_STATES.WARNING ? '#ffd170' : '#a8fff6';
        ctx.fillText(secLabel, bridgeCenterX, barY + 17.5);
        ctx.restore();
      }
    }
  }

  function drawCollectibles(level) {
    for (const c of level.collectibles) {
      if (c.collected) continue;
      const pulse = 0.5 + 0.5 * Math.sin(c.phase * 1.4);

      ctx.save();
      ctx.translate(c.x, c.y);

      ctx.fillStyle = c.bonus
        ? `rgba(61, 245, 230, ${0.22 + pulse * 0.14})`
        : `rgba(255, 216, 79, ${0.22 + pulse * 0.14})`;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius + 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c.bonus ? COLORS.coinBonus : COLORS.coin;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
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
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 92, 118, 0.34)';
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

      ctx.fillStyle = 'rgba(255, 92, 118, 0.65)';
      if (h.axis === 'x') {
        ctx.fillRect(h.minX - 3, h.y - 6, 6, 12);
        ctx.fillRect(h.maxX - 3, h.y - 6, 6, 12);
      } else {
        ctx.fillRect(h.x - 6, h.minY - 3, 12, 6);
        ctx.fillRect(h.x - 6, h.maxY - 3, 12, 6);
      }

      const pulse = 0.5 + 0.5 * Math.sin(h.pulsePhase);
      ctx.save();
      ctx.translate(h.x, h.y);

      ctx.fillStyle = `rgba(255, 71, 101, ${0.26 + pulse * 0.16})`;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius + 10, 0, Math.PI * 2);
      ctx.fill();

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
    // High-speed translucent afterimage silhouettes
    for (const t of player.trail) {
      const a = (t.life / t.maxLife) * 0.24;
      ctx.fillStyle = `rgba(255, 118, 72, ${a})`;
      ctx.beginPath();
      ctx.roundRect(t.x - 10, t.y - 16, 20, 32, 6);
      ctx.fill();
    }

    // Physics-simulated trailing scarf ribbon (world space behind racer)
    if (player.scarfNodes && player.scarfNodes.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Dark outline for crisp contrast against bright skies
      ctx.strokeStyle = 'rgba(20, 28, 48, 0.45)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      player.scarfNodes.forEach((n, idx) => {
        if (idx === 0) ctx.moveTo(n.x, n.y);
        else ctx.lineTo(n.x, n.y);
      });
      ctx.stroke();

      // Golden scarf ribbon core
      ctx.strokeStyle = COLORS.playerScarf;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      player.scarfNodes.forEach((n, idx) => {
        if (idx === 0) ctx.moveTo(n.x, n.y);
        else ctx.lineTo(n.x, n.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    const footX = player.x + player.w / 2;
    const footY = player.y + player.h;

    ctx.save();
    ctx.translate(footX, footY);
    ctx.scale(player.facing * player.squashX, player.squashY);

    // Grounded contact shadow (stays flat beneath boots)
    if (player.grounded) {
      ctx.fillStyle = 'rgba(8, 16, 32, 0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smooth racing lean angle driven by velocity & skid state
    ctx.rotate(player.leanAngle);

    const speedRatio = Math.min(1, Math.abs(player.vx) / 315);
    const t = player.stridePhase;
    const bob =
      player.animState === 'run'
        ? -Math.abs(Math.sin(t)) * (2.5 + speedRatio * 1.5)
        : player.animState === 'idle'
        ? Math.sin(ambientTime * 4) * -1.4
        : player.animState === 'skid'
        ? 1.5
        : 0;

    // Sprint wind streaks near heels at top speed
    if (player.grounded && speedRatio > 0.78 && !player.skidding) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 2; i++) {
        const sy = -10 - i * 12 + Math.sin(ambientTime * 22 + i) * 2;
        const sx = -14 - ((ambientTime * 120 + i * 10) % 14);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 10, sy);
        ctx.stroke();
      }
    }

    // Jump takeoff boot boost flash
    if (player.boostFlash > 0.05) {
      ctx.save();
      ctx.globalAlpha = player.boostFlash * 0.85;
      ctx.fillStyle = '#36f7e8';
      ctx.beginPath();
      ctx.ellipse(0, 2, 11 * player.boostFlash + 3, 14 * player.boostFlash + 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Articulated leg poses (hip -> knee -> boot)
    function drawLeg(swing, isBack) {
      const hipX = isBack ? -2 : 2;
      const hipY = -15 + bob;
      const kneeX = hipX + swing * 0.55 + (swing > 0 ? 3 : -1);
      const kneeY = -8 + bob * 0.5 - Math.max(0, swing * 0.2);
      const ankleX = hipX + swing;
      const ankleY = player.animState === 'jump' ? -3 : -2;

      ctx.strokeStyle = isBack ? '#992613' : COLORS.playerSuit;
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hipX, hipY);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(ankleX, ankleY);
      ctx.stroke();

      // Racing boot
      ctx.fillStyle = isBack ? '#24314a' : '#eef5ff';
      ctx.strokeStyle = '#142038';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(ankleX - 3, ankleY - 2.5, 9.5, 5.5, 2.5);
      ctx.fill();
      ctx.stroke();
    }

    let frontSwing = 0;
    let backSwing = 0;
    if (player.animState === 'run') {
      const amp = 4 + speedRatio * 7.5;
      frontSwing = Math.sin(t) * amp;
      backSwing = -Math.sin(t) * amp;
    } else if (player.animState === 'jump') {
      frontSwing = 7.5;
      backSwing = -6;
    } else if (player.animState === 'fall') {
      frontSwing = 4;
      backSwing = -7.5;
    } else if (player.animState === 'skid') {
      frontSwing = 9;
      backSwing = -4;
    }

    // Back arm (pumps opposite front leg)
    ctx.strokeStyle = '#b93620';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -26 + bob);
    ctx.lineTo(-2 - frontSwing * 0.72, -17 + bob);
    ctx.stroke();

    // Back leg then front leg
    drawLeg(backSwing, true);
    drawLeg(frontSwing, false);

    // Racing suit torso with crisp dark outline
    ctx.fillStyle = COLORS.playerSuit;
    ctx.strokeStyle = '#18233a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-9.5, -31 + bob, 19, 20, 6);
    ctx.fill();
    ctx.stroke();

    // White aero chest panel & cyan core dot
    ctx.fillStyle = '#fff5ea';
    ctx.fillRect(0.5, -29 + bob, 5, 16);
    ctx.fillStyle = COLORS.playerVisor;
    ctx.beginPath();
    ctx.arc(3, -22 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Shoulder guard accent
    ctx.fillStyle = '#1e2c44';
    ctx.beginPath();
    ctx.roundRect(-9, -31 + bob, 9, 6, 3);
    ctx.fill();

    // Front arm & glove
    ctx.strokeStyle = '#ff8c69';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(2, -26 + bob);
    ctx.lineTo(2 + backSwing * 0.75, -17 + bob);
    ctx.stroke();
    ctx.fillStyle = '#eef6ff';
    ctx.beginPath();
    ctx.arc(2 + backSwing * 0.75, -17 + bob, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Aero racing helmet + fin crest
    ctx.fillStyle = COLORS.playerSuit;
    ctx.beginPath();
    ctx.moveTo(-9, -42 + bob);
    ctx.lineTo(-13, -46 + bob);
    ctx.lineTo(-1, -43 + bob);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.playerHelmet;
    ctx.strokeStyle = '#14223a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10.5, -44 + bob, 22, 16.5, 7.5);
    ctx.fill();
    ctx.stroke();

    // Dark visor bezel + glowing cyan visor
    ctx.fillStyle = '#0d1b30';
    ctx.beginPath();
    ctx.roundRect(0.5, -40 + bob, 10.5, 8.2, 3.5);
    ctx.fill();

    ctx.fillStyle = COLORS.playerVisor;
    ctx.beginPath();
    ctx.roundRect(1.5, -39 + bob, 8.8, 6.2, 2.5);
    ctx.fill();

    // Subtle specular glint sweeping across visor
    const glintX = 2.5 + ((ambientTime * 1.4) % 5.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(glintX, -38.5 + bob, 2, 4.5);

    // Helmet crown racing stripe
    ctx.fillStyle = COLORS.playerSuit;
    ctx.fillRect(-7.5, -43.5 + bob, 11, 3);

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

    drawSkyAndScenery(level.index);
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
    setShakeEnabled,
    spawnParticles,
    spawnPopup,
    clearEffects,
    updateEffects,
  };
}
