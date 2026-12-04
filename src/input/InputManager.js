import { DIR } from '../core/constants.js';

const KEY_TO_DIR = Object.freeze({
  ArrowUp: DIR.UP,
  KeyW: DIR.UP,
  ArrowLeft: DIR.LEFT,
  KeyA: DIR.LEFT,
  ArrowDown: DIR.DOWN,
  KeyS: DIR.DOWN,
  ArrowRight: DIR.RIGHT,
  KeyD: DIR.RIGHT,
});

export class InputManager {
  constructor({
    onDirection,
    onPause,
    onRestart,
    onFullscreen,
    onMute,
    onAction,
  }) {
    this.onDirection = onDirection;
    this.onPause = onPause;
    this.onRestart = onRestart;
    this.onFullscreen = onFullscreen;
    this.onMute = onMute;
    this.onAction = onAction;

    this.swipeEnabled = true;
    this.touchStart = null;
    this._boundKeyDown = this._handleKeyDown.bind(this);
    this._boundTouchStart = this._handleTouchStart.bind(this);
    this._boundTouchMove = this._handleTouchMove.bind(this);
    this._boundTouchEnd = this._handleTouchEnd.bind(this);
  }

  setSwipeEnabled(enabled) {
    this.swipeEnabled = Boolean(enabled);
  }

  attach(canvas, dpadRoot) {
    window.addEventListener('keydown', this._boundKeyDown);

    if (canvas) {
      canvas.addEventListener('touchstart', this._boundTouchStart, { passive: false });
      canvas.addEventListener('touchmove', this._boundTouchMove, { passive: false });
      canvas.addEventListener('touchend', this._boundTouchEnd, { passive: true });
      canvas.addEventListener('click', () => {
        this.onAction?.();
      });
    }

    if (dpadRoot) {
      const buttons = dpadRoot.querySelectorAll('[data-dir]');
      buttons.forEach((btn) => {
        const trigger = (e) => {
          e.preventDefault();
          const dir = btn.getAttribute('data-dir');
          if (dir) this.onDirection?.(dir);
        };
        btn.addEventListener('pointerdown', trigger);
      });
    }
  }

  detach() {
    window.removeEventListener('keydown', this._boundKeyDown);
  }

  _handleKeyDown(e) {
    // Do not intercept keys if user is focused on an input slider/select
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
      if (e.code === 'Escape') {
        e.target.blur();
        this.onPause?.();
      }
      return;
    }

    const dir = KEY_TO_DIR[e.code];
    if (dir) {
      e.preventDefault();
      this.onDirection?.(dir);
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      this.onPause?.();
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      this.onRestart?.();
    } else if (e.code === 'KeyF') {
      e.preventDefault();
      this.onFullscreen?.();
    } else if (e.code === 'KeyM') {
      e.preventDefault();
      this.onMute?.();
    } else if (e.code === 'Space' || e.code === 'Enter') {
      this.onAction?.();
    }
  }

  _handleTouchStart(e) {
    if (!this.swipeEnabled || e.touches.length === 0) return;
    const t = e.touches[0];
    this.touchStart = { x: t.clientX, y: t.clientY };
  }

  _handleTouchMove(e) {
    if (!this.swipeEnabled || !this.touchStart || e.touches.length === 0) return;
    e.preventDefault();
    const t = e.touches[0];
    const dx = t.clientX - this.touchStart.x;
    const dy = t.clientY - this.touchStart.y;
    const threshold = 18;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.onDirection?.(dx > 0 ? DIR.RIGHT : DIR.LEFT);
    } else {
      this.onDirection?.(dy > 0 ? DIR.DOWN : DIR.UP);
    }

    // Re-anchor so continuous swipes without lifting work seamlessly
    this.touchStart = { x: t.clientX, y: t.clientY };
  }

  _handleTouchEnd() {
    this.touchStart = null;
  }
}
