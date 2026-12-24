import { GAME_CONFIG } from '../config.js';

/**
 * Lightweight procedural Web Audio API sound synthesizer (zero external assets).
 */
export function createAudioEngine() {
  let ctx = null;
  let muted = loadMutePref();

  function loadMutePref() {
    try {
      return window.localStorage.getItem(GAME_CONFIG.STORAGE_KEY_MUTE) === '1';
    } catch {
      return false;
    }
  }

  function saveMutePref() {
    try {
      window.localStorage.setItem(GAME_CONFIG.STORAGE_KEY_MUTE, muted ? '1' : '0');
    } catch {
      // Ignore storage failures
    }
  }

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ type = 'sine', startFreq, endFreq, duration, volume = 0.12, delay = 0 }) {
    const audio = ensureContext();
    if (!audio) return;

    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensureContext();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      saveMutePref();
      if (!muted) {
        this.unlock();
      }
      return muted;
    },
    playJump() {
      playTone({ type: 'triangle', startFreq: 210, endFreq: 490, duration: 0.13, volume: 0.1 });
    },
    playLand() {
      playTone({ type: 'sine', startFreq: 135, endFreq: 55, duration: 0.07, volume: 0.08 });
    },
    playBridgeDeploy() {
      playTone({ type: 'sawtooth', startFreq: 260, endFreq: 680, duration: 0.2, volume: 0.07 });
      playTone({ type: 'triangle', startFreq: 520, endFreq: 880, duration: 0.18, volume: 0.06, delay: 0.04 });
    },
    playBridgeWarningTick() {
      playTone({ type: 'square', startFreq: 860, endFreq: 720, duration: 0.055, volume: 0.045 });
    },
    playBridgeCollapse() {
      playTone({ type: 'sawtooth', startFreq: 280, endFreq: 65, duration: 0.24, volume: 0.09 });
    },
    playBridgeBusy() {
      playTone({ type: 'square', startFreq: 190, endFreq: 135, duration: 0.08, volume: 0.05 });
    },
    playPickup(comboStep = 0) {
      const boost = Math.min(comboStep, 4) * 90;
      playTone({ type: 'sine', startFreq: 580 + boost, endFreq: 860 + boost, duration: 0.12, volume: 0.09 });
      playTone({ type: 'triangle', startFreq: 880 + boost, endFreq: 1180 + boost, duration: 0.11, volume: 0.055, delay: 0.05 });
    },
    playBridgeCrossBonus() {
      playTone({ type: 'triangle', startFreq: 523, endFreq: 784, duration: 0.14, volume: 0.08 });
      playTone({ type: 'sine', startFreq: 784, endFreq: 1046, duration: 0.16, volume: 0.07, delay: 0.06 });
    },
    playLevelClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        playTone({ type: 'triangle', startFreq: freq, duration: 0.22, volume: 0.09, delay: i * 0.075 });
      });
    },
    playLose() {
      playTone({ type: 'sawtooth', startFreq: 300, endFreq: 95, duration: 0.34, volume: 0.095 });
      playTone({ type: 'triangle', startFreq: 180, endFreq: 70, duration: 0.36, volume: 0.08, delay: 0.08 });
    },
  };
}
