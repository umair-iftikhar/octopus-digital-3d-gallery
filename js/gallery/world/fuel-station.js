/** FUEL STATION: tanks under a glass floor, cars that fill up and lower the tanks, and a tank lorry. */
ROOM_BUILDERS.fuelStation = (kit) => {
  const { world, scene, paints, add, box, roundedBox, cylinder, tube, block, clickArea, animations } = kit;
  const { picture, words, plate, shining, floor, overhead, lamp, wall } = kit;
  const { liveTexture, wallBoard, videoSign, walkingPerson } = kit;
  const { paint, glow } = GFX;
  const { COLORS } = DRAW;
  const { write, EXPANDED } = BOARD_PARTS;
  const { fuel } = PLANT;

  videoSign("fuel", "fintechfuel", 26.6, 3.4, 14.2, 0);

  /* ---------- glass floor with the tanks below ---------- */

  const PIT = { west: 14, east: 30, north: 17.4, south: 23.4, middle: [22, 20.4] };
  const [PIT_X, PIT_Z] = PIT.middle;
  for (const bounds of [
    [10, 38, 14, PIT.north],
    [10, 38, PIT.south, 36],
    [10, PIT.west, PIT.north, PIT.south],
    [PIT.east, 38, PIT.north, PIT.south],
  ]) {
    floor(bounds, "#6f7271", "asphalt");
  }
  const earth = paint("#2a2320");
  box(16, 0.1, 6, earth, PIT_X, -3.1, PIT_Z);
  box(16, 3.1, 0.1, earth, PIT_X, -1.55, PIT.north);
  box(16, 3.1, 0.1, earth, PIT_X, -1.55, PIT.south);
  box(0.1, 3.1, 6, earth, PIT.west, -1.55, PIT_Z);
  box(0.1, 3.1, 6, earth, PIT.east, -1.55, PIT_Z);
  const floorGlass = shining("#d5edf5", { transparent: true, opacity: 0.1, depthWrite: false });
  box(16, 0.05, 6, floorGlass, PIT_X, -0.01, PIT_Z);
  for (let x = PIT.west; x <= PIT.east; x += 4) {
    box(0.09, 0.06, 6, paints.darkSteel, x, 0, PIT_Z);
  }
  for (const z of [PIT.north, PIT.south, PIT_Z]) {
    box(16, 0.06, 0.09, paints.darkSteel, PIT_X, 0, z);
  }

  const FUEL_COLORS = ["#e0a63a", "#2EA5D8", "#6bbf7a"];
  fuel.tanks.forEach((tank, i) => {
    const x = 16.7 + i * 5.3;
    const y = -1.6;
    const RADIUS = 1.05;
    const clear = { transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide };
    cylinder(RADIUS, RADIUS, 4.6, shining("#cfd9df", clear), x, y, PIT_Z, scene, 36).rotation.x = Math.PI / 2;
    for (const along of [-2.3, 0, 2.3]) {
      add(new THREE.TorusGeometry(RADIUS + 0.01, 0.04, 8, 36), paints.darkSteel, x, y, PIT_Z + along);
    }
    /* the fuel is a full cylinder that is cut off at the level */
    const surface = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const material = shining(FUEL_COLORS[i], { side: THREE.DoubleSide, clippingPlanes: [surface] });
    const liquid = cylinder(RADIUS - 0.05, RADIUS - 0.05, 4.5, material, x, y, PIT_Z, scene, 36);
    liquid.rotation.x = Math.PI / 2;
    liquid.userData.separate = true;
    let shownLevel = tank.litres / tank.capacity;
    animations.push((time, delta) => {
      shownLevel += (tank.litres / tank.capacity - shownLevel) * Math.min(1, delta * 1.5);
      surface.constant = y - RADIUS + 0.05 + shownLevel * (2 * RADIUS - 0.1);
      material.color.set(fuel.daysOfCover(tank) < 2 ? "#d9553f" : FUEL_COLORS[i]);
    });
    const name = plate(tank.name, 76, 108, COLORS.navy, 768, 160);
    picture(2.4, 0.5, name, x, 0.03, 23.75).rotation.x = -Math.PI / 2;
  });
  const openFuel = () => PANELS.product("fintechfuel");
  clickArea("fuel", "See the tanks and the books", openFuel, PIT_X, -0.6, PIT_Z, 15, 1.4, 5.4);

  /* ---------- canopy, pumps, shop ---------- */

  overhead(box(17, 0.5, 8.5, paints.white, 23, 5.1, 29));
  overhead(box(17.1, 0.22, 8.6, paints.blue, 23, 4.95, 29));
  overhead(box(16.9, 0.04, 8.4, paints.white, 23, 4.82, 29));
  for (const x of [17, 29]) {
    for (const z of [26.4, 31.6]) {
      cylinder(0.14, 0.14, 4.9, paints.white, x, 2.45, z);
      block(x - 0.2, x + 0.2, z - 0.2, z + 0.2);
    }
  }
  for (const x of [19, 23, 27]) {
    lamp(x, 4.8, 29, 0.9, 2.4);
  }

  const dispenser = (x, z) => {
    roundedBox(0.7, 1.7, 0.55, 0.05, paints.blue, x, 1.03, z);
    box(0.5, 0.4, 0.03, paints.black, x, 1.5, z + 0.28);
    box(0.36, 0.14, 0.02, paints.glow, x, 1.54, z + 0.3);
    box(0.5, 0.4, 0.03, paints.black, x, 1.5, z - 0.28);
    box(0.72, 0.12, 0.57, paints.yellow, x, 1.92, z);
    for (const side of [-1, 1]) {
      const hose = [
        [x + side * 0.35, 1.4, z],
        [x + side * 0.52, 1.1, z],
        [x + side * 0.5, 0.5, z + 0.1],
        [x + side * 0.38, 0.9, z + 0.16],
      ];
      tube(hose, 0.022, paints.black, 20);
    }
  };
  for (const x of [20, 26]) {
    box(1.2, 0.18, 3.6, paints.plinth, x, 0.09, 29);
    block(x - 0.6, x + 0.6, 27.2, 30.8);
    dispenser(x, 28);
    dispenser(x, 30);
  }
  wall("x", 36, 10, 38, 1.2, paints.white, paints.white);
  wall("z", 38, 14, 36, 1.2, paints.white, paints.white);
  box(4.6, 3.2, 3.4, paints.white, 35.4, 1.6, 17);
  box(4.7, 0.4, 3.5, paints.blue, 35.4, 3.2, 17);
  box(3.6, 1.7, 0.05, paint("#9fd0e6"), 35.2, 1.4, 18.72);
  block(33.1, 37.8, 15.2, 18.8);
  picture(3.2, 0.4, words("Station 14", 96, "#ffffff", 768, 96, 800), 35.4, 3.2, 18.77);

  /* ---------- price sign with the stock, dashboard ---------- */

  box(0.3, 4.4, 0.3, paints.darkSteel, 12.4, 2.2, 33.4);
  box(2, 2.6, 0.25, paints.deepBlue, 12.4, 3.9, 33.4);
  block(12.1, 12.7, 33.1, 33.7);
  const drawStock = (ctx, width, height) => {
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, height);
    write(ctx, "Stock today", 30, 66, 44, 800, "#fff");
    fuel.tanks.forEach(({ name, litres, capacity }, i) => {
      write(ctx, name, 30, 130 + i * 130, 34, 600, "#bfe0f5");
      write(ctx, Math.round((litres / capacity) * 100) + "%", 30, 196 + i * 130, 62, 800, "#fff", EXPANDED);
    });
  };
  picture(1.9, 2.47, liveTexture("fuel", drawStock, 400, 520), 12.4, 3.9, 33.26, Math.PI);
  const dashboard = liveTexture("fuel", DASHBOARDS.fuel);
  wallBoard({ x: 22, y: 3.4, z: 14.2, angle: 0, width: 6.4, height: 3.6, texture: dashboard });
  clickArea("fuel", "Open Fintech Fuel", openFuel, 22, 3, 14.6, 6.4, 3.8, 0.8);

  /* ---------- cars come in, fill up and leave; every fill lowers a tank ---------- */

  const windowPaint = paint("#1d262c");
  const LANES = [17.6, 23, 28.4];
  /** Seconds of one round: drive in, stand, drive out, stay away. */
  const TIMES = { stopped: 4, filled: 12, leaves: 13, gone: 18.2, again: 26 };

  const car = (color, lane, secondsAhead) => {
    const group = new THREE.Group();
    group.userData.moves = true;
    group.userData.place = "fuel";
    group.rotation.y = Math.PI;
    scene.add(group);
    const addTo = (parent) => (geometry, material, x, y, z) => add(geometry, material, x, y, z, parent);
    GFX.addCar(addTo(group), {
      paint: paint(color, "metal"),
      glass: windowPaint,
      dark: paints.black,
      frontLamp: glow("#fff6d8"),
      rearLamp: glow("#a52a22"),
    });
    const wheels = [];
    for (const x of [-0.79, 0.79]) {
      for (const z of [-1.3, 1.32]) {
        const wheel = new THREE.Group();
        wheel.position.set(x, 0.33, z);
        wheel.userData.separate = true;
        group.add(wheel);
        GFX.addWheel(addTo(wheel), 0, 0, 0, 0.33, 0.22, paints.black, paints.steel);
        wheels.push(wheel);
      }
    }
    let seconds = secondsAhead;
    let hasFilled = false;
    animations.push((time, delta) => {
      if (!world.isRoomVisible("fuel")) {
        return;
      }
      seconds = (seconds + delta) % TIMES.again;
      const drivesIn = seconds < TIMES.stopped;
      const drivesOut = seconds >= TIMES.leaves;
      let z = 29;
      if (drivesIn) {
        z += 15 * (1 - seconds / TIMES.stopped) ** 2;
      } else if (drivesOut) {
        z += 15 * Math.min(1, (seconds - TIMES.leaves) / 5) ** 2;
      }
      group.position.set(LANES[lane], 0, z);
      group.rotation.y = drivesOut ? 0 : Math.PI;
      group.visible = seconds < TIMES.gone;
      if (drivesIn || drivesOut) {
        wheels.forEach((wheel) => (wheel.rotation.x += delta * 9));
      }
      if (drivesIn) {
        hasFilled = false;
      } else if (!hasFilled && seconds > TIMES.filled && !drivesOut) {
        hasFilled = true;
        fuel.sell(lane, 38 + Math.random() * 12);
        fuel.cars++;
      }
    });
  };
  car("#b33a31", 0, 2);
  car("#e3e8ec", 1, 11);
  car("#2b5b8a", 2, 19);

  const tankLorry = (x, z) => {
    const lorry = new THREE.Group();
    lorry.position.set(x, 0, z);
    scene.add(lorry);
    box(2.1, 1.9, 1.8, paints.blue, 0, 1.35, 3.6, lorry);
    box(1.9, 0.7, 0.06, paint("#22313d", "metal"), 0, 1.75, 4.52, lorry);
    const tank = cylinder(1.05, 1.05, 5.4, paints.steel, 0, 1.75, -0.2, lorry, 32);
    tank.rotation.x = Math.PI / 2;
    tank.userData.separate = true;
    box(1.6, 0.25, 7.6, paints.dark, 0, 0.62, 0.8, lorry);
    for (const wheelZ of [-2.2, -1.2, 3.4]) {
      for (const wheelX of [-0.85, 0.85]) {
        cylinder(0.48, 0.48, 0.34, paints.black, wheelX, 0.48, wheelZ, lorry, 20).rotation.z = Math.PI / 2;
      }
    }
    block(34.4, 36.8, 24.6, 32.2);
    const order = () => {
      fuel.deliver();
      UI.toast("Delivery received. Look down through the glass: the tanks are filling.");
    };
    clickArea("fuel", "Order a delivery for all tanks", order, 35.2, 1.6, 28, 3.4, 3, 7.6);
  };
  tankLorry(35.6, 27.5);

  /* ---------- what one sees over the low wall: open land, buildings far away, the sky ---------- */

  world.outside = new THREE.Group();
  world.outside.userData = { separate: true, moves: true, place: "fuel" };
  scene.add(world.outside);
  const ground = (west, east, north, south, y, material) => {
    const geometry = new THREE.PlaneGeometry(east - west, south - north);
    const area = add(geometry, material, (west + east) / 2, y, (north + south) / 2, world.outside);
    area.rotation.x = -Math.PI / 2;
  };
  ground(-190, 240, 36, 250, -0.12, paint("#9a8a6c", "earth"));
  ground(38, 240, -180, 36, -0.12, paint("#9a8a6c", "earth"));
  ground(-186, 234, 41.5, 50.5, -0.07, paint("#5f6163", "asphalt"));
  const WALL_COLORS = ["#b9b2a4", "#a8a396", "#c4bcac"];
  [
    [-40, 96, 18, 9],
    [-8, 112, 24, 13],
    [22, 98, 14, 7],
    [44, 118, 26, 16],
    [78, 92, 18, 8],
    [104, 70, 16, 10],
    [112, 34, 20, 12],
    [-66, 72, 14, 7],
    [96, 8, 18, 9],
  ].forEach(([x, z, width, height], i) => {
    box(width, height, 12, paint(WALL_COLORS[i % 3], "render"), x, height / 2, z, world.outside);
    for (let storey = 0; storey < height / 3 - 1; storey++) {
      box(width * 0.86, 1.1, 12.1, paint("#59656c"), x, 2 + storey * 3, z, world.outside);
    }
  });
  const skyMaterial = shining("#cfdde6", { side: THREE.BackSide });
  world.sky = add(new THREE.SphereGeometry(330, 32, 20), skyMaterial, 24, 0, 30, world.outside);
  world.sky.userData.separate = true;
  world.sky.renderOrder = 9;

  const attendant = { skin: 3, shirt: "#0a78b8" };
  walkingPerson("fuel", 24.6, 26, attendant, { hello: "The tanks are under the glass" }, [
    { at: [23, 25.4], wait: 4, face: 0 },
    { at: [18.4, 25.6], wait: 4, face: 0 },
    { at: [28.2, 25.6], wait: 4, face: 0 },
    { at: [24, 24.6], wait: 2 },
  ]);
};
