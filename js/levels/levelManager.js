import { LEVELS } from './levelData.js';
import { createBridge } from '../entities/bridge.js';
import { createCollectible } from '../entities/collectible.js';
import { createHazard } from '../entities/hazard.js';

/**
 * Instantiates fresh runtime level objects so restarts never mutate source level data.
 */
export function loadLevel(index) {
  const safeIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
  const data = LEVELS[safeIndex];

  const solidPlatforms = data.platforms
    .filter((p) => !p.oneWay)
    .map((p) => ({ ...p }));

  const oneWayPlatforms = data.platforms
    .filter((p) => p.oneWay)
    .map((p) => ({ ...p }));

  return {
    index: safeIndex,
    id: data.id,
    name: data.name,
    timeLimit: data.timeLimit,
    killY: data.killY,
    spawn: { ...data.spawn },
    finishGate: { ...data.finishGate },
    solidPlatforms,
    oneWayPlatforms,
    platforms: data.platforms.map((p) => ({ ...p })),
    bridges: data.bridges.map((b) => createBridge(b)),
    collectibles: data.collectibles.map((c, i) => createCollectible(c, i)),
    hazards: data.hazards.map((h, i) => createHazard(h, i)),
  };
}
