/**
 * Patrol hazard (security drone) oscillating between two endpoints.
 * Used in Level 2 to escalate timing pressure while staying clearly telegraphed.
 */
export function createHazard(spec, index) {
  return {
    id: `h_${index}`,
    x: spec.x,
    y: spec.y,
    minX: spec.minX ?? spec.x,
    maxX: spec.maxX ?? spec.x,
    minY: spec.minY ?? spec.y,
    maxY: spec.maxY ?? spec.y,
    speed: spec.speed ?? 110,
    radius: spec.radius ?? 15,
    dir: spec.dir ?? 1,
    axis: spec.axis ?? 'x',
    pulsePhase: index * 1.4,

    update(dt) {
      this.pulsePhase += dt * 7;
      if (this.axis === 'x') {
        this.x += this.dir * this.speed * dt;
        if (this.x >= this.maxX) {
          this.x = this.maxX;
          this.dir = -1;
        } else if (this.x <= this.minX) {
          this.x = this.minX;
          this.dir = 1;
        }
      } else {
        this.y += this.dir * this.speed * dt;
        if (this.y >= this.maxY) {
          this.y = this.maxY;
          this.dir = -1;
        } else if (this.y <= this.minY) {
          this.y = this.minY;
          this.dir = 1;
        }
      }
    },

    reset() {
      this.x = spec.x;
      this.y = spec.y;
      this.dir = spec.dir ?? 1;
      this.pulsePhase = index * 1.4;
    },
  };
}
