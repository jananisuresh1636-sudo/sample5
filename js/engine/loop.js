/**
 * Fixed-timestep game loop using requestAnimationFrame.
 * Prevents duplicate loops and clamps dt to keep physics deterministic.
 */
export function createGameLoop({ update, render, fixedDt = 1 / 60, maxFrameDt = 0.05 }) {
  let rafId = null;
  let running = false;
  let lastTimestamp = 0;
  let accumulator = 0;

  function frame(timestamp) {
    if (!running) return;

    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }

    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const clampedDt = Math.min(Math.max(rawDt, 0), maxFrameDt);
    accumulator += clampedDt;

    while (accumulator >= fixedDt) {
      update(fixedDt);
      accumulator -= fixedDt;
    }

    render(clampedDt);
    rafId = window.requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      lastTimestamp = 0;
      accumulator = 0;
      rafId = window.requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    isRunning() {
      return running;
    },
  };
}
