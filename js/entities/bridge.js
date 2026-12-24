/**
 * Temporary bridge entity with a deterministic lifecycle:
 * INACTIVE -> DEPLOYING -> ACTIVE -> WARNING -> COLLAPSING -> COOLDOWN -> INACTIVE
 */

export const BRIDGE_STATES = {
  INACTIVE: 'INACTIVE',
  DEPLOYING: 'DEPLOYING',
  ACTIVE: 'ACTIVE',
  WARNING: 'WARNING',
  COLLAPSING: 'COLLAPSING',
  COOLDOWN: 'COOLDOWN',
};

export function createBridge(spec) {
  return {
    id: spec.id,
    keyHint: String(spec.id),
    x: spec.x,
    y: spec.y,
    w: spec.w,
    h: spec.h ?? 18,
    deployDir: spec.deployDir ?? 1, // 1 = left->right, -1 = right->left
    deployDuration: spec.deployDuration ?? 0.2,
    activeDuration: spec.activeDuration ?? 4.0,
    warningDuration: spec.warningDuration ?? 1.2,
    collapseDuration: spec.collapseDuration ?? 0.25,
    cooldownDuration: spec.cooldownDuration ?? 1.5,
    triggerZone: { ...spec.triggerZone },

    state: BRIDGE_STATES.INACTIVE,
    stateTimer: 0,
    warningTickTimer: 0,
    crossedAwarded: false,

    tryActivate() {
      if (this.state !== BRIDGE_STATES.INACTIVE) return false;
      this.state = BRIDGE_STATES.DEPLOYING;
      this.stateTimer = 0;
      this.warningTickTimer = 0;
      return true;
    },

    update(dt) {
      let event = null;
      if (this.state === BRIDGE_STATES.INACTIVE) {
        return event;
      }

      this.stateTimer += dt;

      if (this.state === BRIDGE_STATES.DEPLOYING && this.stateTimer >= this.deployDuration) {
        this.state = BRIDGE_STATES.ACTIVE;
        this.stateTimer = 0;
      } else if (
        this.state === BRIDGE_STATES.ACTIVE &&
        this.stateTimer >= Math.max(0.2, this.activeDuration - this.warningDuration)
      ) {
        this.state = BRIDGE_STATES.WARNING;
        this.stateTimer = 0;
        this.warningTickTimer = 0;
        event = 'warning';
      } else if (this.state === BRIDGE_STATES.WARNING) {
        this.warningTickTimer -= dt;
        if (this.warningTickTimer <= 0) {
          this.warningTickTimer = 0.34;
          event = 'warningTick';
        }
        if (this.stateTimer >= this.warningDuration) {
          this.state = BRIDGE_STATES.COLLAPSING;
          this.stateTimer = 0;
          event = 'collapsed';
        }
      } else if (this.state === BRIDGE_STATES.COLLAPSING && this.stateTimer >= this.collapseDuration) {
        this.state = BRIDGE_STATES.COOLDOWN;
        this.stateTimer = 0;
      } else if (this.state === BRIDGE_STATES.COOLDOWN && this.stateTimer >= this.cooldownDuration) {
        this.state = BRIDGE_STATES.INACTIVE;
        this.stateTimer = 0;
        event = 'ready';
      }

      return event;
    },

    isSolid() {
      if (this.state === BRIDGE_STATES.ACTIVE || this.state === BRIDGE_STATES.WARNING) {
        return true;
      }
      if (this.state === BRIDGE_STATES.DEPLOYING && this.stateTimer >= this.deployDuration * 0.72) {
        return true;
      }
      return false;
    },

    getDeployProgress() {
      if (this.state === BRIDGE_STATES.DEPLOYING) {
        return Math.min(1, this.stateTimer / this.deployDuration);
      }
      if (this.state === BRIDGE_STATES.ACTIVE || this.state === BRIDGE_STATES.WARNING) {
        return 1;
      }
      if (this.state === BRIDGE_STATES.COLLAPSING) {
        return Math.max(0, 1 - this.stateTimer / this.collapseDuration);
      }
      return 0;
    },

    getRemainingRatio() {
      if (this.state === BRIDGE_STATES.DEPLOYING) return 1;
      if (this.state === BRIDGE_STATES.ACTIVE) {
        const elapsed = this.stateTimer;
        return Math.max(0, 1 - elapsed / this.activeDuration);
      }
      if (this.state === BRIDGE_STATES.WARNING) {
        const activeCore = Math.max(0, this.activeDuration - this.warningDuration);
        const totalElapsed = activeCore + this.stateTimer;
        return Math.max(0, 1 - totalElapsed / this.activeDuration);
      }
      if (this.state === BRIDGE_STATES.COOLDOWN) {
        return Math.min(1, this.stateTimer / this.cooldownDuration);
      }
      return 0;
    },

    getCollisionRect() {
      if (!this.isSolid()) return null;
      return {
        x: this.x,
        y: this.y,
        w: this.w,
        h: this.h,
        bridgeId: this.id,
      };
    },

    getClickBounds() {
      return {
        x: this.x - 10,
        y: this.y - 36,
        w: this.w + 20,
        h: this.h + 72,
      };
    },

    reset() {
      this.state = BRIDGE_STATES.INACTIVE;
      this.stateTimer = 0;
      this.warningTickTimer = 0;
      this.crossedAwarded = false;
    },
  };
}
