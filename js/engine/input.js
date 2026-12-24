/**
 * Unified keyboard and pointer input handler.
 * Supports held states, one-shot edge actions, and blur cleanup.
 */

const PREVENT_DEFAULT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  ' ',
]);

export function createInputController() {
  const held = new Set();
  const justPressed = new Set();
  let canvasClickHandler = null;
  let boundCanvas = null;

  function clearAll() {
    held.clear();
    justPressed.clear();
  }

  function mapCodeToAction(code) {
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        return 'left';
      case 'ArrowRight':
      case 'KeyD':
        return 'right';
      case 'ArrowUp':
      case 'KeyW':
      case 'Space':
        return 'jump';
      case 'KeyE':
      case 'KeyF':
      case 'KeyB':
      case 'ShiftLeft':
      case 'ShiftRight':
        return 'triggerBridge';
      case 'Digit1':
      case 'Numpad1':
        return 'bridge1';
      case 'Digit2':
      case 'Numpad2':
        return 'bridge2';
      case 'Digit3':
      case 'Numpad3':
        return 'bridge3';
      case 'Digit4':
      case 'Numpad4':
        return 'bridge4';
      case 'KeyR':
        return 'restart';
      case 'KeyP':
      case 'Escape':
        return 'pause';
      case 'KeyM':
        return 'mute';
      case 'Enter':
        return 'confirm';
      default:
        return null;
    }
  }

  function onKeyDown(event) {
    if (PREVENT_DEFAULT_KEYS.has(event.code) || PREVENT_DEFAULT_KEYS.has(event.key)) {
      event.preventDefault();
    }

    const action = mapCodeToAction(event.code);
    if (!action) return;

    if (!event.repeat) {
      justPressed.add(action);
    }
    held.add(action);
  }

  function onKeyUp(event) {
    const action = mapCodeToAction(event.code);
    if (!action) return;
    held.delete(action);
  }

  function onVisibilityChange() {
    if (document.hidden) clearAll();
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearAll);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return {
    isHeld(action) {
      return held.has(action);
    },
    consume(action) {
      if (justPressed.has(action)) {
        justPressed.delete(action);
        return true;
      }
      return false;
    },
    clearFrameActions() {
      justPressed.clear();
    },
    clearAll,
    bindCanvasClick(canvas, onLogicalClick) {
      if (boundCanvas && canvasClickHandler) {
        boundCanvas.removeEventListener('pointerdown', canvasClickHandler);
      }
      boundCanvas = canvas;
      canvasClickHandler = (event) => {
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const x = ((event.clientX - rect.left) / rect.width) * 1280;
        const y = ((event.clientY - rect.top) / rect.height) * 720;
        onLogicalClick(x, y);
      };
      canvas.addEventListener('pointerdown', canvasClickHandler);
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (boundCanvas && canvasClickHandler) {
        boundCanvas.removeEventListener('pointerdown', canvasClickHandler);
      }
      clearAll();
    },
  };
}
