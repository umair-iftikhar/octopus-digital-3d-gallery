/** PIPELINE: from the wells to the plant, with pig traps, test posts, steps over the pipe and the patrol car. */
FIELD_PARTS.pipeline = (kit) => {
  const { paints, scene, add, box, cylinderAlongX, rod, pipe, block, clickArea } = kit;
  const { sign, handwheel, board, walkingPerson } = kit;
  const { paint, glow } = GFX;
  const { navy } = DRAW.COLORS;
  const PIPE_Z = -13.4;

  /* flowlines of the three wells, their supports, and the main line */
  FIELD_PARTS.WELL_SITES.forEach(({ x }, i) => {
    const z = -13 - i * 0.45;
    const flowline = [
      [x + 3.2, 0.5, z],
      [-22, 0.5, z],
    ];
    pipe(flowline, 0.12, paints.steel);
  });
  for (let x = -64; x < 0; x += 6) {
    box(0.3, 0.36, 1.8, paints.concrete, x, 0.2, PIPE_Z);
  }
  const mainLine = [
    [-22, 0.5, PIPE_Z],
    [-19, 0.7, PIPE_Z],
    [2, 0.7, PIPE_Z],
    [12, 0.7, PIPE_Z],
  ];
  pipe(mainLine, 0.26, paints.yellow);

  /** Trap where a cleaning pig is put into the line or taken out. direction: 1 opens to the west, -1 to the east. */
  const pigTrap = (x, direction) => {
    const z = -15.2;
    cylinderAlongX(0.42, 2.6, paints.yellow, x, 1, z);
    cylinderAlongX(0.52, 0.14, paints.darkSteel, x - direction * 1.35, 1, z);
    handwheel(x - direction * 1.5, 1, z, "x");
    for (const toSide of [-0.8, 0.8]) {
      box(0.2, 0.7, 0.7, paints.darkSteel, x + toSide, 0.4, z);
    }
    const connection = [
      [x + direction * 1.3, 1, z],
      [x + direction * 2.4, 1, z],
      [x + direction * 2.4, 0.7, PIPE_Z],
    ];
    pipe(connection, 0.2, paints.yellow);
    box(0.4, 0.4, 0.4, paints.red, x + direction * 1.7, 1, z);
    block(x - 1.8, x + 1.8, -15.8, -14.6);
  };
  pigTrap(-17, 1);
  pigTrap(0, -1);
  sign("Pig launcher", -17, 2.3, -15.95, 0, 2.4, navy, 0.1);
  sign("Pig receiver", 0, 2.3, -15.95, 0, 2.4, navy, 0.1);
  block(-66, -24, -14.4, -12.7);
  block(-22, -10.4, -14.2, -12.6);
  block(-7.6, 10, -14.2, -12.6);

  /** Steps over the pipe, the only place to cross it. */
  const stepsOverPipe = (x) => {
    for (let step = 0; step < 4; step++) {
      for (const side of [-1, 1]) {
        const z = PIPE_Z + side * (1.55 - step * 0.34);
        box(1.6, 0.06, 0.34, paints.darkSteel, x, 0.28 + step * 0.28, z);
      }
    }
    box(1.6, 0.06, 0.9, paints.darkSteel, x, 1.2, PIPE_Z);
    for (const railX of [x - 0.8, x + 0.8]) {
      for (const side of [-1, 1]) {
        const footZ = PIPE_Z + side * 1.75;
        const topZ = PIPE_Z + side * 0.42;
        rod([railX, 0.03, footZ], [railX, 1.2, topZ], 0.05, paints.darkSteel);
        rod([railX, 1, footZ], [railX, 2.15, topZ], 0.03, paints.yellow);
        rod([railX, 0.05, footZ], [railX, 1, footZ], 0.03, paints.yellow);
        rod([railX, 1.2, topZ], [railX, 2.15, topZ], 0.03, paints.yellow);
      }
      rod([railX, 2.15, PIPE_Z - 0.42], [railX, 2.15, PIPE_Z + 0.42], 0.03, paints.yellow);
    }
  };
  stepsOverPipe(-9);

  const checkReceiver = () => PANELS.checklist("pig");
  clickArea("line", "Check the pig receiver before start-up", checkReceiver, 0, 1.1, -15.2, 3.6, 2, 1.6);
  for (let x = -28; x <= 6; x += 8) {
    box(0.12, 1.2, 0.12, paints.yellow, x, 0.6, -10.6);
    box(0.34, 0.22, 0.05, paints.white, x, 1.1, -10.54);
  }
  clickArea("line", "Read the test post", () => PANELS.checklist("cp"), -12, 1, -10.6, 1, 2, 1);
  board("corr", -26, -7, 0);
  board("patrol", -9, -6.6, 0);
  walkingPerson(-16, -10, { tablet: true, helmet: "#ffffff", vest: true, shirt: "#2f5f8a", skin: 1 }, [
    { at: [-20, -10.2], wait: 3, face: Math.PI },
    { at: [-12, -9.7], wait: 5, face: Math.PI },
    { at: [-4, -10.2], wait: 3, face: Math.PI },
    { at: [-12, -9.6], wait: 2 },
  ]);

  const patrolCar = (x, z) => {
    const place = new THREE.Group();
    place.position.set(x, 0, z);
    scene.add(place);
    const car = new THREE.Group();
    car.rotation.y = Math.PI / 2;
    place.add(car);
    const addToCar = (geometry, material, ...position) => add(geometry, material, ...position, car);
    GFX.addCar(addToCar, {
      paint: paints.white,
      glass: paint("#1d262c"),
      dark: paints.black,
      frontLamp: glow("#e8e6d8"),
      rearLamp: paint("#8c2620"),
    });
    for (const wheelX of [-0.79, 0.79]) {
      for (const wheelZ of [-1.3, 1.32]) {
        GFX.addWheel(addToCar, wheelX, 0.33, wheelZ, 0.33, 0.22, paints.black, paints.steel);
      }
    }
    box(0.03, 0.13, 2.2, paints.orange, 0.93, 0.72, -0.1, car);
    box(0.03, 0.13, 2.2, paints.orange, -0.93, 0.72, -0.1, car);
    block(x - 2.3, x + 2.3, z - 1, z + 1);
  };
  patrolCar(-32, 4.6);
};
