/** TWIN LAB: a real pump and beside it its digital twin, which changes colour when the pump wears out. */
ROOM_BUILDERS.twinLab = (kit) => {
  const { world, scene, rooms, paints, add, box, cylinder, tube, block, clickArea, animations } = kit;
  const { drawnTexture, picture, words, shining, floor, ceiling, lamp, wall, roomSign } = kit;
  const { liveScreen, screenshotFrame, pumpModel, pumpShake, pulses, videoSign, walkingPerson } = kit;
  const { paint, glow } = GFX;
  const { COLORS, font, wrappedText } = DRAW;
  const { write, EXPANDED } = BOARD_PARTS;
  const isVisible = () => world.isRoomVisible("twin");
  const REAL = [29.6, -20];
  const TWIN = [36.6, -20];

  videoSign("twin", "apx", 33.1, 0.72, -25.8, 0);
  floor(rooms.twin.bounds, "#515c64", "carpet");
  ceiling(rooms.twin.bounds, 4.6, paint("#59646b"));
  wall("x", -26, 24, 44, 4.6, paints.white, paints.dark);
  wall("z", 44, -26, -14, 4.6, paints.dark, paints.white);
  for (const x of [28, 34, 40]) {
    lamp(x, 4.6, -17, 3, 0.1);
  }
  wall("x", -14.2, 24, 37.2, 4.6, paints.dark, paints.factoryWall);
  wall("x", -14.2, 39.8, 44, 4.6, paints.dark, paints.factoryWall);
  roomSign("twin", 38.5, 3.2, -13.8, 0, COLORS.ink);
  roomSign("factory", 38.5, 3.2, -14.42, Math.PI, "#fff");

  /* ---------- the real pump ---------- */

  const standOn = ([x, z], material) => {
    cylinder(1.9, 2.05, 0.25, material, x, 0.12, z, scene, 48);
  };
  const keepClear = ([x, z]) => block(x - 1.8, x + 1.8, z - 1.8, z + 1.8);

  standOn(REAL, paints.plinth);
  const pump = new THREE.Group();
  pump.position.set(REAL[0], 0.25, REAL[1]);
  scene.add(pump);
  const shaft = pumpModel(pump, 1.55);
  animations.push((time, delta) => {
    if (isVisible()) {
      shaft.rotation.x += delta * 9;
      pump.position.x = REAL[0] + pumpShake(time);
    }
  });
  keepClear(REAL);

  /* ---------- the digital twin: the same pump as lines of light ---------- */

  standOn(TWIN, paints.dark);
  const ring = add(new THREE.TorusGeometry(1.75, 0.035, 8, 64), glow("#35c4ff"), TWIN[0], 0.28, TWIN[1]);
  ring.userData.separate = true;
  ring.rotation.x = Math.PI / 2;
  keepClear(TWIN);
  const twin = new THREE.Group();
  twin.userData.place = "twin";
  twin.position.set(TWIN[0], 0.55, TWIN[1]);
  scene.add(twin);
  const template = new THREE.Group();
  pumpModel(template, 1.55);
  template.updateMatrixWorld(true);
  const lineMaterial = new THREE.LineBasicMaterial({ color: "#35c4ff", transparent: true, opacity: 0.95 });
  const surfaceMaterial = shining("#0A78B8", { transparent: true, opacity: 0.13, depthWrite: false });
  template.traverse((part) => {
    if (part.isMesh) {
      const geometry = part.geometry.clone().applyMatrix4(part.matrixWorld);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 28), lineMaterial);
      twin.add(edges, new THREE.Mesh(geometry, surfaceMaterial));
    }
  });
  const GOOD = new THREE.Color("#35c4ff");
  const WORN = new THREE.Color("#ffb13d");
  const BAD = new THREE.Color("#ff5a45");
  animations.push((time) => {
    if (isVisible()) {
      const { wear } = PLANT;
      twin.rotation.y = time * 0.25;
      twin.position.y = 0.55 + Math.sin(time * 1.2) * 0.05;
      lineMaterial.color.copy(GOOD).lerp(wear > 0.6 ? BAD : WORN, Math.min(1, wear * 1.3));
      ring.material.color.copy(lineMaterial.color);
    }
  });

  const cable = [
    [36.6, 0.35, -20],
    [34.6, 0.2, -20],
    [33.1, 0.2, -20],
    [31.6, 0.2, -20],
    [29.6, 0.4, -20],
  ];
  const cables = [tube(cable, 0.04, paints.cable, 40)];
  pulses(cables, { perCable: 5, size: 0.07, speed: 0.35, roomId: "twin", isVisible });
  picture(2.6, 0.42, words("Real pump", 90, "#ffffff", 800, 130), REAL[0], 3.1, REAL[1]);
  picture(2.6, 0.42, words("Digital twin", 90, "#7fd4ff", 800, 130), TWIN[0], 3.4, TWIN[1]);

  /* ---------- boards ---------- */

  liveScreen("twin", DASHBOARDS.pump, 33.1, 2.5, -25.8, 0, 5.2);
  const openApx = () => PANELS.product("apx");
  clickArea("twin", "Open Asset Performance X", openApx, 33.1, 2.4, -25.3, 5.2, 3, 1);
  screenshotFrame("twin", "apx", 0, 27.2, 2.5, -25.84, 0, 4.2);
  const PERFORMANCE =
    "Does the pump deliver what it should at this flow? Physics and the maker's data give the expected value.";
  const HEALTH =
    "Does it behave as it normally does? A model learned from healthy history looks for unusual vibration and temperature.";
  const twoQuestions = drawnTexture(1024, 640, (ctx, width, height) => {
    ctx.fillStyle = "#0c2a3e";
    ctx.fillRect(0, 0, width, height);
    write(ctx, "Two questions", 50, 100, 64, 800, "#fff", EXPANDED);
    const question = (name, text, y) => {
      write(ctx, name, 50, y, 40, 700, "#7fd4ff");
      ctx.font = font(33, 450);
      ctx.fillStyle = "#e4eff7";
      wrappedText(ctx, text, 50, y + 48, width - 100, 42);
    };
    question("Performance", PERFORMANCE, 190);
    question("Health", HEALTH, 370);
  });
  box(4.1, 2.65, 0.08, paints.black, 39.6, 2.5, -25.8);
  picture(3.95, 2.47, twoQuestions, 39.6, 2.5, -25.74);

  /* ---------- console for the what-if ---------- */

  box(1.2, 0.95, 0.6, paints.dark, 33.1, 0.47, -17.2);
  box(1.1, 0.04, 0.5, glow("#1f5d7c"), 33.1, 0.97, -17.2).rotation.x = 0.2;
  block(32.4, 33.8, -17.6, -16.8);
  const openWhatIf = () => PANELS.twinWhatIf();
  clickArea("twin", "Try a What-if on the twin", openWhatIf, 33.1, 1, -17.2, 1.8, 1.5, 1.4);
  clickArea("twin", "Wear the real pump down", openApx, REAL[0], 1.1, REAL[1], 3.4, 2.2, 3.4);
  clickArea("twin", "Look at the twin", openWhatIf, TWIN[0], 1.3, TWIN[1], 3.4, 2.6, 3.4);

  const engineer = { skin: 1, shirt: "#e9eef2", longSleeves: true, tablet: true };
  walkingPerson("twin", 31, -17, engineer, { speed: 0.8, hello: "The twin knows what is normal" }, [
    { at: [31.4, -17], wait: 6, face: 2.6 },
    { at: [35, -17.2], wait: 5, face: 0.5 + Math.PI },
    { at: [38.8, -16.4], wait: 2 },
  ]);
};
