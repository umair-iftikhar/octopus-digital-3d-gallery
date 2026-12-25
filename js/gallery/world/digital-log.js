/** DIGITAL LOG AREA: four checkpoints with QR codes, operators on their rounds and the wall of the supervisor. */
ROOM_BUILDERS.digitalLog = (kit) => {
  const { world, scene, rooms, paints, add, box, cylinder, sphere, tube, block, clickArea, animations } = kit;
  const { drawnTexture, picture, words, shining, floor, ceiling, floorArea, lamp, wall } = kit;
  const { liveScreen, screenshotFrame, pumpModel, videoSign, walkingPerson } = kit;
  const { paint, glow } = GFX;
  const { COLORS } = DRAW;
  const { write } = BOARD_PARTS;

  videoSign("diglog", "digitallog", -17.95, 3.1, 14.2, 0, 1.55);
  floor(rooms.diglog.bounds, "#94968f", "concrete");
  ceiling(rooms.diglog.bounds, 6, paint("#7b8387", "metal"));
  wall("x", 14, -34, -10, 6, paints.white, paints.factoryWall);
  wall("x", 32, -34, -10, 6, paints.factoryWall, paints.white);
  wall("z", -34, 14, 32, 6, paints.white, paints.factoryWall);
  for (let x = -31; x <= -13; x += 6) {
    for (const z of [18, 23, 28]) {
      lamp(x, 5.6, z, 2.6, 0.35);
    }
  }
  floorArea(22, 0.1, -22, 19.1, paint("#f2b51d"));
  floorArea(22, 0.1, -22, 22.1, paint("#f2b51d"));
  floorArea(22, 2.9, -22, 20.6, paint("#7f9c8d"));

  /* ---------- checkpoints ---------- */

  /** QR code on a post. The ring on the floor shows whether the last reading was fine, bad or too long ago. */
  const checkpoint = (id, x, z, side) => {
    const round = PLANT.checkpoint(id);
    const angle = side > 0 ? 0 : Math.PI;
    const standZ = z + side * 0.95;
    box(0.07, 1.05, 0.07, paints.darkSteel, x, 0.52, z);
    box(0.62, 0.62, 0.05, paints.black, x, 1.3, z).rotation.y = angle;
    const texture = drawnTexture(256, 256, (ctx) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 256, 256);
      DRAW.qrCode(ctx, id, 46, 14, 164, 0);
      write(ctx, id, 128, 226, 44, 800, COLORS.ink, { align: "center" });
    });
    picture(0.56, 0.56, texture, x, 1.3, z + side * 0.03, angle);
    block(x - 0.15, x + 0.15, z - 0.15, z + 0.15);
    const material = shining(COLORS.green, { transparent: true, opacity: 0.8 });
    add(new THREE.RingGeometry(0.55, 0.68, 36), material, x, 0.015, standZ).rotation.x = -Math.PI / 2;
    animations.push((time) => {
      const isOverdue = PLANT.isOverdue(round);
      material.color.set(round.bad ? COLORS.red : isOverdue ? "#E3B23C" : COLORS.green);
      material.opacity = round.bad || isOverdue ? 0.5 + 0.4 * Math.sin(time * 5) : 0.75;
    });
    world.checkpoints[id] = [x, standZ];
    const open = () => PANELS.checkpoint(id);
    clickArea("diglog", `Scan ${id} and log a reading`, open, x, 1.2, z + side * 0.2, 1.2, 1.7, 1.2);
  };

  /* boiler feed pump */
  const pump = new THREE.Group();
  pump.position.set(-15, 0, 28);
  scene.add(pump);
  const shaft = pumpModel(pump, 1.5);
  animations.push((time, delta) => {
    if (world.isRoomVisible("diglog")) {
      shaft.rotation.x += delta * 9;
    }
  });
  block(-16.4, -13.6, 27.5, 28.5);
  const pumpDischarge = [
    [-14.4, 1.8, 28],
    [-14.4, 3.2, 28],
    [-14.4, 3.6, 29],
    [-14.4, 3.7, 31.8],
  ];
  const pumpSuction = [
    [-13.9, 0.8, 28],
    [-12.2, 0.8, 28],
    [-11.8, 0.8, 29],
    [-11.8, 0.8, 31.8],
  ];
  tube(pumpDischarge, 0.13, paints.steel, 40);
  tube(pumpSuction, 0.13, paints.steel, 40);
  block(-12.1, -11.5, 28, 32);
  checkpoint("B-201", -16.9, 26.8, -1);

  /* caustic tank with a level gauge */
  const tankPaint = paint("#dfe6ea");
  cylinder(1.5, 1.5, 3.6, tankPaint, -22.5, 2.1, 28.6, scene, 40);
  sphere(1.5, tankPaint, -22.5, 3.9, 28.6).scale.y = 0.28;
  box(3.6, 0.3, 3.6, paints.darkSteel, -22.5, 0.15, 28.6);
  const gauge = box(0.12, 2.6, 0.06, glow("#cfe3ef"), -22.5, 2, 27.05);
  const level = box(0.12, 1, 0.07, glow("#0A78B8"), -22.5, 1.2, 27.03);
  gauge.userData.separate = level.userData.separate = true;
  animations.push(() => {
    const height = (PLANT.checkpoint("TK-04").value / 100) * 2.6;
    level.scale.y = height;
    level.position.y = 0.7 + height / 2;
  });
  block(-24.3, -20.7, 26.8, 30.4);
  checkpoint("TK-04", -20.1, 26.4, -1);

  /* heat exchanger */
  cylinder(0.7, 0.7, 4, paints.blue, -29.5, 1.5, 28.2).rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    cylinder(0.8, 0.8, 0.12, paints.darkSteel, -29.5 + side * 1.7, 1.5, 28.2).rotation.z = Math.PI / 2;
    box(0.3, 0.9, 1, paints.darkSteel, -29.5 + side * 1.1, 0.45, 28.2);
  }
  const exchangerIn = [
    [-30.6, 2.2, 28.2],
    [-30.6, 3.8, 28.2],
    [-30.6, 4, 29.4],
    [-30.6, 4, 31.8],
  ];
  const exchangerOut = [
    [-28.4, 2.2, 28.2],
    [-28.4, 3.4, 28.2],
    [-26.6, 3.6, 28.4],
    [-24, 3.9, 28.6],
  ];
  tube(exchangerIn, 0.13, paints.steel, 30);
  tube(exchangerOut, 0.13, paints.steel, 30);
  block(-31.7, -27.3, 27.4, 29);
  checkpoint("E-12", -29.5, 26.5, -1);

  /* fire station */
  box(1.6, 1.5, 0.3, paints.red, -32.6, 1.5, 16.2);
  for (let i = 0; i < 3; i++) {
    cylinder(0.11, 0.11, 0.5, paint("#d23b30"), -33 + i * 0.4, 0.35, 16.4, scene, 16);
    cylinder(0.03, 0.03, 0.1, paints.black, -33 + i * 0.4, 0.65, 16.4, scene, 8);
  }
  picture(1.4, 0.4, words("Fire station", 90, "#ffffff", 640, 180, 800), -32.6, 1.6, 16.36);
  block(-33.6, -31.6, 15.8, 16.7);
  checkpoint("FX-07", -31.1, 16.6, 1);

  /* ---------- wall of the supervisor, table with tablets ---------- */

  liveScreen("diglog", DASHBOARDS.rounds, -22, 3.1, 14.2, 0, 6.2);
  const openDashboard = () => PANELS.product("digitallog");
  clickArea("diglog", "Open the supervisor dashboard", openDashboard, -22, 3, 14.6, 6.2, 3.6, 0.8);
  screenshotFrame("diglog", "digitallog", 0, -28.6, 2.9, 14.2, 0, 3.4);
  screenshotFrame("diglog", "digitallog", 1, -15.3, 2.9, 14.2, 0, 3.4);
  screenshotFrame("diglog", "digitallog", 2, -33.8, 2.6, 22.5, Math.PI / 2, 3.6);
  box(1.8, 0.08, 0.8, paints.wood, -14.2, 0.92, 17.6);
  for (const x of [-15, -13.4]) {
    box(0.08, 0.9, 0.7, paints.dark, x, 0.45, 17.6);
  }
  block(-15.2, -13.2, 17.1, 18.1);
  const drawTablet = (ctx, width, height) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 26);
    write(ctx, "Round 7", 8, 19, 16, 700, "#fff");
    ctx.fillStyle = COLORS.border;
    for (let line = 0; line < 4; line++) {
      ctx.fillRect(10, 36 + line * 20, 130, 12);
    }
  };
  for (let i = 0; i < 3; i++) {
    const x = -14.75 + i * 0.55;
    box(0.4, 0.02, 0.28, paints.black, x, 0.975, 17.6);
    picture(0.36, 0.24, drawnTexture(180, 120, drawTablet), x, 0.988, 17.6).rotation.x = -Math.PI / 2;
  }
  const startRound = () => PANELS.startRound();
  clickArea("diglog", "Take a tablet and do the round yourself", startRound, -14.2, 1, 17.6, 2, 1.4, 1.2);

  /* ---------- operators on their rounds ---------- */

  /** A reading near the middle of the normal range. */
  const normalReading = ({ low, high }) => {
    const middle = (low + high) / 2;
    const spread = (high - low) * 0.18;
    return Math.round((middle + (Math.random() * 2 - 1) * spread) * 10) / 10;
  };
  const logReading = (id) => (operator) => {
    if (!world.roundsPaused) {
      const round = PLANT.checkpoint(id);
      const value = normalReading(round);
      PLANT.logReading(id, value, operator.options.name);
      operator.say(`${id}: ${value} ${round.unit} logged`, 3);
    }
  };
  const checkStop = (id, face = 0) => ({ at: world.checkpoints[id], wait: 4, action: logReading(id), face });

  walkingPerson(
    "diglog",
    -18,
    20.6,
    { name: "Operator 1", tablet: true, helmet: "#f2b51d", vest: true, shirt: "#2f5f8a", skin: 0 },
    { hello: "Logging my round" },
    [
      { at: [-13, 20.6], wait: 2 },
      { at: [-13.2, 25.2] },
      checkStop("B-201"),
      { at: [-18.4, 24.6] },
      checkStop("TK-04"),
      { at: [-19.6, 20.8], wait: 1 },
    ],
  );
  walkingPerson(
    "diglog",
    -27,
    20.2,
    { name: "Operator 2", tablet: true, helmet: "#ffffff", vest: true, shirt: "#3a5a44", skin: 1 },
    { hello: "No more paper forms" },
    [
      checkStop("E-12"),
      { at: [-26.4, 24.4] },
      { at: [-26.4, 18.4], wait: 1.5 },
      { at: [-31.1, 19.4] },
      checkStop("FX-07", Math.PI),
      { at: [-31.1, 21.5] },
    ],
  );
  walkingPerson(
    "diglog",
    -22,
    17.2,
    { name: "Supervisor", skin: 2, shirt: "#e9eef2", longSleeves: true, helmet: "#ffffff" },
    { speed: 0.8, hello: "All rounds on one screen" },
    [
      { at: [-22.8, 17], wait: 7, face: Math.PI },
      { at: [-19.4, 17.2], wait: 5, face: Math.PI },
      { at: [-24.6, 18], wait: 3 },
    ],
  );
};
