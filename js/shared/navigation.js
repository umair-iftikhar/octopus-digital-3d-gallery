/**
 * NAVIGATION: moving through the 3D places on foot.
 *
 * The visitor is a plain object { x, z, yaw, pitch, speedX, speedZ }. Points on the floor are [x, z].
 */
window.NAVIGATION = (() => {
  /** Keyboard key -> movement. */
  const KEY_MOVES = {
    KeyW: "forward",
    ArrowUp: "forward",
    KeyS: "back",
    ArrowDown: "back",
    KeyA: "left",
    KeyD: "right",
    ArrowLeft: "turnLeft",
    ArrowRight: "turnRight",
    ShiftLeft: "run",
    ShiftRight: "run",
  };

  /** The same angle between -180 and 180 degrees, so a turn takes the short way round. */
  const shortestTurn = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

  /** Angle to look along a direction on the floor. */
  const angleTowards = (dx, dz) => Math.atan2(-dx, -dz);

  /** Share of a change to make now, so that movement is equally smooth on fast and slow computers. */
  const smoothing = (speed, delta) => 1 - Math.exp(-delta * speed);

  /** Turns the view by a mouse or finger movement. */
  const lookAround = (visitor, dx, dy, sensitivity) => {
    const LIMIT = 1.35;
    visitor.yaw -= dx * sensitivity;
    visitor.pitch = Math.max(-LIMIT, Math.min(LIMIT, visitor.pitch - dy * sensitivity));
  };

  /**
   * Speed that the pressed keys ask for; also turns the visitor with the arrow keys.
   * @returns {number[]} metres per second along x and z
   */
  const speedFromKeys = (visitor, keys, delta, { walkSpeed, runSpeed }) => {
    visitor.yaw += ((keys.turnLeft ? 1 : 0) - (keys.turnRight ? 1 : 0)) * delta * 1.9;
    const forward = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
    const right = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const speed = (keys.run ? runSpeed : walkSpeed) / Math.max(1, Math.hypot(forward, right));
    const [sin, cos] = [Math.sin(visitor.yaw), Math.cos(visitor.yaw)];
    return [(cos * right - sin * forward) * speed, (-cos * forward - sin * right) * speed];
  };

  /**
   * Moves the visitor and lets them slide along walls.
   * @param {number[]} speed wanted speed along x and z
   * @param {function(number, number): boolean} canStand
   */
  const move = (visitor, [speedX, speedZ], delta, agility, canStand) => {
    const change = smoothing(agility, delta);
    visitor.speedX += (speedX - visitor.speedX) * change;
    visitor.speedZ += (speedZ - visitor.speedZ) * change;
    const x = visitor.x + visitor.speedX * delta;
    const z = visitor.z + visitor.speedZ * delta;
    if (canStand(x, visitor.z)) {
      visitor.x = x;
    } else {
      visitor.speedX = 0;
    }
    if (canStand(visitor.x, z)) {
      visitor.z = z;
    } else {
      visitor.speedZ = 0;
    }
  };

  /** Nearest free place around a point, searched in growing circles; null when all is blocked. */
  const nearestFree = ([x, z], canStand, { step, maxRadius, directions }) => {
    if (canStand(x, z)) {
      return [x, z];
    }
    for (let radius = step; radius < maxRadius; radius += step) {
      for (let i = 0; i < directions; i++) {
        const angle = (i / directions) * Math.PI * 2;
        const place = [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius];
        if (canStand(...place)) {
          return place;
        }
      }
    }
    return null;
  };

  /** Smallest number first. Items are [number, value]. */
  class PriorityQueue {
    items = [];

    get isEmpty() {
      return !this.items.length;
    }

    push(priority, value) {
      const { items } = this;
      let i = items.push([priority, value]) - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (items[parent][0] <= items[i][0]) {
          break;
        }
        [items[parent], items[i]] = [items[i], items[parent]];
        i = parent;
      }
    }

    pop() {
      const { items } = this;
      const first = items[0];
      const last = items.pop();
      if (items.length) {
        items[0] = last;
        let i = 0;
        for (;;) {
          let child = 2 * i + 1;
          if (child + 1 < items.length && items[child + 1][0] < items[child][0]) {
            child++;
          }
          if (child >= items.length || items[i][0] <= items[child][0]) {
            break;
          }
          [items[child], items[i]] = [items[i], items[child]];
          i = child;
        }
      }
      return first[1];
    }
  }

  /** Finds a way round walls and machines: the A* method on a grid of half metres. */
  class RouteFinder {
    /**
     * @param {{west: number, north: number, east: number, south: number}} area
     * @param {function(number, number): boolean} isBlocked
     */
    constructor({ west, north, east, south }, isBlocked) {
      this.CELL = 0.5;
      this.west = west;
      this.north = north;
      this.columns = Math.round((east - west) / this.CELL) + 1;
      this.rows = Math.round((south - north) / this.CELL) + 1;
      this.isBlocked = isBlocked;
      this.grid = null;
    }

    /** 1 for every cell that cannot be walked through. Made at the first use. */
    get blockedCells() {
      if (!this.grid) {
        this.grid = Uint8Array.from({ length: this.columns * this.rows }, (_, cell) =>
          this.isBlocked(...this.placeOf(cell)) ? 1 : 0,
        );
      }
      return this.grid;
    }

    placeOf(cell) {
      return [this.west + (cell % this.columns) * this.CELL, this.north + Math.floor(cell / this.columns) * this.CELL];
    }

    /** Free cell next to a place, or -1. */
    cellAt([x, z]) {
      const column = Math.round((x - this.west) / this.CELL);
      const row = Math.round((z - this.north) / this.CELL);
      let nearest = -1;
      let nearestDistance = Infinity;
      for (let radius = 0; radius < 8 && nearest < 0; radius++) {
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const distance = dx * dx + dy * dy;
            if (distance < nearestDistance && this.isFree(column + dx, row + dy)) {
              nearestDistance = distance;
              nearest = (row + dy) * this.columns + column + dx;
            }
          }
        }
      }
      return nearest;
    }

    isFree(column, row) {
      const inside = column >= 0 && row >= 0 && column < this.columns && row < this.rows;
      return inside && !this.blockedCells[row * this.columns + column];
    }

    /** True when one can walk straight from one place to the other. */
    isStraightWayFree(from, to) {
      const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.2);
      for (let i = 1; i < steps; i++) {
        const share = i / steps;
        if (this.isBlocked(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share)) {
          return false;
        }
      }
      return true;
    }

    /**
     * The way from one place to another.
     * @returns {number[][]} corners of the way; the last one is the goal
     */
    find(from, to) {
      if (this.isStraightWayFree(from, to)) {
        return [to];
      }
      const start = this.cellAt(from);
      const goal = this.cellAt(to);
      const previous = start < 0 || goal < 0 ? null : this.search(start, goal);
      if (!previous) {
        return [to];
      }
      const cells = [];
      for (let cell = goal; cell >= 0; cell = previous[cell]) {
        cells.unshift(cell);
      }
      return this.straighten(from, [...cells.map((cell) => this.placeOf(cell)), to]);
    }

    /** For every visited cell the cell before it on the best way, or null when there is no way. */
    search(start, goal) {
      const { columns } = this;
      const goalColumn = goal % columns;
      const goalRow = Math.floor(goal / columns);
      const estimate = (cell) => Math.hypot((cell % columns) - goalColumn, Math.floor(cell / columns) - goalRow);
      const cost = new Float64Array(columns * this.rows).fill(Infinity);
      const previous = new Int32Array(cost.length).fill(-1);
      const finished = new Uint8Array(cost.length);
      const queue = new PriorityQueue();
      cost[start] = 0;
      queue.push(estimate(start), start);

      while (!queue.isEmpty) {
        const cell = queue.pop();
        if (cell === goal) {
          return previous;
        }
        if (finished[cell]) {
          continue;
        }
        finished[cell] = 1;
        const column = cell % columns;
        const row = Math.floor(cell / columns);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const next = cell + dy * columns + dx;
            /* do not cut the corner of an obstacle */
            const cutsCorner = dx && dy && !(this.isFree(column + dx, row) && this.isFree(column, row + dy));
            if ((!dx && !dy) || cutsCorner || !this.isFree(column + dx, row + dy) || finished[next]) {
              continue;
            }
            const newCost = cost[cell] + Math.hypot(dx, dy);
            if (newCost < cost[next]) {
              cost[next] = newCost;
              previous[next] = cell;
              queue.push(newCost + estimate(next), next);
            }
          }
        }
      }
      return null;
    }

    /** Leaves out all corners that can be passed in a straight line. */
    straighten(from, places) {
      const LOOK_AHEAD = 60;
      const corners = [];
      let position = from;
      let i = 0;
      while (i < places.length) {
        let next = Math.min(places.length - 1, i + LOOK_AHEAD);
        while (next > i && !this.isStraightWayFree(position, places[next])) {
          next--;
        }
        position = places[next];
        corners.push(position);
        i = next + 1;
      }
      return corners;
    }
  }

  return {
    KEY_MOVES,
    shortestTurn,
    angleTowards,
    smoothing,
    lookAround,
    speedFromKeys,
    move,
    nearestFree,
    RouteFinder,
  };
})();
