/** CITY: the town border station, houses with pressure sensors, and streets. */
FIELD_PARTS.city = (kit) => {
  const { world, paints, scene, add, box, cylinder, cylinderAlongX, pipe, block, clickArea, animations } = kit;
  const { flat, fence, handwheel, board, shining, walkingPerson } = kit;
  const { paint } = GFX;

  /* ---------- town border station ---------- */

  flat(76, 96, -22, -7, paints.grey, 0.032);
  fence(76.5, 95.5, -21.5, -7.5, { x: 84.5, halfWidth: 2.4 });
  const line = [
    [80, 0.9, -11],
    [80, 0.9, -15],
    [92, 0.9, -15],
  ];
  pipe(line, 0.22, paints.yellow);
  for (const x of [83, 89]) {
    box(0.5, 0.5, 0.5, paints.red, x, 0.9, -15);
    handwheel(x, 1.5, -15, "y");
    cylinder(0.03, 0.03, 0.5, paints.steel, x, 1.25, -15);
  }
  cylinderAlongX(0.5, 1.4, paints.blue, 86, 0.9, -15);
  for (const x of [82, 87.6]) {
    cylinder(0.12, 0.12, 0.08, paints.white, x, 1.7, -15).rotation.x = Math.PI / 2;
    cylinder(0.03, 0.03, 0.6, paints.steel, x, 1.3, -15);
  }
  block(79.6, 92.4, -15.4, -14.6);
  box(1.1, 1.9, 0.7, paints.white, 93.4, 1, -19);
  box(1.4, 0.05, 0.9, paints.solarPanel, 93.4, 2.8, -19).rotation.x = 0.6;
  cylinder(0.05, 0.05, 0.9, paints.darkSteel, 93.4, 2.3, -19, scene, 8);
  block(92.8, 94, -19.4, -18.6);
  clickArea("city", "Look at the station", () => PANELS.station("tbs"), 86, 1.1, -15, 12, 2.2, 1.6);

  /* ---------- houses; every street corner has a pressure sensor ---------- */

  const WALL_COLORS = ["#e6dccb", "#d8c7ab", "#efe7da", "#cfd6d8"];

  const house = (x, z, height, wallColor) => {
    const front = z - 3.03;
    box(6.4, height, 6, paint(wallColor, "render"), x, height / 2, z);
    box(6.8, 0.2, 6.4, paints.brown, x, height + 0.1, z);
    box(1, 2, 0.06, paints.deepBlue, x - 1.4, 1, front);
    box(1.2, 1, 0.06, paints.window, x + 1.2, 1.8, front);
    for (const side of [-1, 1]) {
      box(0.06, 1, 1.2, paints.window, x + side * 3.2, 1.8, z - 0.8);
      box(0.06, 1, 1.2, paints.window, x + side * 3.2, 1.8, z + 1.4);
    }
    cylinder(0.55, 0.55, 1, paint("#dfe6ea"), x + 1.6, height + 0.75, z + 1.2, scene, 14); /* water tank */
    box(1.5, 0.12, 0.5, paints.concrete, x - 1.4, 0.06, z - 3.3);
    if (height > 4) {
      for (const windowX of [-1.4, 1.2]) {
        box(1.1, 0.9, 0.06, paints.window, x + windowX, height - 1, front);
      }
    }
    block(x - 3.2, x + 3.2, z - 3, z + 3);
  };

  const pressureSensor = (x, z) => {
    cylinder(0.05, 0.05, 0.9, paints.yellow, x, 0.45, z, scene, 8);
    box(0.22, 0.32, 0.16, paints.blue, x, 1, z);
    const lamp = add(new THREE.SphereGeometry(0.16, 10, 8), shining("#35e08a"), x, 1.4, z);
    lamp.userData.separate = true;
    return lamp;
  };

  const lamps = [];
  for (let street = 0; street < 4; street++) {
    for (let row = 0; row < 3; row++) {
      const x = 72 + street * 10.4;
      const z = 17 + row * 12;
      const height = 3 + ((street * 7 + row * 3) % 3) * 1.6;
      house(x, z, height, WALL_COLORS[(street + row) % 4]);
      lamps.push({ lamp: pressureSensor(x + 3.8, z - 3.6), isInTroubledStreet: street === 3 });
    }
  }
  for (let row = 0; row < 4; row++) {
    flat(68, 110, 9.5 + row * 12, 12.3 + row * 12, paints.asphalt, 0.018);
  }
  const GOOD = new THREE.Color("#35e08a");
  const BAD = new THREE.Color("#ff5a45");
  animations.push((time) =>
    lamps.forEach(({ lamp, isInTroubledStreet }, i) => {
      const isBad = isInTroubledStreet && FIELD_BOARDS.isTrouble(GAS.city);
      lamp.material.color.copy(isBad ? BAD : GOOD);
      lamp.scale.setScalar(1 + Math.max(0, Math.sin(time * 2.5 + i)) * (isBad ? 0.9 : 0.35));
    }),
  );
  clickArea("city", "Pressure sensor", () => PANELS.station("net"), 75.8, 1, 13.4, 1.2, 2, 1.2);

  board("net", 72, 5.4, (Math.PI * 3) / 2);
  Object.assign(world.stationViews.net, { standAt: [66.2, 5.4], lookAt: [72, 2.6, 5.4] });
  board("tbs", 90.4, -4.9, 0, 4.8);
  walkingPerson(78, 9, { tablet: true, vest: true, shirt: "#2f5f8a", helmet: "#ffffff", skin: 1 }, [
    { at: [74.6, 12.4], wait: 6, face: 1.8 },
    { at: [84, 11.2], wait: 3 },
    { at: [79, 11], wait: 2 },
  ]);
};
