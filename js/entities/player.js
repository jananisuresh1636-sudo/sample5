import { PLAYER_CONFIG } from '../config.js';

/**
 * Player entity with responsive racing physics, coyote time, jump buffering,
 * squash/stretch feedback, and procedural animation state.
 */
export function createPlayer(spawn = { x: 70, y: 500 }) {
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
    squashX: 1,
    squashY: 1,
    trail: [],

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
      this.squashX = 1;
      this.squashY = 1;
      this.trail = [];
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

      // Horizontal acceleration & friction
      const accel = this.grounded ? PLAYER_CONFIG.GROUND_ACCEL : PLAYER_CONFIG.AIR_ACCEL;
      const decel = this.grounded ? PLAYER_CONFIG.GROUND_FRICTION : PLAYER_CONFIG.AIR_DRAG;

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
        this.squashX = 0.8;
        this.squashY = 1.24;
        didJump = true;
      }

      // Variable jump height (short hop when releasing jump early)
      if (!jumpHeld && this.vy < -180) {
        this.vy *= Math.pow(PLAYER_CONFIG.JUMP_CUT_MULTIPLIER, dt * 16);
      }

      // Gravity (heavier falling arc for crisp platforming feel)
      const gravity = this.vy < 0 ? PLAYER_CONFIG.GRAVITY : PLAYER_CONFIG.FALL_GRAVITY;
      this.vy = Math.min(PLAYER_CONFIG.MAX_FALL_SPEED, this.vy + gravity * dt);

      // Ease squash/stretch back toward neutral
      const ease = Math.min(1, dt * 14);
      this.squashX += (1 - this.squashX) * ease;
      this.squashY += (1 - this.squashY) * ease;

      // Update motion trail when fast
      const speed = Math.hypot(this.vx, this.vy);
      if (speed > 210) {
        this.trail.push({
          x: this.x + this.w / 2,
          y: this.y + this.h / 2,
          life: 0.16,
          maxLife: 0.16,
          facing: this.facing,
        });
        if (this.trail.length > 10) this.trail.shift();
      }
      for (let i = this.trail.length - 1; i >= 0; i--) {
        this.trail[i].life -= dt;
        if (this.trail[i].life <= 0) this.trail.splice(i, 1);
      }

      // Animation state
      this.animTime += dt;
      if (!this.grounded) {
        this.animState = this.vy < 0 ? 'jump' : 'fall';
      } else if (Math.abs(this.vx) > 20) {
        this.animState = 'run';
      } else {
        this.animState = 'idle';
      }

      return didJump;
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
