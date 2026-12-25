/**
 * FACTORY: a filling line that runs, its utilities, and the way of the data from the sensor to the dashboard.
 */
ROOM_BUILDERS.factory = (kit) => {
  const { world, scene, paints, add, box, cylinder, sphere, tube, block, clickArea, animations } = kit;
  const { drawnTexture, picture, floorArea, words, plate, shining, liveTexture } = kit;
  const { pumpModel, pumpShake, pulses, videoSign } = kit;
  const { paint } = GFX;
  const { COLORS, font, wrappedText } = DRAW;
  const { write } = BOARD_PARTS;

  floorArea(32, 0.1, 27.5, 1.5, paint("#f2b51d", "concrete"));
  floorArea(32, 0.1, 27.5, -2.2, paint("#f2b51d", "concrete"));
  floorArea(32, 3.6, 27.5, -0.35, paint("#7f9c8d", "concrete"));

  const tagMachine = createMachineTags(kit);

  /* ---------- filling line ---------- */

  const LINE_Z = 6;
  const LINE_START = 14.2;
  const LINE_LENGTH = 23;
  const CAPPER_X = 24.5;

  box(LINE_LENGTH, 0.12, 0.7, paints.darkSteel, 25.5, 0.95, LINE_Z);
  box(LINE_LENGTH, 0.05, 0.06, paints.steel, 25.5, 1.1, LINE_Z - 0.33);
  box(LINE_LENGTH, 0.05, 0.06, paints.steel, 25.5, 1.1, LINE_Z + 0.33);
  for (let x = 14.5; x < 37; x += 2.2) {
    box(0.1, 0.95, 0.6, paints.darkSteel, x, 0.47, LINE_Z);
  }
  block(14, 37, LINE_Z - 0.4, LINE_Z + 0.4);

  /** Bottles on the belt; behind the capper they have a cap. */
  const bottlesOnBelt = () => {
    const COUNT = 46;
    const outline = [
      [0, 0],
      [0.1, 0],
      [0.1, 0.26],
      [0.04, 0.36],
      [0.04, 0.42],
      [0, 0.42],
    ].map(([radius, y]) => new THREE.Vector2(radius, y));
    const many = (geometry, material) => {
      const instances = new THREE.InstancedMesh(geometry, material, COUNT);
      instances.frustumCulled = false;
      instances.userData.place = "factory";
      scene.add(instances);
      return instances;
    };
    const bottles = many(new THREE.LatheGeometry(outline, 14), paint("#2aa5d8"));
    const caps = many(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), paints.red);
    const matrix = new THREE.Matrix4();
    let beltPosition = 0;
    animations.push((time, delta) => {
      if (PLANT.running) {
        beltPosition += delta * 0.9;
      }
      for (let i = 0; i < COUNT; i++) {
        const x = LINE_START + ((i * 0.5 + beltPosition) % LINE_LENGTH);
        bottles.setMatrixAt(i, matrix.makeTranslation(x, 1.02, LINE_Z));
        caps.setMatrixAt(i, matrix.makeTranslation(x, x > CAPPER_X ? 1.45 : -5, LINE_Z));
      }
      bottles.instanceMatrix.needsUpdate = caps.instanceMatrix.needsUpdate = true;
    });
  };
  bottlesOnBelt();

  const lineMachine = (x, width, name) => {
    box(width, 1, 1.5, paints.plinth, x, 3, LINE_Z);
    box(width, 0.12, 1.52, paints.blue, x, 2.46, LINE_Z);
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        box(0.1, 2.5, 0.1, paints.steel, x + sideX * (width / 2 - 0.05), 1.25, LINE_Z + sideZ * 0.7);
      }
    }
    box(width - 0.2, 1.35, 0.03, paints.glass, x, 1.78, LINE_Z - 0.72);
    picture(width * 0.9, 0.42, words(name, 96, COLORS.ink, 768, 160), x, 3.05, LINE_Z - 0.76, Math.PI);
    block(x - width / 2, x + width / 2, LINE_Z - 0.78, LINE_Z + 0.78);
  };
  lineMachine(19, 3, "Filler");
  lineMachine(25, 2.2, "Capper");
  lineMachine(30.5, 2.4, "Labeller");
  const lineArea = { z: LINE_Z, depth: 1.5, height: 3.5 };
  tagMachine("FL-01", { ...lineArea, x: 19, width: 3, lampAt: [20.3, LINE_Z] });
  tagMachine("CP-01", { ...lineArea, x: 25, width: 2.2, lampAt: [25.9, LINE_Z] });
  tagMachine("LB-01", { ...lineArea, x: 30.5, width: 2.4, lampAt: [31.5, LINE_Z] });

  /* the wheel of the filler and the head of the capper */
  const wheel = new THREE.Group();
  wheel.position.set(19, 2, LINE_Z);
  scene.add(wheel);
  cylinder(0.6, 0.6, 0.12, paints.steel, 0, 0.3, 0, wheel);
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const [x, z] = [Math.cos(angle) * 0.52, Math.sin(angle) * 0.52];
    cylinder(0.03, 0.03, 0.42, paints.darkSteel, x, 0.05, z, wheel, 8);
  }
  const cappingHead = cylinder(0.12, 0.12, 0.5, paints.steel, 25, 1.95, LINE_Z);
  cappingHead.userData.separate = true;
  animations.push((time, delta) => {
    if (PLANT.running) {
      wheel.rotation.y += delta * 1.7;
      cappingHead.position.y = 1.9 + Math.abs(Math.sin(time * 5)) * 0.16;
    }
  });

  /* product tanks */
  for (const x of [16.5, 20]) {
    const z = 10.6;
    cylinder(1.2, 1.2, 3.6, paints.steel, x, 2.6, z, scene, 40);
    sphere(1.2, paints.steel, x, 4.4, z).scale.y = 0.35;
    for (const angle of [0.8, 2.4, 3.9, 5.5]) {
      cylinder(0.07, 0.07, 0.9, paints.darkSteel, x + Math.cos(angle), 0.4, z + Math.sin(angle), scene, 10);
    }
    block(x - 1.15, x + 1.15, z - 1.15, z + 1.15);
  }
  const productPipe = [
    [18.2, 2, 10.6],
    [18.2, 5.2, 10.2],
    [18.6, 5.2, 7],
    [18.9, 3.5, 6.1],
  ];
  tube(productPipe, 0.07, paints.steel, 40);

  /* ---------- robot that puts crates on a pallet ---------- */

  const palletiser = (x, z) => {
    box(1.1, 0.3, 1.1, paints.darkSteel, x, 0.15, z);
    const joint = (parent, y) => {
      const group = new THREE.Group();
      group.position.y = y;
      parent.add(group);
      return group;
    };
    const base = joint(scene, 0.3);
    base.position.set(x, 0.3, z);
    cylinder(0.35, 0.42, 0.5, paints.yellow, 0, 0.25, 0, base);
    const lowerArm = joint(base, 0.5);
    box(0.25, 1.5, 0.3, paints.yellow, 0, 0.7, 0, lowerArm);
    const upperArm = joint(lowerArm, 1.4);
    box(1.6, 0.2, 0.22, paints.yellow, 0.7, 0, 0, upperArm);
    box(0.4, 0.5, 0.4, paints.dark, 1.45, -0.3, 0, upperArm);
    const crate = box(0.5, 0.32, 0.4, paints.blue, 1.45, -0.66, 0, upperArm);
    crate.userData.separate = true;
    block(x - 0.7, x + 0.7, z - 0.7, z + 0.7);
    let work = 0;
    animations.push((time, delta) => {
      if (PLANT.running) {
        work += delta * 0.55;
      }
      base.rotation.y = Math.PI + ((Math.sin(work) + 1) / 2) * 1.9;
      lowerArm.rotation.z = -0.15 - 0.2 * Math.sin(work * 2);
      upperArm.rotation.z = 0.15 + 0.18 * Math.cos(work * 2);
      crate.visible = Math.cos(work) > -0.1;
    });
  };
  palletiser(39, LINE_Z);
  box(1.4, 0.14, 1.2, paints.wood, 39.6, 0.07, 9);
  for (let i = 0; i < 8; i++) {
    const [column, row, layer] = [i % 2, Math.floor(i / 2) % 2, Math.floor(i / 4)];
    box(0.6, 0.32, 0.5, paints.blue, 39.25 + column * 0.65, 0.3 + layer * 0.34, 8.75 + row * 0.53);
  }
  block(38.8, 40.4, 8.3, 9.7);
  tagMachine("PL-01", { x: 39, z: LINE_Z, width: 1.5, depth: 1.5, height: 2.6, lampAt: [40.1, LINE_Z + 0.9] });

  /* ---------- utilities behind the line ---------- */

  const chiller = (x, z) => {
    box(3.4, 0.18, 1.7, paints.darkSteel, x, 0.09, z);
    for (const side of [-0.4, 0.4]) {
      const material = side < 0 ? paints.blue : paints.steel;
      cylinder(0.36, 0.36, 3, material, x, 0.62, z + side).rotation.z = Math.PI / 2;
    }
    box(3.2, 0.5, 1.5, paints.plinth, x, 1.3, z);
    const fans = [-1, 0, 1].map((place) => {
      cylinder(0.46, 0.46, 0.16, paints.darkSteel, x + place, 1.63, z);
      const fan = new THREE.Group();
      fan.position.set(x + place, 1.73, z);
      scene.add(fan);
      for (let blade = 0; blade < 4; blade++) {
        const angle = blade * 1.571;
        const [bladeX, bladeZ] = [Math.cos(angle) * 0.2, Math.sin(angle) * 0.2];
        box(0.38, 0.02, 0.12, paints.black, bladeX, 0, bladeZ, fan).rotation.y = -angle;
      }
      return fan;
    });
    animations.push((time, delta) => fans.forEach((fan) => (fan.rotation.y += delta * 9)));
    box(0.4, 0.6, 0.06, paints.dark, x - 1.2, 1.3, z - 0.78);
    box(0.28, 0.18, 0.02, paints.glow, x - 1.2, 1.42, z - 0.82);
    block(x - 1.75, x + 1.75, z - 0.9, z + 0.9);
    tagMachine("CH-01", { x, z, width: 3.4, depth: 1.7, height: 1.9, lampAt: [x + 1.4, z - 0.6] });
  };
  chiller(25, 11.2);

  const airCompressor = (x, z) => {
    box(2.4, 1.6, 1.5, paints.blue, x, 0.85, z);
    box(2.42, 0.1, 1.52, paints.dark, x, 0.05, z);
    for (let slat = 0; slat < 7; slat++) {
      box(0.9, 0.04, 0.03, paints.dark, x - 0.55, 0.55 + slat * 0.14, z - 0.76);
    }
    box(0.5, 0.4, 0.03, paints.black, x + 0.7, 1.2, z - 0.76);
    box(0.3, 0.16, 0.02, paints.glow, x + 0.7, 1.25, z - 0.78);
    cylinder(0.42, 0.42, 1.9, paints.steel, x + 1.8, 1.05, z);
    block(x - 1.25, x + 2.25, z - 0.8, z + 0.8);
    const airPipe = [
      [x + 1.8, 2, z],
      [x + 1.8, 3.3, z],
      [x + 0.6, 3.6, 8.5],
      [x + 0.5, 3.5, 6.4],
    ];
    tube(airPipe, 0.06, paints.steel, 40);
    tagMachine("AC-01", { x: x + 0.4, z, width: 3.3, depth: 1.5, height: 2.1, lampAt: [x - 0.9, z] });
  };
  airCompressor(30, 11.2);

  const boiler = (x, z) => {
    cylinder(0.95, 0.95, 3, paints.steel, x, 1.35, z, scene, 36).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      cylinder(0.98, 0.98, 0.1, paints.darkSteel, x + side * 1.5, 1.35, z, scene, 36).rotation.z = Math.PI / 2;
      box(0.3, 0.5, 1.5, paints.darkSteel, x + side, 0.25, z);
    }
    cylinder(0.34, 0.34, 0.5, paints.red, x - 1.8, 1.2, z).rotation.z = Math.PI / 2;
    cylinder(0.24, 0.24, 4.4, paints.darkSteel, x + 1, 4.3, z);
    cylinder(0.05, 0.05, 0.5, paints.steel, x - 0.3, 2.5, z, scene, 10);
    block(x - 2.1, x + 1.6, z - 1, z + 1);
    tagMachine("BL-01", { x, z, width: 3.6, depth: 2, height: 2.4, lampAt: [x - 1.1, z] });
  };
  boiler(36, 11.2);

  /* ---------- button that stops the line ---------- */

  const stopButton = (x, z) => {
    box(0.12, 1.05, 0.12, paints.darkSteel, x, 0.52, z);
    box(0.34, 0.34, 0.2, paints.yellow, x, 1.2, z);
    const button = cylinder(0.11, 0.11, 0.1, paints.red, x, 1.2, z - 0.14);
    button.rotation.x = Math.PI / 2;
    button.userData.separate = true;
    block(x - 0.15, x + 0.15, z - 0.15, z + 0.15);
    picture(1.5, 0.38, plate("Stop or start the line", 62, 118), x, 1.65, z - 0.12, Math.PI);
    const label = () => (PLANT.running ? "Stop the filling line" : "Start the filling line");
    const press = () => {
      PLANT.toggleLine();
      button.position.z = z - 0.1;
      setTimeout(() => (button.position.z = z - 0.14), 180);
    };
    clickArea("factory", label, press, x, 1.3, z - 0.1, 1.3, 1.3, 0.7);
  };
  stopButton(22.3, 3.7);

  /* ---------- pump P-101 ---------- */

  const pumpSkid = (x, z) => {
    const skid = new THREE.Group();
    skid.position.set(x, 0, z);
    scene.add(skid);
    const shaft = pumpModel(skid, 1.55);
    animations.push((time, delta) => {
      shaft.rotation.x += delta * 9;
      skid.position.y = pumpShake(time);
    });
    block(x - 1.4, x + 1.4, z - 0.5, z + 0.5);
    const suction = [
      [19.2, 0.85, z],
      [21, 0.85, z],
      [21.4, 0.85, -8.4],
      [21.4, 0.85, -13.7],
    ];
    const discharge = [
      [18.65, 1.9, z],
      [18.65, 3.6, z],
      [18.65, 4.3, -8.4],
      [18.65, 4.4, -13.7],
    ];
    tube(suction, 0.16, paints.steel, 50);
    tube(discharge, 0.14, paints.steel, 50);
    block(21.1, 21.7, -13.8, -7.4);
    picture(1.6, 0.4, plate("Pump P-101", 70, 120), 16.4, 1.35, -6.95);
    box(0.06, 1.2, 0.06, paints.darkSteel, 16.4, 0.6, -7);
    tagMachine("P-101", { x, z, width: 2.9, depth: 1.2, height: 2.1, lampAt: [16.9, -7.9] });
  };
  pumpSkid(18, -7.5);

  /* ---------- utilities layer: sensors and values that can be switched on ---------- */

  world.utilityGroup = new THREE.Group();
  world.utilityGroup.visible = false;
  world.utilityGroup.userData.place = "factory";
  scene.add(world.utilityGroup);
  const readingOf = (id) => PLANT.machine(id).rows[1][1];
  [
    [13.2, -10.5],
    [41.5, -11],
    [41.5, 12],
  ].forEach(([x, z], i) => {
    cylinder(0.04, 0.04, 2.8, paints.steel, x, 1.4, z, world.utilityGroup, 8);
    sphere(0.2, shining("#1D9E75"), x, 2.9, z, world.utilityGroup);
    const read = () => {
      const temperature = 27.4 + i * 0.9 + Math.sin(PLANT.clock / 17 + i) * 0.4;
      const humidity = 54 + i * 3 + Math.sin(PLANT.clock / 23) * 2;
      return ["Hall air", `${temperature.toFixed(1)} °C, ${Math.round(humidity)}%`];
    };
    world.utilityReadings.push({ x, y: 3.5, z, read });
  });
  world.utilityReadings.push(
    { x: 27.4, y: 3.4, z: -13, read: () => ["Main electrical panel", PLANT.totalPower() + " kW"] },
    { x: 36, y: 5.1, z: 11.2, read: () => ["Steam", readingOf("BL-01")], isWarning: true },
    { x: 30.4, y: 4.8, z: 11.2, read: () => ["Compressed air", readingOf("AC-01")] },
    { x: 25, y: 4.6, z: 11.2, read: () => ["Chilled water", readingOf("CH-01")] },
    { x: 18.2, y: 6.2, z: 10.6, read: () => ["Product tanks", "64% and 81%"] },
  );

  /* ---------- energy analysers at the north wall ---------- */

  for (let cabinet = 0; cabinet < 4; cabinet++) {
    const x = 26 + cabinet * 0.92;
    box(0.9, 2.3, 0.6, paints.steel, x, 1.15, -13.5);
    box(0.36, 0.24, 0.03, paints.black, x, 1.75, -13.19);
    box(0.3, 0.17, 0.02, paints.glow, x, 1.75, -13.18);
    box(0.04, 0.3, 0.05, paints.black, x + 0.32, 1.2, -13.18);
  }
  block(25.5, 29.3, -13.85, -13.15);
  picture(3.2, 0.45, words("Energy analysers", 84, COLORS.ink, 1024, 144), 27.4, 2.65, -13.82);
  const openEnergy = () => PANELS.product("ems");
  const analysers = clickArea("factory", "See energy monitoring", openEnergy, 27.4, 1.3, -13.2, 3.8, 2.6, 1.2);
  analysers.userData.product = "ems";

  /* ---------- the way of the data: four numbered posts ---------- */

  const dataPost = (number, x, z, angle) => {
    const { title, text } = GALLERY.journey[number - 1];
    const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
    const numberOnFloor = drawnTexture(256, 256, (ctx) => {
      BOARD_PARTS.dot(ctx, 128, 128, 124, COLORS.blue);
      ctx.textBaseline = "middle";
      write(ctx, number, 128, 138, 170, 900, "#fff", { align: "center" });
    });
    picture(1.6, 1.6, numberOnFloor, x + sine, 0.012, z + cosine).rotation.set(-Math.PI / 2, 0, angle);
    box(0.08, 1, 0.08, paints.darkSteel, x, 0.5, z);
    box(1.5, 0.95, 0.06, paints.dark, x, 1.35, z).rotation.y = angle;
    const explanation = drawnTexture(960, 600, (ctx, width, height) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = COLORS.blue;
      ctx.fillRect(0, 0, width, 150);
      write(ctx, number + "  " + title, 36, 98, 62, 800, "#fff");
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(37, 480);
      wrappedText(ctx, text, 38, 214, width - 76, 50);
    });
    picture(1.44, 0.9, explanation, x + sine * 0.04, 1.35, z + cosine * 0.04, angle);
    block(x - 0.35, x + 0.35, z - 0.35, z + 0.35);
    const open = () => PANELS.journey(number - 1);
    clickArea("factory", "Follow the data: " + title, open, x, 1.3, z, 1.6, 1.8, 1);
  };
  dataPost(1, 16.2, 3.4, Math.PI);

  /* gateway */
  box(1, 1.5, 0.4, paints.plinth, 32.6, 1.5, -13.6);
  box(0.6, 0.5, 0.12, paints.dark, 32.6, 1.7, -13.36);
  for (let light = 0; light < 4; light++) {
    box(0.03, 0.03, 0.02, paints.glow, 32.42 + light * 0.12, 1.85, -13.29);
  }
  for (const x of [32.42, 32.78]) {
    cylinder(0.015, 0.015, 0.4, paints.black, x, 2.1, -13.36, scene, 8);
  }
  block(32.1, 33.1, -13.85, -13.3);
  dataPost(2, 31, -10.8, 0);

  const dataCloud = (x, z) => {
    cylinder(1.5, 1.65, 0.3, paints.plinth, x, 0.15, z, scene, 40);
    block(x - 1.4, x + 1.4, z - 1.4, z + 1.4);
    const cloud = new THREE.Group();
    cloud.position.set(x, 3, z);
    scene.add(cloud);
    const rings = [1.35, 1.05, 0.75].map((radius, i) => {
      const geometry = new THREE.TorusGeometry(radius, 0.045, 10, 64);
      const ring = add(geometry, i % 2 ? paints.steel : paints.blue, 0, 0, 0, cloud);
      ring.userData.separate = true;
      return ring;
    });
    sphere(0.42, paints.deepBlue, 0, 0, 0, cloud);
    const COUNT = 80;
    const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), paints.glow, COUNT);
    cubes.frustumCulled = false;
    cloud.add(cubes);
    const orbits = Array.from({ length: COUNT }, () => ({
      angle: Math.random() * 6.28,
      height: Math.random() * 6.28,
      speed: 0.3 + Math.random(),
    }));
    const matrix = new THREE.Matrix4();
    animations.push((time) => {
      rings.forEach((ring, i) => ring.rotation.set(time * 0.25 * (i + 1) + i, time * 0.18 * (3 - i), 0));
      orbits.forEach(({ angle, height, speed }, i) => {
        const turned = angle + time * speed * 0.7;
        const radius = 0.55 + ((height / 6.28 + time * 0.06) % 1) * 1.1;
        const y = Math.sin(height + time * 0.4) * 0.9 * radius * 0.7;
        cubes.setMatrixAt(i, matrix.makeTranslation(Math.cos(turned) * radius, y, Math.sin(turned) * radius));
      });
      cubes.instanceMatrix.needsUpdate = true;
    });
  };
  dataCloud(34, -6.4);
  dataPost(3, 34, -3.9, 0);

  /** Tablet on a stand: what people type into Digital Log enters the same cloud. */
  const tabletStand = (x, z) => {
    box(0.5, 0.05, 0.5, paints.darkSteel, x, 0.025, z);
    box(0.07, 1.15, 0.07, paints.darkSteel, x, 0.6, z);
    box(0.86, 0.6, 0.05, paints.black, x, 1.42, z).rotation.x = -0.25;
    const screen = drawnTexture(390, 260, (ctx, width, height) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(0, 0, width, 64);
      write(ctx, "Digital Log", 20, 44, 34, 750, "#fff");
      ["E-12", "B-201", "TK-04"].forEach((id, i) => {
        ctx.fillStyle = COLORS.green;
        ctx.fillRect(20, 86 + i * 56, 10, 42);
        write(ctx, id, 46, 118 + i * 56, 30, 650, COLORS.ink);
      });
    });
    picture(0.78, 0.52, screen, x, 1.427, z + 0.035).rotation.x = -0.25;
    block(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
    const open = () => PANELS.product("digitallog");
    const area = clickArea("factory", "See what operators log", open, x, 1.3, z, 1, 1.4, 0.6);
    area.userData.product = "digitallog";
  };
  tabletStand(30.3, -5.6);

  /* ---------- cables; the lights run from the last point to the first ---------- */

  const GATEWAY = [32.6, 2.4, -13.4];
  const CLOUD = [34, 3.5, -6.4];
  const cable = (points, segments) => tube(points, 0.05, paints.cable, segments);
  const cables = [
    cable([GATEWAY, [32.2, 5.6, -12], [30, 6.2, 0], [25, 6.2, 4], [25, 3.6, 6]], 90),
    cable([GATEWAY, [31, 5.4, -12.6], [29, 4.6, -12.8], [29, 2.3, -13.4]], 50),
    cable([GATEWAY, [30, 5.9, -12], [20, 5.6, -9], [17.4, 2, -7.5]], 80),
    cable([CLOUD, [34, 6, -8], [33, 5.4, -12.4], GATEWAY], 60),
    cable(
      [
        [34, 3.2, -6.4],
        [32.4, 3.6, -6.2],
        [30.9, 2.8, -5.8],
        [30.3, 1.75, -5.62],
      ],
      40,
    ),
    ...[-8.4, 0, 8.4].map((z) => cable([[43.7, 5.9, z], [42, 6.6, z * 0.8], [38, 6.3, -5 + z * 0.2], CLOUD], 60)),
  ];
  const isFactoryVisible = () => ["factory", "office"].includes(world.room) || world.visitorMarker.visible;
  pulses(cables, { perCable: 4, size: 0.09, speed: 0.16, roomId: "factory", isVisible: isFactoryVisible });

  /* ---------- dashboards ---------- */

  const dashboard = (draw, z, label, product) => {
    box(0.12, 4.4, 7.64, paints.black, 43.8, 3.7, z);
    picture(7.4, 4.16, liveTexture("factory", draw), 43.72, 3.7, z, -Math.PI / 2);
    const area = clickArea("factory", label, () => PANELS.product(product), 43.4, 3.7, z, 1, 4.16, 7.4);
    area.userData.product = product;
  };
  dashboard(DASHBOARDS.oee, -8.4, "Open the OEE dashboard", "omnioee");
  dashboard(DASHBOARDS.energy, 0, "Open the energy dashboard", "ems");
  dashboard(DASHBOARDS.pump, 8.4, "Open the pump dashboard", "apx");
  const title = words("The same data, live on every screen", 96, "#ffffff", 1900, 130, 800);
  picture(16, 1.1, title, 43.82, 6.75, 0, -Math.PI / 2);
  dataPost(4, 40.6, -3.2, -Math.PI / 2);
  const alarmTexture = liveTexture("factory", DASHBOARDS.alarms, 800, 360);
  box(3.4, 1.6, 0.1, paints.black, 27.5, 4.9, 13.75);
  picture(3.24, 1.458, alarmTexture, 27.5, 4.9, 13.68, Math.PI);

  videoSign("factory", "omnioee", 43.8, 1.05, -8.4, -Math.PI / 2);
  videoSign("factory", "apx", 43.8, 1.05, 8.4, -Math.PI / 2);
};

/**
 * Tags for machines: a coloured pad on the floor, a stack light and an ID label that floats above. Their colour shows
 * the state of the machine.
 * @returns {Function} tagMachine(id, { x, z, width, depth, height, lampAt })
 */
window.createMachineTags = (kit) => {
  const { world, scene, paints, add, cylinder, clickArea, animations, shining } = kit;
  const { font } = DRAW;
  /** From top to bottom: [state, colour when off (a dark version of it), colour when on]. */
  const LAMPS = [
    ["stop", "#B5523F", "#ff5a45"],
    ["slow", "#E3B23C", "#ffc93d"],
    ["run", "#2E8B6A", "#37e39b"],
  ];

  const tagMachine = (id, { x, z, width, depth, height, lampAt: [lampX, lampZ] }) => {
    const padMaterial = shining("#ffffff", { transparent: true, opacity: 0.5, depthWrite: false });
    const pad = add(new THREE.PlaneGeometry(width + 0.7, depth + 0.7), padMaterial, x, 0.014, z);
    pad.rotation.x = -Math.PI / 2;

    cylinder(0.03, 0.03, 0.9, paints.darkSteel, lampX, height + 0.45, lampZ, scene, 8);
    const lamps = LAMPS.map(([state, color, bright], i) => {
      const material = shining("#ffffff");
      cylinder(0.095, 0.095, 0.17, material, lampX, height + 1.32 - i * 0.18, lampZ, scene, 14);
      return { state, material, off: new THREE.Color(color).multiplyScalar(0.22), on: new THREE.Color(bright) };
    });

    const canvas = document.createElement("canvas");
    canvas.width = 192;
    canvas.height = 64;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
    );
    tag.position.set(x, height + 1.75, z);
    tag.renderOrder = 5;
    scene.add(tag);

    const { name } = PLANT.machines.find((machine) => machine.id === id);
    const area = clickArea(
      "factory",
      `${id}, ${name}`,
      () => PANELS.machine(id),
      x,
      height / 2,
      z,
      width + 0.2,
      height,
      depth + 0.2,
    );
    area.userData.machine = id;
    tag.userData = { ...area.userData, height };
    world.machines.push({ id, padMaterial, lamps, tag, canvas, texture, shownState: null });
  };

  const drawTag = (ctx, id, color) => {
    ctx.clearRect(0, 0, 192, 64);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(4, 4, 184, 56, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = font(34, 700);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(id, 96, 34);
  };

  /** Gives pad and label the colour of the state; only when the state has changed. */
  world.paintMachines = () => {
    for (const machine of world.machines) {
      const state = PLANT.shownState(PLANT.machine(machine.id));
      if (machine.shownState !== state) {
        machine.shownState = state;
        const [, color] = PLANT.STATES[state];
        machine.padMaterial.color.set(color);
        drawTag(machine.canvas.getContext("2d"), machine.id, color);
        machine.texture.needsUpdate = true;
      }
    }
  };

  /** A stopped machine blinks. */
  animations.push((time) => {
    const isBlinkOn = time % 0.9 < 0.5;
    for (const { lamps, tag, shownState } of world.machines) {
      const isDark = shownState === "stop" && !isBlinkOn;
      for (const { state, material, on, off } of lamps) {
        material.color.copy(shownState === state && !isDark ? on : off);
      }
      tag.material.opacity = isDark ? 0.45 : 1;
    }
  });

  return tagMachine;
};
