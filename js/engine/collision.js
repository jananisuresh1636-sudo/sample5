/**
 * Deterministic AABB and circle collision utilities with axis-separated resolution.
 */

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
 * Resolves horizontal then vertical motion for the player against solid platforms,
 * one-way platforms, and active temporary bridges.
 *
 * Returns metadata about landing and which bridge (if any) supports the player.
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

  for (const plat of solidRects) {
    if (!aabbOverlap(player, plat)) continue;
    // Ignore top/bottom grazes during horizontal check when player is clearly above
    if (prevBottom <= plat.y + 4) continue;
    if (prevY >= plat.y + plat.h - 4) continue;

    if (player.vx > 0 && prevX + player.w <= plat.x + 12) {
      player.x = plat.x - player.w;
      player.vx = 0;
    } else if (player.vx < 0 && prevX >= plat.x + plat.w - 12) {
      player.x = plat.x + plat.w;
      player.vx = 0;
    }
  }

  // --- Vertical step ---
  player.y += player.vy * dt;
  player.grounded = false;

  // Keep player inside the top boundary of the playable screen
  const topPad = 8;
  if (player.y < topPad) {
    player.y = topPad;
    if (player.vy < 0) player.vy = 0;
  }

  // Solid platforms resolve floor & ceiling
  for (const plat of solidRects) {
    if (!aabbOverlap(player, plat)) continue;

    if (player.vy >= 0 && prevBottom <= plat.y + 18) {
      player.y = plat.y - player.h;
      player.vy = 0;
      player.grounded = true;
      if (!wasGrounded) landed = true;
    } else if (player.vy < 0 && prevY >= plat.y + plat.h - 18) {
      player.y = plat.y + plat.h;
      player.vy = 0;
    }
  }

  // One-way platforms & active temporary bridges resolve landing from above only
  const oneWayTolerance = 14;
  for (const surface of oneWaySurfaces) {
    if (!aabbOverlap(player, surface)) continue;

    if (player.vy >= 0 && prevBottom <= surface.y + oneWayTolerance) {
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
