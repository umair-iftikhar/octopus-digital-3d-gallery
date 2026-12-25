/** RIG: the drilling rig with its mast, blowout preventer, mud system, engines, cameras and crew. */
FIELD_PARTS.rig = (kit) => {
  const { paints, add, box, cylinder, cylinderAlongX, cylinderAlongZ, sphere, rod, block, clickArea } = kit;
  const { world, scene, animations, flat, sign, board, shining, standingPerson, walkingPerson } = kit;
  const { drawnTexture, picture } = kit;
  const { paint } = GFX;
  const { navy } = DRAW.COLORS;

  /** Middle of the rig floor; everything below is measured from here. */
  const X = -58;
  const Z = 36;
  const HALF = 4.6; /* half the distance between the legs of the substructure */
  const FLOOR = 6.4; /* height of the rig floor */

  flat(-90, -30, 14, 58, paint("#a08c69", "earth"), 0.012);

  /* ---------- substructure: legs and crosses that carry the rig floor ---------- */

  for (const x of [-HALF, 0, HALF]) {
    for (const z of [-HALF, HALF]) {
      box(0.5, FLOOR, 0.5, paints.yellow, X + x, FLOOR / 2, Z + z);
    }
  }
  const cross = (from, to) => {
    rod([from[0], 0, from[1]], [to[0], FLOOR, to[1]], 0.12, paints.yellow);
    rod([to[0], 0, to[1]], [from[0], FLOOR, from[1]], 0.12, paints.yellow);
  };
  for (const z of [Z - HALF, Z + HALF]) {
    cross([X - HALF, z], [X, z]);
    cross([X, z], [X + HALF, z]);
  }
  for (const x of [X - HALF, X + HALF]) {
    cross([x, Z - HALF], [x, Z + HALF]);
  }
  box(11, 0.35, 11, paints.darkSteel, X, FLOOR + 0.1, Z);
  for (const side of [-1, 1]) {
    for (const height of [0.55, 1.1]) {
      const y = FLOOR + 0.2 + height;
      const edge = side * 5.4;
      rod([X + edge, y, Z - 5.4], [X + edge, y, Z + 5.4], 0.03, paints.yellow);
      rod([X - 5.4, y, Z + edge], [X + 5.4, y, Z + edge], 0.03, paints.yellow);
    }
  }

  /* ---------- mast ---------- */

  const MAST_FOOT = FLOOR + 0.3;
  const MAST_HEIGHT = 33;
  const MAST_TOP = MAST_FOOT + MAST_HEIGHT;
  const CORNERS = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  /** Point on a leg of the mast, which gets narrower to the top. share: 0 at the foot, 1 at the top. */
  const onLeg = ([sideX, sideZ], share) => {
    const halfWidth = 3.1 - 2 * share;
    return [X + sideX * halfWidth, MAST_FOOT + MAST_HEIGHT * share, Z + sideZ * halfWidth];
  };
  CORNERS.forEach((corner) => rod(onLeg(corner, 0), onLeg(corner, 1), 0.14, paints.white));
  const SECTIONS = 11;
  for (let section = 0; section < SECTIONS; section++) {
    const bottom = section / SECTIONS;
    const top = (section + 1) / SECTIONS;
    CORNERS.forEach((corner, i) => {
      const next = CORNERS[(i + 1) % 4];
      const isOpenSide = i === 2 && section < 2; /* here the pipes come in */
      if (!isOpenSide) {
        rod(onLeg(corner, top), onLeg(next, top), 0.06, paints.red);
        rod(onLeg(corner, bottom), onLeg(next, top), 0.045, paints.white);
        rod(onLeg(next, bottom), onLeg(corner, top), 0.045, paints.white);
      }
    });
  }
  box(2.6, 0.8, 2.6, paints.yellow, X, MAST_TOP + 0.3, Z);
  box(3.4, 0.12, 2, paints.darkSteel, X - 1.9, MAST_FOOT + 20, Z);
  /* drill pipes that stand in the mast */
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 3; j++) {
      const foot = [X - 2.6 - j * 0.28, MAST_FOOT, Z - 0.9 + i * 0.24];
      const head = [X - 1.7 - j * 0.1, MAST_FOOT + 20.4, Z - 0.5 + i * 0.13];
      rod(foot, head, 0.055, paints.darkSteel);
    }
  }

  /** Top drive that goes up and down on its cables and turns the drill string. */
  const topDrive = () => {
    const group = new THREE.Group();
    group.userData.separate = true;
    group.position.set(X, 20, Z);
    scene.add(group);
    box(1, 1.3, 0.7, paints.yellow, 0, 2.2, 0, group);
    box(0.8, 1.6, 0.8, paints.blue, 0, 0.5, 0, group);
    const drillString = cylinder(0.11, 0.11, 24, paints.steel, 0, -12, 0, group, 10);
    drillString.userData.separate = true;
    const cables = [-0.3, -0.1, 0.1, 0.3].map((x) => {
      const cable = cylinder(0.02, 0.02, 1, paints.black, X + x, 20, Z, scene, 5);
      cable.userData.separate = true;
      return cable;
    });
    animations.push((time, delta) => {
      const height = 17 + Math.abs(((time * 0.35) % 18) - 9) * 1.2;
      const cableFoot = height + 2.9;
      group.position.y = height;
      drillString.rotation.y += delta * 9;
      for (const cable of cables) {
        cable.scale.y = MAST_TOP - cableFoot;
        cable.position.y = (cableFoot + MAST_TOP) / 2;
      }
    });
  };
  topDrive();

  /* ---------- blowout preventer under the floor ---------- */

  cylinder(0.5, 0.6, 0.6, paints.red, X, 0.6, Z);
  cylinder(0.34, 0.34, 3.6, paints.red, X, 1.8, Z);
  for (const y of [0.95, 1.68, 2.48]) {
    cylinder(0.56, 0.56, 0.1, paints.darkSteel, X, y, Z);
  }
  for (const side of [-1, 1]) {
    for (const y of [1.3, 2.1]) {
      cylinderAlongX(0.16, 0.7, paints.steel, X + side, y, Z);
    }
  }
  box(1.5, 0.7, 0.9, paints.red, X, 1.3, Z);
  box(1.5, 0.7, 0.9, paints.red, X, 2.1, Z);
  cylinder(0.62, 0.62, 1.1, paints.red, X, 3.05, Z);
  cylinder(0.25, 0.25, 2.6, paints.steel, X, 4.9, Z);
  block(X - 1, X + 1, Z - 0.8, Z + 0.8);
  for (const x of [-HALF, 0, HALF]) {
    for (const z of [-HALF, HALF]) {
      block(X + x - 0.35, X + x + 0.35, Z + z - 0.35, Z + z + 0.35);
    }
  }

  /* ---------- driller's cabin, stairs, catwalk and pipe rack ---------- */

  box(4, 2.6, 2.6, paints.white, X + 7.6, FLOOR + 1.5, Z + 3);
  box(4.2, 0.2, 2.8, paints.deepBlue, X + 7.6, FLOOR + 2.9, Z + 3);
  for (const x of [6, 9.2]) {
    box(0.25, FLOOR, 0.25, paints.darkSteel, X + x, FLOOR / 2, Z + 3);
  }

  const STAIRS_Z = Z + 3.6;
  for (let step = 0; step < 16; step++) {
    box(0.36, 0.06, 1.2, paints.darkSteel, X - 6 - step * 0.42, FLOOR - 0.2 - step * 0.4, STAIRS_Z);
  }
  for (const z of [STAIRS_Z - 0.62, STAIRS_Z + 0.62]) {
    rod([X - 5.6, FLOOR + 1.1, z], [X - 12.3, 1.06, z], 0.04, paints.yellow);
    rod([X - 5.6, FLOOR + 0.12, z], [X - 12.42, 0.05, z], 0.07, paints.darkSteel);
    for (let post = 0; post < 5; post++) {
      const x = X - 5.7 - 6.5 * (post / 4);
      const y = FLOOR - 5.95 * (post / 4);
      rod([x, y + 0.05, z], [x, y + 1, z], 0.03, paints.yellow);
    }
  }
  block(X - 12.8, X - 5.6, Z + 2.8, Z + 4.4);
  box(2, 0.14, 9.4, paints.darkSteel, X, FLOOR / 2, Z - 9).rotation.x = -0.76;
  for (let i = 0; i < 14; i++) {
    cylinderAlongZ(0.12, 9, paints.darkSteel, X - 6 + i * 0.34, 0.75, Z - 14, scene, 10);
  }
  for (const z of [-17, -11]) {
    box(6, 0.6, 0.3, paints.yellow, X - 3.8, 0.3, Z + z);
  }
  block(X - 6.4, X - 1, Z - 18.6, Z - 9.4);

  /* ---------- details of the containers and mud tanks ---------- */

  /** Ribs on the back wall of a container. */
  const ribs = (x, y, z, width, height, material) => {
    for (let i = 0; i <= Math.floor(width / 0.6); i++) {
      box(0.07, height, 0.05, material, x - width / 2 + 0.2 + i * 0.6, y, z);
    }
  };
  const TANK_ROWS = [Z - 6, Z - 2.4, Z + 1.2];

  for (let engine = 0; engine < 4; engine++) {
    const x = X - 20 + engine * 5.2;
    ribs(x, 1.45, Z + 18.22, 4.2, 2.4, paints.green);
    for (let slat = 0; slat < 6; slat++) {
      box(1.5, 0.05, 0.06, paints.steel, x - 1, 0.95 + slat * 0.22, Z + 15.76);
    }
    box(0.7, 1.9, 0.04, paint("#2f6343"), x + 1.4, 1.2, Z + 15.78);
    box(0.05, 0.3, 0.05, paints.steel, x + 1.66, 1.2, Z + 15.74);
  }
  ribs(X + 4, 1.5, Z + 18.32, 6.8, 2.6, paints.white);
  box(0.9, 2.1, 0.05, paints.darkSteel, X + 6.4, 1.15, Z + 15.67);
  ribs(-37, 1.5, 20.32, 6.8, 2.6, paints.white);
  box(0.9, 2.1, 0.05, paints.deepBlue, -39.4, 1.15, 17.67);
  box(1.4, 0.8, 0.05, paints.window, -35, 1.75, 17.67);
  for (const z of TANK_ROWS) {
    for (const railZ of [z - 1.35, z + 1.35]) {
      for (let post = 0; post < 5; post++) {
        cylinder(0.025, 0.025, 1, paints.yellow, X + 16.2 + post * 1.9, 2.65, railZ, scene, 6);
      }
      rod([X + 16.2, 3.15, railZ], [X + 23.8, 3.15, railZ], 0.025, paints.yellow);
    }
    for (let rib = 0; rib < 4; rib++) {
      box(0.09, 1.9, 0.06, paints.darkSteel, X + 17 + rib * 2, 1.15, z + 1.42);
      box(0.09, 1.9, 0.06, paints.darkSteel, X + 17 + rib * 2, 1.15, z - 1.42);
    }
  }

  /* ---------- mud tanks and pumps ---------- */

  for (const z of TANK_ROWS) {
    box(8, 2, 2.8, paint("#4c6a7d"), X + 20, 1.15, z);
    box(7.8, 0.05, 2.6, paints.brown, X + 20, 2.1, z);
    for (const toSide of [-2, 2]) {
      cylinder(0.25, 0.25, 0.7, paints.yellow, X + 20 + toSide, 2.5, z);
    }
  }
  block(X + 16, X + 24, Z - 7.4, Z + 2.6);
  for (const z of [Z + 6.6, Z + 10.6]) {
    box(5, 0.3, 2, paints.darkSteel, X + 19, 0.2, z);
    box(2.4, 1.3, 1.7, paints.blue, X + 17.9, 1, z);
    for (let piston = 0; piston < 3; piston++) {
      cylinderAlongX(0.28, 1.6, paints.steel, X + 20.2, 1.1, z - 0.5 + piston * 0.5);
    }
    block(X + 16.4, X + 21.6, z - 1, z + 1);
  }

  /* ---------- engines, drives, office of the tool pusher ---------- */

  for (let engine = 0; engine < 4; engine++) {
    const x = X - 20 + engine * 5.2;
    box(4.4, 2.6, 2.4, paints.green, x, 1.45, Z + 17);
    cylinder(0.16, 0.16, 1.4, paints.darkSteel, x + 1.4, 3.4, Z + 17);
    box(1.6, 1.6, 0.04, paints.black, x - 1, 1.5, Z + 15.78);
    block(x - 2.3, x + 2.3, Z + 15.6, Z + 18.4);
  }
  box(7, 2.8, 2.6, paints.white, X + 4, 1.5, Z + 17);
  sign("Drives", X + 4, 2.2, Z + 15.66, Math.PI, 2.4);
  block(X + 0.4, X + 7.6, Z + 15.6, Z + 18.4);
  sign("Engines 1 to 4", X - 12.2, 3.25, Z + 15.9, Math.PI, 3.2, navy, 2.7);
  box(7, 2.8, 2.6, paints.white, -37, 1.5, 19);
  box(7.2, 0.16, 2.8, paints.deepBlue, -37, 2.95, 19);
  sign("Tool pusher", -37, 2.2, 17.66, Math.PI, 2.6);
  block(-40.6, -33.4, 17.6, 20.4);

  /* control unit of the blowout preventer: pressure bottles and a cabinet */
  box(2.6, 0.2, 1.4, paints.darkSteel, X + 11, 0.2, Z - 4);
  for (let bottle = 0; bottle < 8; bottle++) {
    const x = X + 10 + (bottle % 4) * 0.62;
    const z = Z - 4.3 + Math.floor(bottle / 4) * 0.55;
    cylinder(0.14, 0.14, 1.5, paints.red, x, 1.05, z, scene, 12);
  }
  box(0.7, 1.2, 0.3, paints.white, X + 12, 0.9, Z - 3.2);
  block(X + 9.6, X + 12.6, Z - 4.8, Z - 3);
  const testControlUnit = () => PANELS.checklist("bop");
  clickArea("rig", "Test the BOP control unit", testControlUnit, X + 11, 1, Z - 3.9, 3, 2.4, 2);

  /* ---------- red zone, cameras and crew ---------- */

  const redZone = add(new THREE.RingGeometry(7.4, 7.8, 48), shining("#d8402f"), X, 0.05, Z);
  redZone.rotation.x = -Math.PI / 2;

  /** Safety camera; a cone of light shows what it sees. */
  const camera = (x, y, z, targetX, targetZ) => {
    const dx = targetX - x;
    const dz = targetZ - z;
    box(0.5, 0.26, 0.26, paints.white, x, y, z).rotation.y = Math.atan2(-dz, dx);
    sphere(0.13, paints.black, x + dx * 0.03, y - 0.05, z + dz * 0.03);
    const distance = Math.hypot(dx, y, dz);
    const cone = add(
      new THREE.ConeGeometry(distance * 0.26, distance, 20, 1, true),
      shining("#35c4ff", { transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide }),
      x + dx / 2,
      y / 2,
      z + dz / 2,
    );
    cone.userData.separate = true;
    const direction = new THREE.Vector3(dx, -y, dz).normalize();
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), direction);
    animations.push((time) => (cone.material.opacity = GAS.helmet ? 0.16 + Math.sin(time * 6) * 0.06 : 0.06));
  };
  cylinder(0.08, 0.08, 6, paints.darkSteel, -40, 5.9, 19, scene, 8);
  camera(-40, 8.8, 19, -52, 30);
  cylinder(0.08, 0.08, 5, paints.darkSteel, X + 7, 5.4, Z + 16, scene, 8);
  camera(X + 7, 7.8, Z + 16, X + 5, Z + 6);

  /** In the safety story this worker takes off the helmet, and a red frame appears around the head. */
  const workerWithoutHelmet = (x, z) => {
    const look = { helmet: "#ffffff", shirt: "#a83a2c", skin: 1, working: true, angle: 2.4 };
    const worker = standingPerson(x, z, look);
    const frame = add(
      new THREE.RingGeometry(0.42, 0.52, 4),
      shining("#ff3b2d", { side: THREE.DoubleSide, transparent: true, depthTest: false }),
      x,
      1.72,
      z,
    );
    frame.userData.separate = true;
    animations.push((time) => {
      const isMissing = !!GAS.helmet;
      if (worker.helmet) {
        worker.helmet.visible = !isMissing;
      }
      frame.visible = isMissing;
      if (isMissing && world.camera) {
        frame.quaternion.copy(world.camera.quaternion);
        frame.rotateZ(Math.PI / 4);
        frame.scale.setScalar(1 + Math.sin(time * 6) * 0.08);
      }
    });
  };
  workerWithoutHelmet(X + 4.6, Z - 7.4);

  walkingPerson(X + 10.6, Z - 6.4, { helmet: "#f2b51d", shirt: "#a83a2c", skin: 2, tablet: true }, [
    { at: [X + 11, Z - 6], wait: 6, face: 0 },
    { at: [X + 13, Z - 9], wait: 3 },
    { at: [X + 8.6, Z - 9.6], wait: 4, face: -1 },
  ]);
  walkingPerson(-42, 24, { helmet: "#3d7a52", shirt: "#e9eef2", pants: "#24384c", skin: 0, tablet: true }, [
    { at: [-42, 23.4], wait: 5, face: -0.6 },
    { at: [-38, 23.4], wait: 3, face: Math.PI },
    { at: [-44, 26], wait: 3 },
  ]);
  const floorHand = { helmet: "#ffffff", shirt: "#a83a2c", skin: 3, working: true, angle: Math.PI };
  standingPerson(X + 2, Z + 2.6, floorHand, FLOOR + 0.28);

  /* ---------- boards and rig manuals ---------- */

  board("rig", -61, 18.4, Math.PI, 5.4);
  board("rigdl", -69.4, 18.4, Math.PI, 4.6);
  board("cam", -44, 14.6, Math.PI, 5);

  const manualsDesk = (x, z) => {
    box(1.6, 1, 0.8, paints.wood, x, 0.5, z);
    box(0.6, 0.4, 0.05, paints.black, x, 1.3, z);
    picture(0.55, 0.35, drawnTexture(320, 200, FIELD_BOARDS.rigdoc), x, 1.3, z - 0.04, Math.PI);
    const COVERS = [paints.red, paints.blue, paints.white, paints.green];
    for (let i = 0; i < 7; i++) {
      box(0.1, 0.36 + (i % 3) * 0.05, 0.26, COVERS[i % 4], x - 0.68 + i * 0.11, 1.2, z + 0.1);
    }
    block(x - 0.9, x + 0.9, z - 0.5, z + 0.5);
    sign("Rig manuals", x, 2.1, z + 0.2, Math.PI, 1.8, navy, 1);
    clickArea("rig", "Ask the rig manuals", () => PANELS.station("rigdoc"), x, 1.2, z - 0.2, 1.9, 2, 1.2);
    world.stationViews.rigdoc = { standAt: [x, z - 2.6], lookAt: [x, 1.35, z] };
  };
  manualsDesk(-31.4, 15.4);
};
