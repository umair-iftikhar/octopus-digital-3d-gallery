/** OFFICE: the head office with its video wall, desks and meeting table. */
FIELD_PARTS.office = (kit) => {
  const { world, paints, add, box, cylinder, block, clickArea, drawnTexture, picture } = kit;
  const { sign, liveTexture, standingPerson, walkingPerson } = kit;
  const { paint, glow } = GFX;
  const { COLORS } = DRAW;

  const [WEST, EAST, NORTH, SOUTH] = [12, 46, 14, 36];
  const WIDTH = EAST - WEST;
  const DEPTH = SOUTH - NORTH;
  const MIDDLE = 29;
  const WALL = paint("#e2dfd7");
  const CARPET = paint("#37474f", "carpet");

  /* ---------- building ---------- */

  GFX.addFlatFace({
    piece: "officeFloor",
    corner: [WEST, 0.05, SOUTH],
    across: [WIDTH, 0, 0],
    up: [0, 0, -DEPTH],
    material: paint("#aaa79f", "tile"),
    detail: 7,
  });
  GFX.addFlatFace({
    piece: "officeCeiling",
    corner: [WEST, 4.96, NORTH],
    across: [WIDTH, 0, 0],
    up: [0, 0, DEPTH],
    material: paint("#e6e5e0", "tile"),
    detail: 3,
  });
  box(WIDTH, 5, 0.3, WALL, MIDDLE, 2.5, SOUTH);
  block(WEST, EAST, SOUTH - 0.2, SOUTH + 0.2);
  for (const x of [WEST, EAST]) {
    box(0.3, 5, DEPTH, WALL, x, 2.5, 25);
    block(x - 0.2, x + 0.2, NORTH, SOUTH);
  }

  /* front: walls below and above the windows, pillars between them, and an open door */
  box(8, 0.95, 0.3, WALL, 16, 0.475, NORTH);
  box(20, 0.95, 0.3, WALL, 36, 0.475, NORTH);
  box(WIDTH, 1.55, 0.3, WALL, MIDDLE, 4.22, NORTH);
  block(WEST, 20, NORTH - 0.2, NORTH + 0.2);
  block(26, EAST, NORTH - 0.2, NORTH + 0.2);
  for (const x of [12.2, 15.1, 19.8, 26.2, 31.2, 34.8, 38.4, 42, 45.8]) {
    box(0.4, 2.5, 0.3, WALL, x, 2.2, NORTH);
  }
  box(WIDTH + 1, 0.3, DEPTH + 1, paints.deepBlue, MIDDLE, 5.15, 25).userData.batch = "roof";
  box(WIDTH, 3, DEPTH - 6, paint("#d8d6cf", "render"), MIDDLE, 6.8, 28);
  for (let i = 0; i < 9; i++) {
    box(2.4, 1.7, 0.06, paint("#2c5f80"), 15.6 + i * 3.4, 6.9, 17.95);
  }
  const glass = new THREE.MeshBasicMaterial({
    color: "#8fc1de",
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [from, to] of [
    [12.2, 19.8],
    [26.2, 45.8],
  ]) {
    add(new THREE.PlaneGeometry(to - from, 2.5), glass, (from + to) / 2, 2.2, NORTH);
  }
  for (const z of [19, 25, 31]) {
    for (const x of [18, 29, 40]) {
      box(4, 0.08, 0.4, glow("#ffffff", 12), x, 4.93, z).userData.batch = "lamps";
    }
  }
  sign("Head office", 23, 5.9, 13.8, Math.PI, 6);

  /* ---------- video wall ---------- */

  const wallScreen = (stationId, x, width) => {
    const y = 2.7;
    const height = width * 0.5625;
    box(width + 0.16, height + 0.16, 0.1, paints.black, x, y, 35.75);
    const texture = liveTexture(FIELD_BOARDS[stationId], x, 35);
    texture.userData.whitePaper = true;
    picture(width, height, texture, x, y, 35.68, Math.PI);
    const open = () => PANELS.station(stationId);
    clickArea("office", GAS.stations[stationId].title, open, x, y, 35.3, width, height, 0.9);
    world.stationViews[stationId] = { standAt: [x, 35.7 - width * 0.98], lookAt: [x, y - 0.1, 35.7], texture };
    return texture;
  };
  wallScreen("wall", 29, 7);
  world.chatTexture = wallScreen("chat", 19.6, 5.6);
  wallScreen("fin", 38.4, 5.6);

  /* requests for changes, on the west wall */
  const mocTexture = drawnTexture(1024, 576, FIELD_BOARDS.moc);
  box(0.1, 3.1, 5.3, paints.black, 12.24, 2.6, 24);
  picture(5.1, 2.87, mocTexture, 12.31, 2.6, 24, Math.PI / 2);
  const openChanges = () => PANELS.station("moc");
  clickArea("office", GAS.stations.moc.title, openChanges, 12.7, 2.6, 24, 0.9, 3, 5.2);
  world.stationViews.moc = { standAt: [17.4, 24], lookAt: [12.3, 2.5, 24], texture: mocTexture };

  /* ---------- desks ---------- */

  const screenTexture = drawnTexture(512, 294, FIELD_BOARDS.deskScreen);
  const screenMaterial = new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false });

  const desk = (x, z, worker) => {
    box(3.4, 0.07, 1.2, paints.wood, x, 0.78, z);
    for (const side of [-1.5, 1.5]) {
      box(0.07, 0.76, 1, paints.darkSteel, x + side, 0.38, z);
    }
    for (const side of [-0.8, 0.8]) {
      box(0.9, 0.55, 0.05, paints.black, x + side, 1.24, z + 0.25);
      const screen = picture(0.82, 0.47, screenTexture, x + side, 1.24, z + 0.222, Math.PI);
      screen.material = screenMaterial;
      screen.userData.separate = true;
      box(0.06, 0.2, 0.06, paints.black, x + side, 0.9, z + 0.25);
    }
    GFX.addChair(add, x, z - 1.05, -1, CARPET, paints.darkSteel);
    block(x - 1.75, x + 1.75, z - 1.4, z + 0.65);
    standingPerson(x, z - 1.02, { sitting: true, pants: "#24384c", ...worker });
  };
  desk(20, 23.4, { skin: 0, shirt: "#e9eef2" });
  desk(29, 23.4, { skin: 1, shirt: "#0a78b8" });
  desk(38, 23.4, { skin: 2, shirt: "#6b4a78" });

  /* ---------- meeting table ---------- */

  const meetingTable = (x, z) => {
    box(4.4, 0.08, 1.6, paints.wood, x, 0.76, z);
    for (const side of [-1.7, 1.7]) {
      box(0.1, 0.74, 1.2, paints.darkSteel, x + side, 0.37, z);
    }
    for (const side of [-1, 1]) {
      for (const chair of [-1.4, 0, 1.4]) {
        GFX.addChair(add, x + chair, z + side * 1.25, side, CARPET, paints.darkSteel);
      }
    }
    block(x - 2.3, x + 2.3, z - 1.6, z + 1.6);
    standingPerson(x - 1.4, z - 1.22, {
      sitting: true,
      woman: true,
      hair: "long",
      hairColor: "#2b1a12",
      skin: 1,
      shirt: "#efece6",
      longSleeves: true,
      pants: "#24384c",
    });
    const guest = { sitting: true, skin: 3, shirt: "#2f5f8a", pants: "#24384c", angle: Math.PI };
    standingPerson(x + 1.4, z + 1.22, guest);
  };
  meetingTable(41, 18.3);

  /* ---------- motto on the east wall, plants ---------- */

  const motto = drawnTexture(1440, 416, (ctx, width) => {
    const { write, EXPANDED } = BOARD_PARTS;
    write(ctx, "Wells, plant, rig and city.", 0, 130, 92, 880, COLORS.navy, EXPANDED);
    write(ctx, "One picture.", 0, 240, 92, 880, COLORS.navy, EXPANDED);
    const line = "The same data for the operator, the engineer and the manager.";
    write(ctx, line, 2, 330, 44, 550, "#50657a", { maxWidth: width - 10 });
  });
  picture(9, 2.6, motto, 45.82, 2.7, 23, -Math.PI / 2);
  box(34, 0.5, 0.06, paints.deepBlue, MIDDLE, 0.25, 35.82);
  walkingPerson(33, 20, { shirt: "#1d3557", pants: "#1d3557", skin: 0 }, [
    { at: [32, 20], wait: 6, face: 0 },
    { at: [24, 19.6], wait: 6, face: 0 },
    { at: [36, 20], wait: 5, face: 0 },
  ]);
  for (const [x, z] of [
    [13.4, 34.4],
    [44.6, 34.4],
    [13.4, 15.4],
    [44.6, 15.4],
  ]) {
    cylinder(0.3, 0.22, 0.6, paints.white, x, 0.35, z);
    add(GFX.plantLeaves(24, 1.2), paint("#4c7340"), x, 0.62, z);
    block(x - 0.3, x + 0.3, z - 0.3, z + 0.3);
  }
};
