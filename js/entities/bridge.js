/**
 * Temporary bridge entity with a precise, deterministic lifecycle:
 * INACTIVE -> DEPLOYING -> ACTIVE -> WARNING -> COLLAPSING -> COOLDOWN -> INACTIVE
 *
 * Preserves fractional dt overshoot across phase transitions so total active
 * duration is accurate to the millisecond.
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
    deployDuration: spec.deployDuration ?? 0.18,
    activeDuration: spec.activeDuration ?? 4.0,
    warningDuration: spec.warningDuration ?? 1.2,
    collapseDuration: spec.collapseDuration ?? 0.25,
    cooldownDuration: spec.cooldownDuration ?? 1.5,
    triggerZone: { ...spec.triggerZone },

    state: BRIDGE_STATES.INACTIVE,
    stateTimer: 0,
    warningTickTimer: 0,
    rejectFlash: 0,
    crossedAwarded: false,

    tryActivate() {
      if (this.state !== BRIDGE_STATES.INACTIVE) {
        this.rejectFlash = 0.26;
        return false;
      }
      this.state = BRIDGE_STATES.DEPLOYING;
      this.stateTimer = 0;
      this.warningTickTimer = 0;
      this.rejectFlash = 0;
      return true;
    },

    update(dt) {
      let event = null;

      if (this.rejectFlash > 0) {
        this.rejectFlash = Math.max(0, this.rejectFlash - dt);
      }

      if (this.state === BRIDGE_STATES.INACTIVE) {
        return event;
      }

      this.stateTimer += dt;
      const activeCore = Math.max(0.2, this.activeDuration - this.warningDuration);

      if (this.state === BRIDGE_STATES.DEPLOYING && this.stateTimer >= this.deployDuration) {
        const overflow = this.stateTimer - this.deployDuration;
        this.state = BRIDGE_STATES.ACTIVE;
        this.stateTimer = overflow;
        event = 'active';
      } else if (this.state === BRIDGE_STATES.ACTIVE && this.stateTimer >= activeCore) {
        const overflow = this.stateTimer - activeCore;
        this.state = BRIDGE_STATES.WARNING;
        this.stateTimer = overflow;
        this.warningTickTimer = 0;
        event = 'warning';
      } else if (this.state === BRIDGE_STATES.WARNING) {
        this.warningTickTimer -= dt;
        if (this.warningTickTimer <= 0) {
          this.warningTickTimer = 0.34;
          event = 'warningTick';
        }
        if (this.stateTimer >= this.warningDuration) {
          const overflow = this.stateTimer - this.warningDuration;
          this.state = BRIDGE_STATES.COLLAPSING;
          this.stateTimer = overflow;
          event = 'collapsed';
        }
      } else if (this.state === BRIDGE_STATES.COLLAPSING && this.stateTimer >= this.collapseDuration) {
        const overflow = this.stateTimer - this.collapseDuration;
        this.state = BRIDGE_STATES.COOLDOWN;
        this.stateTimer = overflow;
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
      // Fast snap-in during deployment so sprinting players never drop at the edge
      if (this.state === BRIDGE_STATES.DEPLOYING && this.stateTimer >= this.deployDuration * 0.45) {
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

    getRemainingSeconds() {
      if (this.state === BRIDGE_STATES.DEPLOYING) return this.activeDuration;
      if (this.state === BRIDGE_STATES.ACTIVE) {
        return Math.max(0, this.activeDuration - this.stateTimer);
      }
      if (this.state === BRIDGE_STATES.WARNING) {
        return Math.max(0, this.warningDuration - this.stateTimer);
      }
      if (this.state === BRIDGE_STATES.COOLDOWN) {
        return Math.max(0, this.cooldownDuration - this.stateTimer);
      }
      return 0;
    },

    getRemainingRatio() {
      if (this.state === BRIDGE_STATES.DEPLOYING) return 1;
      if (this.state === BRIDGE_STATES.ACTIVE || this.state === BRIDGE_STATES.WARNING) {
        return Math.max(0, Math.min(1, this.getRemainingSeconds() / this.activeDuration));
      }
      if (this.state === BRIDGE_STATES.COOLDOWN) {
        return Math.max(0, Math.min(1, this.stateTimer / this.cooldownDuration));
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
        y: this.y - 38,
        w: this.w + 20,
        h: this.h + 76,
      };
    },

    reset() {
      this.state = BRIDGE_STATES.INACTIVE;
      this.stateTimer = 0;
      this.warningTickTimer = 0;
      this.rejectFlash = 0;
      this.crossedAwarded = false;
    },
  };
}
