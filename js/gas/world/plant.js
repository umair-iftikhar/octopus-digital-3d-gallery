/** PLANT: separators, amine unit, membranes, dehydration, compressors, tanks, flare, metering and control room. */
FIELD_PARTS.plant = (kit) => {
  const { paints, add, box, cylinder, cylinderAlongX, cylinderAlongZ, sphere, rod, pipe, block, clickArea } = kit;
  const { scene, animations, flat, sign, floatingLabel, board, random, shining, walkingPerson } = kit;
  const { paint } = GFX;
  const { navy } = DRAW.COLORS;

  flat(-1, 67, -58, -11, paint("#a5a29b", "concrete"), 0.015);

  /** Lying tank with round ends. */
  const vessel = (x, z, length, radius) => {
    const y = 2.1;
    const footHeight = y - radius + 0.2;
    cylinderAlongX(radius, length, paints.white, x, y, z);
    for (const side of [-1, 1]) {
      sphere(radius, paints.white, x + (side * length) / 2, y, z).scale.x = 0.55;
      box(0.5, footHeight, radius * 1.5, paints.concrete, x + side * length * 0.3, footHeight / 2, z);
    }
    cylinder(0.16, 0.16, 0.7, paints.steel, x, y + radius + 0.3, z);
    box(0.3, 0.3, 0.3, paints.red, x + 0.8, y + radius + 0.2, z);
    const halfLength = length / 2 + radius * 0.6;
    block(x - halfLength, x + halfLength, z - radius, z + radius);
  };

  /** Standing column with platforms and a ladder. */
  const tower = (x, z, height, radius, material = paints.white) => {
    cylinder(radius, radius, height, material, x, height / 2 + 0.8, z);
    sphere(radius, material, x, height + 0.8, z).scale.y = 0.6;
    cylinder(radius * 1.12, radius * 1.3, 0.9, paints.concrete, x, 0.45, z);
    for (let y = 3.5; y < height; y += 4.2) {
      const rail = new THREE.TorusGeometry(radius + 0.45, 0.03, 5, 26);
      add(rail, paints.yellow, x, y + 1, z).rotation.x = Math.PI / 2;
      cylinder(radius + 0.62, radius + 0.62, 0.06, paints.darkSteel, x, y, z);
    }
    const ladderZ = z + radius + 0.18;
    for (const toSide of [-0.2, 0.2]) {
      rod([x + toSide, 0.6, ladderZ], [x + toSide, height, ladderZ], 0.025, paints.yellow);
    }
    for (let y = 1; y < height; y += 0.5) {
      rod([x - 0.2, y, ladderZ], [x + 0.2, y, ladderZ], 0.016, paints.yellow);
    }
    block(x - radius - 0.3, x + radius + 0.3, z - radius - 0.3, z + radius + 0.4);
  };

  /* ---------- pipe rack ---------- */

  for (let x = 8; x <= 62; x += 6) {
    for (const z of [-33.5, -30.5]) {
      box(0.22, 5.2, 0.22, paints.darkSteel, x, 2.6, z);
    }
    box(0.2, 0.22, 3.3, paints.darkSteel, x, 4, -32);
    box(0.2, 0.22, 3.3, paints.darkSteel, x, 5.2, -32);
    block(x - 0.15, x + 0.15, -33.7, -33.3);
    block(x - 0.15, x + 0.15, -30.7, -30.3);
  }
  const LOWER = 4.25;
  const UPPER = 5.45;
  [
    [LOWER, -33, 0.16, "steel"],
    [LOWER, -32.4, 0.2, "yellow"],
    [LOWER, -31.7, 0.13, "steel"],
    [LOWER, -31.1, 0.16, "green"],
    [UPPER, -32.9, 0.22, "steel"],
    [UPPER, -32.1, 0.14, "red"],
    [UPPER, -31.3, 0.18, "white"],
  ].forEach(([y, z, radius, color]) => cylinderAlongX(radius, 56, paints[color], 35, y, z));

  /* ---------- inlet separators ---------- */

  vessel(9, -20, 5.5, 1.1);
  vessel(9, -25, 5.5, 1.1);
  sign("Inlet separators", 5.2, 2.6, -17.6, 0, 3, navy, 0.1);
  const inlet = [
    [12, 0.7, -13.4],
    [12, 0.7, -17],
    [9, 0.7, -17],
    [9, 3.3, -17],
    [9, 3.3, -20],
  ];
  pipe(inlet, 0.22, paints.yellow);

  /* ---------- amine unit ---------- */

  const ABSORBERS = [19, 24.5, 30];
  ABSORBERS.forEach((x) => tower(x, -41, 13, 1));
  tower(36, -42, 10, 0.8, paints.steel); /* regenerator */
  ABSORBERS.forEach((x, i) => sign("Absorber " + "ABC"[i], x, 2.9, -39.86, 0, 1.7, navy, 2.8));

  /** Absorber B: bubbles show the foam, a ring that moves up and down shows the scan of the model. */
  const foamInAbsorber = (x, z) => {
    const geometry = new THREE.SphereGeometry(0.2, 10, 8);
    const material = shining("#fff4d8", { transparent: true, opacity: 0.85 });
    const bubbles = [];
    for (let i = 0; i < 34; i++) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.separate = true;
      scene.add(mesh);
      bubbles.push({ mesh, angle: random() * 6.28, start: random(), speed: 0.4 + random() });
    }
    const ring = add(new THREE.TorusGeometry(1.35, 0.09, 8, 40), shining("#35c4ff"), x, 6, z);
    ring.rotation.x = Math.PI / 2;
    ring.userData.separate = true;

    animations.push((time) => {
      const risk = GAS.foamRisk / 100;
      ring.material.color.set(risk >= 0.75 ? "#ff5a45" : risk > 0.33 ? "#ffb13d" : "#35c4ff");
      ring.position.y = 3 + ((time * 1.6) % 10);
      const isFoaming = risk > 0.25;
      for (const { mesh, angle, start, speed } of bubbles) {
        mesh.visible = isFoaming;
        if (isFoaming) {
          const rise = (time * 0.12 * speed + start) % 1;
          const turned = angle + time * 0.3;
          const y = 1.5 + rise * (3 + risk * 10);
          mesh.position.set(x + Math.cos(turned) * 1.25, y, z + Math.sin(turned) * 1.25);
          mesh.scale.setScalar(0.5 + risk * 0.9);
        }
      }
    });
  };
  foamInAbsorber(24.5, -41);

  const pump = (x, z) => {
    box(2.6, 0.24, 1.1, paints.darkSteel, x, 0.14, z);
    cylinderAlongX(0.36, 1.2, paints.blue, x - 0.55, 0.75, z);
    for (let rib = 0; rib < 5; rib++) {
      cylinderAlongX(0.4, 0.05, paints.blue, x - 1 + rib * 0.22, 0.75, z);
    }
    cylinderAlongZ(0.42, 0.34, paints.steel, x + 0.75, 0.72, z);
    cylinderAlongX(0.15, 0.5, paints.steel, x + 1.1, 0.72, z);
    cylinder(0.14, 0.14, 0.8, paints.steel, x + 0.75, 1.4, z);
    block(x - 1.4, x + 1.4, z - 0.6, z + 0.6);
  };
  const PUMPS = [17.5, 22, 26.5];
  PUMPS.forEach((x) => pump(x, -36));
  PUMPS.forEach((x, i) => {
    const getValues = () => {
      const wear = i ? 0.08 : GAS.wear;
      const efficiency = FIELD_BOARDS.pumpEfficiency(wear) + "% efficiency";
      return ["Amine pump " + "ABC"[i], efficiency, FIELD_BOARDS.isTrouble(wear)];
    };
    floatingLabel(x, 2.6, -36, getValues, 2);
  });
  clickArea("plant", "Look at the amine pumps", () => PANELS.station("pumps"), 22, 1, -36, 12, 2.2, 1.6);
  clickArea("plant", "Look at the absorbers", () => PANELS.station("amine"), 24.5, 3, -41, 14, 6, 3);

  for (const x of ABSORBERS) {
    const amineIn = [
      [x - 1.4, LOWER, -33],
      [x - 1.4, LOWER, -40.2],
      [x - 1.4, 1.9, -40.2],
      [x - 1.4, 1.9, -41],
      [x - 0.9, 1.9, -41],
    ];
    const gasOut = [
      [x + 1.3, UPPER, -32.9],
      [x + 1.3, UPPER, -38.6],
      [x + 1.3, 14.4, -38.6],
      [x + 1.3, 14.4, -41],
      [x, 14.4, -41],
      [x, 13.6, -41],
    ];
    pipe(amineIn, 0.13, paints.steel);
    pipe(gasOut, 0.12, paints.yellow);
  }
  const fromRegenerator = [
    [36, 10.6, -42],
    [36, 11.4, -42],
    [36, 11.4, -38.8],
    [36, LOWER, -38.8],
    [36, LOWER, -33],
  ];
  pipe(fromRegenerator, 0.12, paints.green);
  for (let i = 0; i < 3; i++) {
    const x = 18.6 + i * 4.5;
    const fromPump = [
      [x, 0.72, -36],
      [x + 0.7, 0.72, -36],
      [x + 0.7, LOWER, -36],
      [x + 0.7, LOWER, -33],
    ];
    pipe(fromPump, 0.08, paints.steel);
  }
  const toMembranes = [
    [11.4, 0.8, -54.6],
    [10.6, 0.8, -54.6],
    [10.6, 0.8, -45.4],
    [10.6, LOWER, -45.4],
    [10.6, LOWER, -33],
  ];
  const betweenMembranes = [
    [29.6, 0.8, -54.6],
    [30.4, 0.8, -54.6],
    [30.4, 0.8, -51.2],
    [29.6, 0.8, -51.2],
  ];
  const toDehydration = [
    [43, 8.6, -42.6],
    [43, 9.2, -42.6],
    [43, 9.2, -38.4],
    [43, UPPER, -38.4],
    [43, UPPER, -32.9],
  ];
  pipe(toMembranes, 0.14, paints.steel);
  pipe(betweenMembranes, 0.12, paints.steel);
  pipe(toDehydration, 0.1, paints.yellow);
  block(10.4, 10.8, -54.8, -45.2);

  /* ---------- CO2 membranes: four trains of twelve tubes; train 3 needs new elements soon ---------- */

  for (let train = 0; train < 4; train++) {
    const x = 15.5 + (train % 2) * 10;
    const z = -54.6 + Math.floor(train / 2) * 3.4;
    const color = train === 2 ? paints.orange : paints.white;
    for (let column = 0; column < 4; column++) {
      for (let level = 0; level < 3; level++) {
        cylinderAlongX(0.17, 7.6, color, x, 0.7 + level * 0.52, z - 0.9 + column * 0.6, scene, 12);
      }
    }
    for (const toSide of [-3.4, 0, 3.4]) {
      box(0.12, 2.1, 2.5, paints.darkSteel, x + toSide, 1.05, z);
    }
    block(x - 4, x + 4, z - 1.3, z + 1.3);
  }
  sign("CO₂ membranes", 20.5, 2.7, -49.3, 0, 3, navy, 0.1);
  clickArea("plant", "Look at the membranes", () => PANELS.station("membrane"), 20.5, 1.2, -49.7, 17, 2.4, 1);

  /* ---------- glycol dehydration ---------- */

  box(7, 0.25, 4, paints.darkSteel, 45, 0.15, -42);
  tower(43, -42.6, 8, 0.6, paints.white);
  cylinderAlongX(0.7, 3.4, paints.steel, 46.4, 1.5, -42.6);
  cylinder(0.22, 0.22, 3.6, paints.darkSteel, 47.6, 3.8, -42.6);
  box(0.8, 1.4, 0.5, paints.white, 48, 1, -40.6);
  cylinder(0.3, 0.3, 1.1, paints.yellow, 45, 0.9, -40.7);
  block(41.5, 48.6, -44, -40.2);
  sign("Glycol dehydration", 46.6, 3.3, -39.7, 0, 3, navy, 0.1);
  const lookAtSkid = () => PANELS.station("teg");
  clickArea("plant", "Look at the dehydration skid", lookAtSkid, 45, 1.6, -41.6, 7.2, 3.4, 3.6);

  /* ---------- compressors under a roof ---------- */

  const compressor = (x, z) => {
    box(6.6, 0.35, 3.4, paints.concrete, x, 0.18, z);
    box(2.6, 1.6, 1.7, paints.green, x - 1.6, 1.2, z);
    cylinderAlongX(0.62, 2.4, paints.steel, x + 1.4, 1.2, z);
    for (const side of [-1, 1]) {
      cylinderAlongZ(0.4, 1.2, paints.darkSteel, x + 1.4, 1.1, z + side * 1.1);
    }
    const flywheel = new THREE.Group();
    flywheel.position.set(x - 1.6, 1.2, z + 0.92);
    flywheel.userData.separate = true;
    scene.add(flywheel);
    add(new THREE.TorusGeometry(0.52, 0.07, 8, 24), paints.yellow, 0, 0, 0, flywheel);
    for (let spoke = 0; spoke < 4; spoke++) {
      box(0.95, 0.08, 0.04, paints.yellow, 0, 0, 0, flywheel).rotation.z = (spoke * Math.PI) / 4;
    }
    animations.push((time, delta) => (flywheel.rotation.z += delta * 8));
    cylinder(0.16, 0.16, 4.6, paints.darkSteel, x - 2.6, 4.2, z);
    block(x - 3.4, x + 3.4, z - 1.8, z + 1.8);
  };
  for (const x of [44, 53, 62]) {
    for (const z of [-28, -17]) {
      box(0.3, 5.2, 0.3, paints.darkSteel, x, 2.6, z);
    }
  }
  box(19.6, 0.18, 12.6, paints.deepBlue, 53, 5.4, -22.5).rotation.x = 0.03;
  compressor(48.4, -23);
  compressor(57.6, -23);
  sign("Compressors", 53, 4.8, -16.1, 0, 3.6);
  const fillCompressorLog = () => PANELS.checklist("comp");
  clickArea("plant", "Fill in the compressor log", fillCompressorLog, 48.4, 1.2, -22.4, 6.6, 2.4, 3);

  /* ---------- tanks and flare ---------- */

  for (const x of [56, 63]) {
    cylinder(2.6, 2.6, 5, paints.white, x, 2.6, -51);
    cylinder(2.7, 2.7, 0.12, paints.darkSteel, x, 5.1, -51);
    block(x - 2.7, x + 2.7, -53.7, -48.3);
  }

  const flare = (x, z) => {
    for (let cable = 0; cable < 3; cable++) {
      const angle = cable * 2.09;
      rod([x + Math.cos(angle) * 2.4, 0, z + Math.sin(angle) * 2.4], [x, 20, z], 0.06, paints.darkSteel);
    }
    cylinder(0.3, 0.36, 24, paints.steel, x, 12, z);
    block(x - 0.6, x + 0.6, z - 0.6, z + 0.6);
    const flames = [
      ["#ffb13d", 1, 3.4],
      ["#ff6a2b", 0.62, 2.3],
      ["#fff1b0", 0.34, 1.3],
    ].map(([color, radius, height]) => {
      const material = shining(color, { transparent: true, opacity: 0.88, fog: false });
      const flame = add(new THREE.ConeGeometry(radius, height, 12), material, x, 24 + height / 2, z);
      flame.userData.separate = true;
      return flame;
    });
    animations.push((time) =>
      flames.forEach((flame, i) => {
        flame.scale.set(1 + Math.sin(time * 9 + i) * 0.12, 1 + Math.sin(time * 7 + i * 2) * 0.16, 1);
        flame.rotation.z = 0.16 + Math.sin(time * 3) * 0.08;
      }),
    );
    const flareLine = [
      [64, 0.6, z - 2],
      [x, 0.6, z - 2],
      [x, 0.6, z - 0.4],
    ];
    pipe(flareLine, 0.2, paints.red);
  };
  flare(78, -52);

  /* ---------- metering ---------- */

  for (let run = 0; run < 3; run++) {
    const z = -13.6 - run * 1.2;
    cylinderAlongX(0.2, 9, paints.yellow, 36.5, 0.9, z);
    cylinderAlongX(0.34, 0.12, paints.darkSteel, 35.4, 0.9, z);
    cylinderAlongX(0.34, 0.12, paints.darkSteel, 35.7, 0.9, z);
    box(0.36, 0.36, 0.36, paints.red, 33.4, 0.9, z);
    box(0.3, 0.42, 0.24, paints.blue, 35.55, 1.7, z);
    rod([35.55, 0.9, z], [35.55, 1.6, z], 0.03, paints.steel);
  }
  for (const x of [33, 40]) {
    box(0.3, 0.7, 3.4, paints.concrete, x, 0.35, -14.8);
  }
  block(32, 41, -16.4, -13.2);
  const showSales = () => ["Sales gas", FIELD_BOARDS.salesGas().toFixed(1) + " MMscfd"];
  floatingLabel(36.5, 3.1, -14.8, showSales, 2.4);
  const tryCalculation = () => PANELS.station("meter");
  clickArea("plant", "Try the flow calculation", tryCalculation, 36.5, 1.1, -14.8, 9, 2, 3.6);
  const salesLine = [
    [41, 0.9, -14.8],
    [69, 0.9, -14.8],
    [74, 0.9, -11],
    [80, 0.9, -11],
  ];
  pipe(salesLine, 0.22, paints.yellow);
  for (let x = 44; x < 72; x += 6) {
    box(0.3, 0.6, 0.8, paints.concrete, x, 0.3, -14.8);
  }
  block(41, 69, -15.2, -14.4);

  /* ---------- control room ---------- */

  box(9, 3.6, 6, paint("#cfc8b9", "render"), 3.6, 1.8, -41);
  box(9.4, 0.2, 6.4, paints.deepBlue, 3.6, 3.7, -41);
  box(1.1, 2.2, 0.08, paints.dark, 1, 1.1, -37.97);
  box(4.4, 1.3, 0.08, paint("#294d66"), 5.2, 2, -37.97);
  block(-1, 8.2, -44, -38);
  sign("Control room", 3.6, 3.1, -37.93, 0, 3);

  /* ---------- boards and people ---------- */

  board("ctrl", 3.6, -33.4, 0, 4.8);
  board("amine", 30, -27.9, 0);
  board("pumps", 16.5, -27.9, 0);
  board("membrane", 31.4, -49.4, 0, 4.8);
  board("teg", 42, -35.6, 0, 4.4);
  board("comp", 47, -10.4, 0, 5);
  board("meter", 36.5, -9.9, 0, 5);
  board("hse", 22, -10.4, 0, 4.8);

  walkingPerson(27, -34, { tablet: true, helmet: "#ffffff", shirt: "#c0632a", skin: 3 }, [
    { at: [29, -34.2], wait: 3 },
    { at: [26.4, -34.4], wait: 6, face: Math.PI },
    { at: [17.6, -34.4], wait: 6, face: Math.PI },
    { at: [22, -34.2], wait: 5, face: Math.PI },
  ]);
  walkingPerson(49, -19, { tablet: true, helmet: "#f2b51d", shirt: "#2f5f8a", skin: 1 }, [
    { at: [48.4, -20.2], wait: 6, face: Math.PI },
    { at: [57, -20.2], wait: 6, face: Math.PI },
    { at: [53, -18.6], wait: 3, face: 0 },
  ]);
  walkingPerson(19, -7, { helmet: "#3d7a52", vest: true, shirt: "#e9eef2", pants: "#24384c", skin: 2 }, [
    { at: [17, -6.6], wait: 5, face: 0.4 },
    { at: [26, -6.4], wait: 2 },
    { at: [20, -7.2], wait: 3 },
  ]);
  walkingPerson(32, -19, { helmet: "#ffffff", shirt: "#c0632a", skin: 0 }, [
    { at: [34, -18.6], wait: 5, face: 0 },
    { at: [40, -18.8], wait: 4, face: 0 },
    { at: [30, -20], wait: 2 },
  ]);
};
