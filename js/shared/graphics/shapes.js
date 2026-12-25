/**
 * SHAPES: objects that both 3D places use, made from code: furniture, a car, wheels, plants and soft foot shadows.
 *
 * Many functions take an `add(geometry, material, x, y, z)` function as first argument. It puts the part into the
 * scene and returns it, so the caller decides which group the object belongs to.
 */
(() => {
  /** Box with rounded edges. */
  GFX.roundedBox = (width, height, depth, radius = 0.02) => {
    const geometry = new THREE.BoxGeometry(width, height, depth, 5, 5, 5);
    const { position, normal } = geometry.attributes;
    const half = [width / 2, height / 2, depth / 2];

    /* move the six rows of points to the places where the rounding starts and ends */
    const rowPosition = (value, limit) => {
      const row = Math.round((value / limit + 1) * 2.5);
      return [-limit, -limit + radius * 0.3, -limit + radius, limit - radius, limit - radius * 0.3, limit][row];
    };

    for (let i = 0; i < position.count; i++) {
      const point = [position.getX(i), position.getY(i), position.getZ(i)].map((v, axis) => rowPosition(v, half[axis]));
      const inner = point.map((v, axis) => Math.max(-half[axis] + radius, Math.min(half[axis] - radius, v)));
      const outward = new THREE.Vector3(...point.map((v, axis) => v - inner[axis]));
      outward.divideScalar(outward.length() || 1);
      position.setXYZ(i, ...outward.toArray().map((v, axis) => inner[axis] + v * radius));
      normal.setXYZ(i, ...outward.toArray());
    }
    geometry.type = "RoundedBox";
    return geometry;
  };

  /** Office chair. side: where the back is, +1 or -1 along z. */
  GFX.addChair = (add, x, z, side, cloth, frame, floorY = 0) => {
    const part = (geometry, material, dx, y, dz) => add(geometry, material, x + dx, floorY + y, z + dz * side);
    part(GFX.roundedBox(0.48, 0.075, 0.47, 0.03), cloth, 0, 0.475, 0);
    part(GFX.roundedBox(0.45, 0.52, 0.06, 0.028), cloth, 0, 0.8, 0.245).rotation.x = side * 0.12;
    part(new THREE.BoxGeometry(0.06, 0.34, 0.025), frame, 0, 0.6, 0.265);
    part(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 12), frame, 0, 0.27, 0);
    /* star foot with five wheels */
    for (let i = 0; i < 5; i++) {
      const angle = i * 1.2566 + 0.3;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      part(new THREE.BoxGeometry(0.27, 0.028, 0.045), frame, cos * 0.14, 0.085, sin * 0.14).rotation.y = -angle * side;
      part(new THREE.SphereGeometry(0.03, 10, 8), frame, cos * 0.27, 0.032, sin * 0.27);
    }
  };

  /** A side outline [length, height] pushed out to the given width, with soft edges. */
  const pushedOutline = (outline, width, bevel) => {
    const shape = new THREE.Shape(outline.map(([length, height]) => new THREE.Vector2(-length, height)));
    return new THREE.ExtrudeGeometry(shape, {
      depth: width - bevel * 2,
      bevelEnabled: true,
      bevelSize: bevel * 0.7,
      bevelThickness: bevel,
      bevelSegments: 2,
      steps: 1,
      curveSegments: 8,
    })
      .translate(0, 0, -(width - bevel * 2) / 2)
      .rotateY(Math.PI / 2);
  };

  const wheelArch = (center, radius, steps = 9) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const angle = Math.PI * (1 - i / steps);
      return [center + Math.cos(angle) * radius, 0.3 + Math.sin(angle) * radius * 0.98];
    }).reverse();

  const CAR_BODY = [
    [-2.12, 0.3],
    [-2.16, 0.62],
    [-2.1, 0.88],
    [-1.5, 0.95],
    [0.98, 0.93],
    [1.75, 0.82],
    [2.08, 0.66],
    [2.12, 0.42],
    [2.06, 0.27],
    ...wheelArch(1.32, 0.37),
    ...wheelArch(-1.3, 0.37),
  ];
  const CAR_WINDOWS = [
    [-1.72, 0.92],
    [-1.12, 1.36],
    [-0.2, 1.42],
    [0.32, 1.37],
    [1.12, 0.9],
  ];
  const CAR_ROOF = [
    [-1.1, 1.375],
    [-0.2, 1.435],
    [0.3, 1.39],
    [0.24, 1.42],
    [-0.2, 1.465],
    [-1.04, 1.41],
  ];

  /** Car without wheels. Its length lies along z, the front is at +z. */
  GFX.addCar = (add, { paint, glass, dark, frontLamp, rearLamp }) => {
    add(pushedOutline(CAR_BODY, 1.74, 0.05), paint, 0, 0, 0);
    add(pushedOutline(CAR_WINDOWS, 1.5, 0.07), glass, 0, 0, 0);
    add(pushedOutline(CAR_ROOF, 1.36, 0.04), paint, 0, 0, 0);
    for (const side of [-1, 1]) {
      for (const z of [-0.36, 0.42]) {
        add(new THREE.BoxGeometry(0.03, 0.46, 0.06), paint, side * 0.715, 1.14, z).rotation.z = side * 0.16;
      }
      add(GFX.roundedBox(0.09, 0.12, 0.17, 0.03), paint, side * 0.96, 0.98, 0.78);
      add(GFX.roundedBox(0.36, 0.12, 0.08, 0.03), frontLamp, side * 0.62, 0.66, 2.07).rotation.y = side * 0.25;
      add(GFX.roundedBox(0.34, 0.13, 0.06, 0.025), rearLamp, side * 0.62, 0.74, -2.14);
      add(new THREE.BoxGeometry(0.02, 0.03, 0.14), dark, side * 0.88, 0.8, 0.05);
    }
    add(GFX.roundedBox(1.1, 0.12, 0.05, 0.02), dark, 0, 0.42, 2.12);
    add(new THREE.BoxGeometry(1.5, 0.12, 3.6), dark, 0, 0.24, 0);
    add(new THREE.BoxGeometry(0.42, 0.11, 0.02), frontLamp, 0, 0.5, -2.18);
  };

  /** Wheel with tyre and rim; the axle lies along x. */
  GFX.addWheel = (add, x, y, z, radius, width, tyre, rim) => {
    const tyreProfile = [
      [radius * 0.62, -width / 2],
      [radius * 0.93, -width / 2],
      [radius, -width * 0.32],
      [radius, width * 0.32],
      [radius * 0.93, width / 2],
      [radius * 0.62, width / 2],
    ].map(([r, along]) => new THREE.Vector2(r, along));
    add(new THREE.LatheGeometry(tyreProfile, 22), tyre, x, y, z).rotation.z = Math.PI / 2;
    const hub = new THREE.CylinderGeometry(radius * 0.63, radius * 0.63, width * 0.8, 18);
    add(hub, rim, x, y, z).rotation.z = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.BoxGeometry(width * 0.86, radius * 1.05, radius * 0.16);
      add(spoke, rim, x, y, z).rotation.x = i * 0.628;
    }
  };

  /** Leaves of a pot plant as one geometry: bent blades around the middle, visible from both sides. */
  GFX.plantLeaves = (leafCount = 22, size = 1) => {
    const STEPS = 5;
    const positions = [];
    const normals = [];
    const index = [];

    /** The middle line of a leaf: it rises steeply, then bends down. */
    const leafRows = (leaf) => {
      const variation = (leaf * 0.618) % 1;
      const length = size * (0.62 + 0.38 * ((leaf * 0.37) % 1));
      const width = size * (0.055 + 0.02 * variation);
      const rows = [];
      let out = 0.03 * size;
      let height = 0;
      let slope = 1.35 - variation * 0.55;
      for (let step = 0; step <= STEPS; step++) {
        const t = step / STEPS;
        const halfWidth = width * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) * (1 - t * 0.25);
        rows.push({ out, height, halfWidth, slope });
        out += (Math.cos(slope) * length) / STEPS;
        height += (Math.sin(slope) * length) / STEPS;
        slope -= (0.28 + 0.5 * variation) * (0.5 + t);
      }
      return rows;
    };

    for (let leaf = 0; leaf < leafCount; leaf++) {
      const turn = leaf * 2.39996; /* golden angle: leaves never line up */
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      const rows = leafRows(leaf);
      for (const face of [1, -1]) {
        const first = positions.length / 3;
        for (const { out, height, halfWidth, slope } of rows) {
          for (const across of [-1, 0, 1]) {
            positions.push(
              cos * out - sin * halfWidth * across,
              height + (across ? halfWidth * 0.35 : 0),
              sin * out + cos * halfWidth * across,
            );
            const normal = new THREE.Vector3(
              -Math.sin(slope) * cos + sin * across * 0.45,
              Math.cos(slope),
              -Math.sin(slope) * sin - cos * across * 0.45,
            );
            normals.push(...normal.normalize().multiplyScalar(face).toArray());
          }
        }
        for (let step = 0; step < STEPS; step++) {
          for (let half = 0; half < 2; half++) {
            const a = first + step * 3 + half;
            const b = a + 3;
            index.push(...(face > 0 ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1]));
          }
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    geometry.setIndex(index);
    return geometry;
  };

  let footShadowMaterial = null;
  const makeFootShadowMaterial = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    const fade = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    fade.addColorStop(0, "rgba(10,18,26,.62)");
    fade.addColorStop(0.55, "rgba(10,18,26,.26)");
    fade.addColorStop(1, "rgba(10,18,26,0)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  };

  /** Soft round shadow on the floor under a person. */
  GFX.addFootShadow = (group, radius = 0.42) => {
    footShadowMaterial = footShadowMaterial || makeFootShadowMaterial();
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.4, radius * 2), footShadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.055;
    shadow.userData.separate = true;
    shadow.renderOrder = 1;
    group.add(shadow);
    return shadow;
  };
})();
