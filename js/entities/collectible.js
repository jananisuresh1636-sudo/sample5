/**
 * Collectible energy orb entity placed along jump arcs and above temporary bridges.
 */
export function createCollectible(spec, index) {
  return {
    id: `c_${index}`,
    x: spec.x,
    y: spec.y,
    baseY: spec.y,
    radius: spec.bonus ? 12 : 10,
    value: spec.value ?? (spec.bonus ? 250 : 100),
    bonus: Boolean(spec.bonus),
    phase: index * 0.7,
    collected: false,

    update(dt) {
      if (this.collected) return;
      this.phase += dt * 3.6;
      this.y = this.baseY + Math.sin(this.phase) * 5;
    },

    reset() {
      this.collected = false;
      this.y = this.baseY;
    },
  };
}
