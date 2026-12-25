/**
 * CONTROLS: keyboard, mouse and touch for walking through a 3D place.
 *
 * Mouse: the first click captures the mouse, like in a game: moving it turns the view, a click opens what one faces,
 *        a right click or Esc gives the mouse back.
 * Touch: dragging turns the view, a tap opens or walks.
 */
window.Controls = class Controls {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {object} options.visitor see navigation.js
   * @param {{sens: number}} options.settings sens: mouse speed
   * @param {function(): boolean} options.isWalking
   * @param {function(): boolean} options.usesMouseLook false when the visitor prefers to drag
   * @param {function(number, number): void} options.onTap a click or tap at a place of the screen
   * @param {function(boolean): void} options.onCapture the mouse was captured (true) or given back by the visitor (false)
   */
  constructor(options) {
    Object.assign(this, options);
    /** True on phones and tablets. */
    this.isTouch = matchMedia("(pointer: coarse)").matches;
    /** Movements whose keys are pressed now, for example { forward: true }. */
    this.keys = {};
    this.drag = null;
    this.capturedAt = 0;
    this.releasesOnPurpose = false;

    addEventListener("keyup", ({ code }) => (this.keys[NAVIGATION.KEY_MOVES[code]] = false));
    addEventListener("blur", () => this.stopMoving());
    addEventListener("mousemove", (event) => this.turnWithMouse(event));
    document.addEventListener("pointerlockchange", () => this.captureChanged());
    this.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    this.canvas.addEventListener("pointerdown", (event) => this.pointerDown(event));
    addEventListener("pointermove", (event) => this.pointerMove(event));
    addEventListener("pointerup", (event) => this.pointerUp(event));
    addEventListener("pointercancel", (event) => this.pointerUp(event));
  }

  /* ---------- keyboard ---------- */

  /** Starts a movement when the key is a movement key. Returns whether it was one. */
  pressKey(code) {
    const movement = NAVIGATION.KEY_MOVES[code];
    if (movement) {
      this.keys[movement] = true;
    }
    return !!movement;
  }

  get isMovingByKeys() {
    const { forward, back, left, right } = this.keys;
    return !!(forward || back || left || right);
  }

  stopMoving() {
    this.keys = {};
  }

  /* ---------- capture the mouse ---------- */

  get isCaptured() {
    return document.pointerLockElement === this.canvas;
  }

  capture() {
    if (this.isTouch || !this.usesMouseLook()) {
      return;
    }
    /* newer browsers answer with a promise; a refusal is fine, dragging still works */
    const answer = this.canvas.requestPointerLock();
    if (answer) {
      answer.catch(() => {});
    }
  }

  /** Gives the mouse back without changing the view. */
  release() {
    if (this.isCaptured) {
      this.releasesOnPurpose = true;
      document.exitPointerLock();
    }
  }

  captureChanged() {
    this.capturedAt = performance.now();
    if (this.isCaptured && !this.isWalking()) {
      document.exitPointerLock(); /* the capture came late: a panel or a tour is open by now */
      return;
    }
    const wasCaptured = document.body.classList.contains("locked");
    document.body.classList.toggle("locked", this.isCaptured);
    const byVisitor = wasCaptured && !this.isCaptured && !this.releasesOnPurpose;
    this.releasesOnPurpose = false;
    if (this.isCaptured || byVisitor || wasCaptured) {
      this.onCapture(this.isCaptured, byVisitor);
    }
  }

  turnWithMouse({ movementX, movementY }) {
    /* some browsers report one huge jump just after the capture */
    const isJump = Math.max(Math.abs(movementX), Math.abs(movementY)) > innerWidth * 0.35;
    if (this.isCaptured && this.isWalking() && performance.now() - this.capturedAt > 200 && !isJump) {
      NAVIGATION.lookAround(this.visitor, movementX, movementY, 0.0021 * this.settings.sens);
    }
  }

  /* ---------- click, tap and drag ---------- */

  pointerDown(event) {
    if (this.isWalking() && this.isCaptured) {
      if (event.button === 2) {
        this.release();
      } else if (!event.button) {
        this.onTap(innerWidth / 2, innerHeight / 2);
      }
      return;
    }
    if (event.button) {
      return;
    }
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
    if (this.isWalking()) {
      if (event.pointerType === "mouse" && this.usesMouseLook()) {
        this.capture();
      } else {
        this.canvas.setPointerCapture(event.pointerId);
      }
    }
  }

  pointerMove(event) {
    const { drag } = this;
    if (!drag || event.pointerId !== drag.id) {
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.distance += Math.abs(dx) + Math.abs(dy);
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (this.isDragging && this.isWalking()) {
      NAVIGATION.lookAround(this.visitor, -dx, -dy, 0.0036 * this.settings.sens);
    }
  }

  /** True once the pointer moved too far for a tap. */
  get isDragging() {
    return !!this.drag && this.drag.distance > 5;
  }

  pointerUp(event) {
    const { drag, isDragging } = this;
    if (!drag || event.pointerId !== drag.id) {
      return;
    }
    this.drag = null;
    if (!isDragging && !this.isCaptured && event.type === "pointerup" && event.target === this.canvas) {
      this.onTap(event.clientX, event.clientY);
    }
  }
};
