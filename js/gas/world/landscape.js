/** LANDSCAPE: sky, ground, roads, hills, shrubs and stones. */
FIELD_PARTS.landscape = ({ world, scene, add, box, flat, paints, random }) => {
  const { paint, glow } = GFX;
  const HAZE = "#dfe3dc";
  const SAND = paint("#c2a679", "sand");

  scene.fog = new THREE.Fog(HAZE, 110, 330);
  scene.background = new THREE.Color(HAZE);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(360, 40, 24),
    new THREE.MeshBasicMaterial({ color: HAZE, side: THREE.BackSide, fog: false, toneMapped: false }),
  );
  sky.userData.separate = true;
  sky.renderOrder = 9;
  scene.add(sky);
  world.sky = sky;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 190), SAND);
  ground.rotation.x = -Math.PI / 2;
  ground.userData.onGround = true;
  ground.userData.batch = "ground";
  scene.add(ground);

  /* ---------- roads ---------- */

  flat(-104, 112, -3.5, 3.5, paints.asphalt);
  const lineColor = glow("#e8e4d4");
  for (let x = -100; x < 110; x += 8) {
    box(3, 0.01, 0.16, lineColor, x, 0.046, 0);
  }
  flat(-61, -56, -42, -3, paints.asphalt);
  flat(-61, -56, 3, 26, paints.asphalt);
  flat(24, 30, -10, -3, paints.asphalt);
  flat(20, 26, 3, 16, paints.asphalt);
  flat(82, 87, -16, -3, paints.asphalt);

  /* ---------- hills ---------- */

  const SECTORS = 120;
  const RINGS = 22;
  /** Height of the land in a direction (angle) at a distance (radius); flat near the field. */
  const hillHeight = (angle, radius) => {
    const far = Math.max(0, (radius - 132) / 170);
    const ridge =
      0.5 + 0.28 * Math.sin(angle * 3 + 1) + 0.2 * Math.sin(angle * 7 + 2.2) + 0.14 * Math.sin(angle * 13 + 0.6);
    const dunes = Math.sin(radius * 0.055 + Math.sin(angle * 5) * 2.2 + angle * 4);
    return Math.min(1, far * 1.8) * (8 + ridge * 27) * (0.62 + 0.38 * dunes) * (1 - 0.25 * far) - 0.03;
  };
  const points = [];
  const triangles = [];
  for (let ring = 0; ring <= RINGS; ring++) {
    for (let sector = 0; sector <= SECTORS; sector++) {
      const angle = (sector / SECTORS) * Math.PI * 2;
      const radius = ring ? 118 + ring * 10.6 : 88;
      const height = ring < 2 ? -0.05 : hillHeight(angle, radius);
      points.push(Math.cos(angle) * radius * 1.12, height, Math.sin(angle) * radius);
    }
  }
  for (let ring = 0; ring < RINGS; ring++) {
    for (let sector = 0; sector < SECTORS; sector++) {
      const inner = ring * (SECTORS + 1) + sector;
      const outer = inner + SECTORS + 1;
      triangles.push(inner, inner + 1, outer, inner + 1, outer + 1, outer);
    }
  }
  const hills = new THREE.BufferGeometry();
  hills.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  hills.setIndex(triangles);
  hills.computeVertexNormals();
  add(hills, SAND, 0, 0, 0).userData.batch = "dunes";

  /* ---------- shrubs and stones ---------- */

  const SHRUB_COLORS = ["#7f8450", "#8a8a5a", "#6d7446"];
  const STONE_COLORS = ["#a8926c", "#8f7f66", "#b8a582"];

  /** A shrub is a bunch of thin leaves that are seen from both sides. */
  const shrubGeometry = (size, variant) => {
    const LEAVES = 46;
    /** Evenly spread numbers from 0 to 1. */
    const spread = (i, step, shift) => (i * step + variant * shift) % 1;
    const positions = [];
    const normals = [];
    for (let i = 0; i < LEAVES; i++) {
      const angle = i * 2.4 + variant;
      const outward = 0.25 + 0.75 * spread(i, 0.618, 0.37);
      const upward = 1.45 - outward * 1.15;
      const length = size * (0.55 + 0.5 * spread(i, 0.37, 0.13));
      const halfWidth = size * 0.075;
      const footDistance = size * 0.1 * outward;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const reach = Math.cos(upward) * length;
      const left = [cosine * footDistance - sine * halfWidth, 0, sine * footDistance + cosine * halfWidth];
      const right = [cosine * footDistance + sine * halfWidth, 0, sine * footDistance - cosine * halfWidth];
      const tip = [cosine * reach, Math.sin(upward) * length, sine * reach];
      for (const corner of [left, right, tip, right, left, tip]) {
        positions.push(...corner);
        normals.push(cosine * 0.45, 0.85, sine * 0.45);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    return geometry;
  };

  const isInPlant = (x, z) => z < -4 && x > -2 && x < 68;
  for (let i = 0; i < 120; i++) {
    const x = -105 + random() * 215;
    const z = -70 + random() * 140;
    const isOnRoad = Math.abs(z) < 7;
    const isAtWellsOrRig = x < -28 && x > -88;
    const isAtOffice = x > 8 && x < 52 && z > 8 && z < 46;
    const isInCity = x > 68;
    if (!isOnRoad && !isInPlant(x, z) && !isAtWellsOrRig && !isAtOffice && !isInCity) {
      add(shrubGeometry(0.3 + random() * 0.5, i), paint(SHRUB_COLORS[i % 3]), x, 0.02, z);
    }
  }
  for (let i = 0; i < 230; i++) {
    const x = -105 + random() * 215;
    const z = -66 + random() * 134;
    const isOnRoad = Math.abs(z) < 4.4;
    const isAtOffice = x > 10 && x < 48 && z > 12 && z < 38;
    const isInCity = x > 68 && z > 6;
    if (!isOnRoad && !isInPlant(x, z) && !isAtOffice && !isInCity) {
      const size = 0.03 + random() * random() * 0.22;
      const color = paint(STONE_COLORS[i % 3], "earth");
      const stone = add(new THREE.IcosahedronGeometry(size, 1), color, x, size * 0.25, z);
      stone.scale.set(1 + random() * 0.5, 0.62, 1);
      stone.rotation.y = random() * 6;
    }
  }
};
