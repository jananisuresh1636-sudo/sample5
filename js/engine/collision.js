/**
 * Deterministic, anti-tunneling collision utilities for Bridge Racer.
 * Covers player vs. solid roads, one-way sky-ramps, temporary bridges,
 * gap splash detection, forgiving hazard hurtboxes, and collectibles.
 */

export const WATER_HAZARD_Y = 686;

export function aabbOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function rectContainsPoint(rect, px, py, pad = 0) {
  return (
    px >= rect.x - pad &&
    px <= rect.x + rect.w + pad &&
    py >= rect.y - pad &&
    py <= rect.y + rect.h + pad
  );
}

export function rectCircleOverlap(rect, cx, cy, radius) {
  const nearestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}

/**
 * Slightly inset hurtbox so grazing the empty corners of the player's
 * helmet/boots never causes an unfair obstacle collision.
 */
export function getPlayerHurtbox(player) {
  return {
    x: player.x + 4,
    y: player.y + 6,
    w: Math.max(8, player.w - 8),
    h: Math.max(12, player.h - 8),
  };
}

/**
 * Checks whether the player has fallen into an uncovered gap (river/canyon).
 */
export function checkGapFall(player, level) {
  const feetY = player.y + player.h;
  const fellInWater = feetY >= WATER_HAZARD_Y || player.y > level.killY;
  if (!fellInWater) {
    return { fell: false, gapBridge: null };
  }

  const cx = player.x + player.w / 2;
  const gapBridge =
    level.bridges.find((b) => cx >= b.x - 18 && cx <= b.x + b.w + 18) || null;
  return { fell: true, gapBridge };
}

/**
 * Resolves horizontal then vertical motion for the player against solid roads,
 * one-way platforms, and active temporary bridges.
 *
 * Uses swept vertical foot checks so fast falls can never tunnel through
 * thin bridges or catwalk steps, plus gentle curb forgiveness so grazing a
 * ledge lip never unfairly slams the player backward into a gap.
 */
export function resolveWorldCollisions(player, solidRects, oneWaySurfaces, dt, worldWidth) {
  const prevX = player.x;
  const prevY = player.y;
  const prevBottom = prevY + player.h;
  const wasGrounded = player.grounded;

  let landed = false;
  let standingBridgeId = null;

  // --- Horizontal step ---
  player.x += player.vx * dt;

  // Clamp strictly inside single-screen playable walls
  const wallPad = 8;
  if (player.x < wallPad) {
    player.x = wallPad;
    if (player.vx < 0) player.vx = 0;
  } else if (player.x + player.w > worldWidth - wallPad) {
    player.x = worldWidth - wallPad - player.w;
    if (player.vx > 0) player.vx = 0;
  }

  // Fair curb-lip forgiveness (10 px) prevents unfair edge snags when racing onto a ledge
  const curbForgiveness = 10;
  for (const plat of solidRects) {
    if (!aabbOverlap(player, plat)) continue;
    if (prevBottom <= plat.y + curbForgiveness) continue;
    if (prevY >= plat.y + plat.h - 4) continue;

    if (player.vx > 0 && prevX + player.w <= plat.x + 14) {
      player.x = plat.x - player.w;
      player.vx = 0;
    } else if (player.vx < 0 && prevX >= plat.x + plat.w - 14) {
      player.x = plat.x + plat.w;
      player.vx = 0;
    }
  }

  // --- Vertical step ---
  player.y += player.vy * dt;
  const currBottom = player.y + player.h;
  player.grounded = false;

  // Keep player inside the top boundary of the playable screen
  const topPad = 8;
  if (player.y < topPad) {
    player.y = topPad;
    if (player.vy < 0) player.vy = 0;
  }

  const sweptDrop = Math.max(0, player.vy * dt);
  const solidTopTol = 18 + sweptDrop;

  // Solid road platforms resolve floor, curb-step-up, & ceiling
  for (const plat of solidRects) {
    const horizOverlap = player.x < plat.x + plat.w && player.x + player.w > plat.x;
    if (!horizOverlap) continue;

    if (player.vy >= 0 && currBottom >= plat.y && prevBottom <= plat.y + solidTopTol) {
      player.y = plat.y - player.h;
      player.vy = 0;
      player.grounded = true;
      if (!wasGrounded) landed = true;
    } else if (aabbOverlap(player, plat) && player.vy < 0 && prevY >= plat.y + plat.h - 18) {
      player.y = plat.y + plat.h;
      player.vy = 0;
    }
  }

  // One-way sky-ramps & active temporary bridges resolve landing from above only (anti-tunneling sweep)
  const oneWayTol = 14 + sweptDrop;
  for (const surface of oneWaySurfaces) {
    // Small 2 px horizontal edge margin keeps transitions flush between roads and bridges
    const horizOverlap = player.x < surface.x + surface.w + 1 && player.x + player.w > surface.x - 1;
    if (!horizOverlap) continue;

    if (player.vy >= 0 && currBottom >= surface.y && prevBottom <= surface.y + oneWayTol) {
      player.y = surface.y - player.h;
      player.vy = 0;
      player.grounded = true;
      if (!wasGrounded) landed = true;
      if (surface.bridgeId !== undefined) {
        standingBridgeId = surface.bridgeId;
      }
    }
  }

  return { landed, standingBridgeId };
}
