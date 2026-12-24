import { PLAYER_CONFIG } from '../config.js';

/**
 * Controllable racing character with smooth acceleration/deceleration,
 * turn-around traction boost, apex hang-time, coyote time, jump buffering,
 * articulated animation state, and a trailing multi-node physics scarf.
 */
export function createPlayer(spawn = { x: 70, y: 500 }) {
  function createScarfNodes(anchorX, anchorY) {
    return Array.from({ length: 5 }, (_, i) => ({
      x: anchorX - i * 5,
      y: anchorY,
    }));
  }

  const player = {
    x: spawn.x,
    y: spawn.y,
    w: PLAYER_CONFIG.WIDTH,
    h: PLAYER_CONFIG.HEIGHT,
    vx: 0,
    vy: 0,
    facing: 1,
    grounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    lastBridgeDropTimer: 0,
    standingBridgeId: null,
    animState: 'idle',
    animTime: 0,
    stridePhase: 0,
    lastStepHalf: 0,
    leanAngle: 0,
    squashX: 1,
    squashY: 1,
    skidding: false,
    boostFlash: 0,
    trail: [],
    scarfNodes: createScarfNodes(spawn.x + PLAYER_CONFIG.WIDTH / 2, spawn.y + 14),

    reset(nextSpawn) {
      this.x = nextSpawn.x;
      this.y = nextSpawn.y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.lastBridgeDropTimer = 0;
      this.standingBridgeId = null;
      this.animState = 'idle';
      this.animTime = 0;
      this.stridePhase = 0;
      this.lastStepHalf = 0;
      this.leanAngle = 0;
      this.squashX = 1;
      this.squashY = 1;
      this.skidding = false;
      this.boostFlash = 0;
      this.trail = [];
      this.scarfNodes = createScarfNodes(nextSpawn.x + this.w / 2, nextSpawn.y + 14);
    },

    updatePhysics(dt, { moveDir, jumpPressed, jumpHeld }) {
      // Timers
      if (this.grounded) {
        this.coyoteTimer = PLAYER_CONFIG.COYOTE_TIME;
      } else {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      }

      if (jumpPressed) {
        this.jumpBufferTimer = PLAYER_CONFIG.JUMP_BUFFER;
      } else {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }

      if (this.lastBridgeDropTimer > 0) {
        this.lastBridgeDropTimer = Math.max(0, this.lastBridgeDropTimer - dt);
      }

      if (this.boostFlash > 0) {
        this.boostFlash = Math.max(0, this.boostFlash - dt * 5.5);
      }

      // Smooth horizontal acceleration, deceleration & snappy turn-around traction
      const reversing = moveDir !== 0 && this.vx !== 0 && Math.sign(moveDir) !== Math.sign(this.vx);
      const baseAccel = this.grounded ? PLAYER_CONFIG.GROUND_ACCEL : PLAYER_CONFIG.AIR_ACCEL;
      const accel = reversing && this.grounded ? baseAccel * 1.55 : baseAccel;
      const decel = this.grounded ? PLAYER_CONFIG.GROUND_FRICTION : PLAYER_CONFIG.AIR_DRAG;

      this.skidding = Boolean(this.grounded && reversing && Math.abs(this.vx) > 130);

      if (moveDir !== 0) {
        this.vx += moveDir * accel * dt;
        this.facing = moveDir;
      } else if (this.vx !== 0) {
        const drop = decel * dt;
        if (Math.abs(this.vx) <= drop) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * drop;
        }
      }

      if (this.vx > PLAYER_CONFIG.MAX_RUN_SPEED) {
        this.vx = PLAYER_CONFIG.MAX_RUN_SPEED;
      } else if (this.vx < -PLAYER_CONFIG.MAX_RUN_SPEED) {
        this.vx = -PLAYER_CONFIG.MAX_RUN_SPEED;
      }

      // Buffered jump + coyote time
      let didJump = false;
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.vy = PLAYER_CONFIG.JUMP_VELOCITY;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.squashX = 0.78;
        this.squashY = 1.26;
        this.boostFlash = 1;
        didJump = true;
      }

      // Variable jump height (short hop when releasing jump early)
      if (!jumpHeld && this.vy < -180) {
        this.vy *= Math.pow(PLAYER_CONFIG.JUMP_CUT_MULTIPLIER, dt * 16);
      }

      // Gravity with subtle apex hang-time smoothing for ultra-responsive air control
      let gravity = this.vy < 0 ? PLAYER_CONFIG.GRAVITY : PLAYER_CONFIG.FALL_GRAVITY;
      if (!this.grounded && Math.abs(this.vy) < 92) {
        gravity *= 0.78;
      }
      this.vy = Math.min(PLAYER_CONFIG.MAX_FALL_SPEED, this.vy + gravity * dt);

      // Ease squash/stretch & forward racing lean smoothly
      const speedRatio = Math.min(1, Math.abs(this.vx) / PLAYER_CONFIG.MAX_RUN_SPEED);
      const targetLean = this.skidding
        ? -0.18
        : !this.grounded
        ? this.vy < 0
          ? 0.09
          : 0.03
        : 0.04 + speedRatio * 0.16;
      this.leanAngle += (targetLean - this.leanAngle) * Math.min(1, dt * 16);

      const squashEase = Math.min(1, dt * 14);
      this.squashX += (1 - this.squashX) * squashEase;
      this.squashY += (1 - this.squashY) * squashEase;

      // Stride animation clock scaled to actual horizontal velocity
      this.animTime += dt;
      let footstep = false;
      if (this.grounded && Math.abs(this.vx) > 22) {
        const strideSpeed = 7 + speedRatio * 10;
        this.stridePhase += dt * strideSpeed;
        const stepHalf = Math.floor(this.stridePhase / Math.PI);
        if (stepHalf !== this.lastStepHalf) {
          this.lastStepHalf = stepHalf;
          if (speedRatio > 0.45) {
            footstep = true;
          }
        }
      } else {
        this.lastStepHalf = 0;
      }

      // Motion afterimage trail when sprinting fast or falling rapidly
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > 215) {
        this.trail.push({
          x: this.x + this.w / 2,
          y: this.y + this.h / 2,
          life: 0.16,
          maxLife: 0.16,
          facing: this.facing,
        });
        if (this.trail.length > 9) this.trail.shift();
      }
      for (let i = this.trail.length - 1; i >= 0; i--) {
        this.trail[i].life -= dt;
        if (this.trail[i].life <= 0) this.trail.splice(i, 1);
      }

      // Animation state
      if (!this.grounded) {
        this.animState = this.vy < 0 ? 'jump' : 'fall';
      } else if (this.skidding) {
        this.animState = 'skid';
      } else if (Math.abs(this.vx) > 18) {
        this.animState = 'run';
      } else {
        this.animState = 'idle';
      }

      return { didJump, skidding: this.skidding, footstep };
    },

    updateScarf(dt) {
      const anchorX = this.x + this.w / 2 - this.facing * 6;
      const anchorY = this.y + 15;
      const nodes = this.scarfNodes;
      nodes[0].x = anchorX;
      nodes[0].y = anchorY;

      const segLen = 5.5;
      const windX = -this.facing * (18 + Math.abs(this.vx) * 0.08);
      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const curr = nodes[i];
        const flutter = Math.sin(this.animTime * 15 - i * 0.9) * (1.8 + i * 0.45);
        curr.x += (windX * dt);
        curr.y += (flutter + Math.max(-20, -this.vy * 0.05) + 12) * dt;

        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        curr.x = prev.x + (dx / dist) * segLen;
        curr.y = prev.y + (dy / dist) * segLen;
      }
    },

    onLand() {
      this.squashX = 1.24;
      this.squashY = 0.78;
    },

    getCenter() {
      return {
        x: this.x + this.w / 2,
        y: this.y + this.h / 2,
      };
    },
  };

  return player;
}
