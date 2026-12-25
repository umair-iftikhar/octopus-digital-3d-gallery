/**
 * FIELD KIT: the tools with which every part of the gas field is built. It has everything of SceneKit, and the things
 * that only a gas field needs: signs, boards of the stations, floating labels, fences and people.
 *
 * The parts are in wells.js, pipeline.js, plant.js, rig.js, city.js, office.js and roadside.js. Each adds a function to
 * FIELD_PARTS; field.js calls them one after the other.
 */
window.FIELD_PARTS = {};

window.createFieldKit = (world) => {
  const { scene } = world;
  const { COLORS } = DRAW;
  const { paint } = GFX;
  const kit = new SceneKit(scene, { cylinderSides: 20, sphereSides: [18, 12], sharpPictures: true });
  const { add, box, cylinder, rod, block, clickArea, drawnTexture, picture, animations } = kit;

  const paints = {
    steel: paint("#aeb2b4", "metal"),
    darkSteel: paint("#646b70", "metal"),
    white: paint("#dcdad3", "worn"),
    grey: paint("#a39f97", "concrete"),
    dark: paint("#262e35"),
    black: paint("#17191b"),
    yellow: paint("#d19a1e", "worn"),
    red: paint("#9c3128", "worn"),
    blue: paint("#1d5f8a", "worn"),
    deepBlue: paint("#0f4460"),
    green: paint("#3f6a4c", "worn"),
    orange: paint("#bf6124", "worn"),
    concrete: paint("#aba69b", "concrete"),
    asphalt: paint("#65676a", "asphalt"),
    wood: paint("#a27a50", "wood"),
    brown: paint("#6d5238", "earth"),
    window: paint("#7fa6bd"),
    solarPanel: paint("#17355a"),
  };

  /** Random numbers that are the same every time, so the field always looks the same. */
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /** Material that shines by itself and gets no shadow. */
  const shining = (color, options) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...options });

  /* ---------- ground ---------- */

  /** Flat area on the ground, such as a road. */
  const flat = (west, east, north, south, material, y = 0.02) => {
    const area = box(east - west, 0.04, south - north, material, (west + east) / 2, y, (north + south) / 2);
    area.userData.onGround = true;
    return area;
  };

  /* ---------- signs and boards ---------- */

  /**
   * Sign with one line of text.
   * @param {number} angle where it looks to; 0 is south
   * @param {number} standsOn height of the ground or platform for two posts; 0: no posts, the sign hangs on something
   */
  const sign = (words, x, y, z, angle, width = 3.4, color = COLORS.navy, standsOn = 0) => {
    const height = width * 0.2;
    if (standsOn) {
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const postHeight = y - standsOn + 0.1 + width * 0.1;
      const looksNorthOrSouth = Math.abs(cosine) > 0.5;
      for (const side of [-1, 1]) {
        const toSide = side * (width / 2 - 0.15);
        box(
          0.07,
          postHeight,
          0.07,
          paints.darkSteel,
          x + toSide * cosine - sine * 0.06,
          standsOn - 0.1 + postHeight / 2,
          z - toSide * sine - cosine * 0.06,
        );
      }
      box(
        looksNorthOrSouth ? width + 0.08 : 0.05,
        height + 0.08,
        looksNorthOrSouth ? 0.05 : width + 0.08,
        paints.darkSteel,
        x - sine * 0.035,
        y,
        z - cosine * 0.035,
      );
    }
    picture(width, height, drawnTexture(1000, 200, BOARD_PARTS.sign(words, color)), x, y, z, angle);
  };

  /** Texture that is drawn again when there are new readings and the visitor is near. */
  const liveTexture = (draw, x, z, width = 1024, height = 576) => {
    const texture = drawnTexture(width, height, draw);
    texture.userData.position = [x, z];
    world.liveTextures.push(texture);
    return texture;
  };

  /** Back of a board: product and title of the station. */
  const drawBack =
    ({ title, products }) =>
    (ctx, width, height) => {
      ctx.fillStyle = "#0b5a87";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(0, height - 84, width, 84);
      iconDraw(ctx, GAS.PRODUCT_ICONS[products[0]], 40, 52, 84, "#fff");
      ctx.fillStyle = "#fff";
      ctx.font = DRAW.font(50, 820, "expanded");
      DRAW.wrappedText(ctx, title, 40, 196, width - 70, 56, 2);
      ctx.font = DRAW.font(30, 600);
      ctx.fillText(products.map((id) => GAS.PRODUCT_NAMES[id]).join(", "), 40, height - 32);
    };

  const drawTitle =
    ({ title }) =>
    (ctx, width, height) => {
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#fff";
      ctx.font = DRAW.font(62, 780);
      ctx.textBaseline = "middle";
      ctx.fillText(title, 30, height / 2 + 3);
    };

  /** The live board of a station: on two posts, with its title above and a printed back. */
  const board = (stationId, x, z, angle, width = 5.2) => {
    const station = GAS.stations[stationId];
    const y = 2.75;
    const height = width * 0.5625;
    const sine = Math.sin(angle);
    const cosine = Math.cos(angle);
    const looksNorthOrSouth = Math.abs(cosine) > 0.5;

    const postHeight = y - height / 2;
    for (const side of [-1, 1]) {
      const toSide = side * (width / 2 - 0.4);
      box(0.14, postHeight, 0.14, paints.darkSteel, x + toSide * cosine, postHeight / 2, z - toSide * sine);
    }
    box(width + 0.24, height + 0.24, 0.12, paints.dark, x, y, z).rotation.y = angle;

    const texture = liveTexture(FIELD_BOARDS[stationId], x, z);
    texture.userData.whitePaper = true;
    /** Puts a picture in front of the board (positive distance) or behind it. */
    const pictureAt = (pictureWidth, pictureHeight, map, distance, pictureY, pictureAngle) =>
      picture(pictureWidth, pictureHeight, map, x + sine * distance, pictureY, z + cosine * distance, pictureAngle);
    pictureAt(width, height, texture, 0.075, y, angle);
    pictureAt(width + 0.24, height + 0.24, drawnTexture(640, 360, drawBack(station)), -0.066, y, angle + Math.PI);
    pictureAt(width, 0.52, drawnTexture(1200, 120, drawTitle(station)), 0.06, y + height / 2 + 0.45, angle);

    clickArea(
      station.zone,
      station.title,
      () => PANELS.station(stationId),
      x + sine * 0.3,
      y,
      z + cosine * 0.3,
      looksNorthOrSouth ? width : 1,
      height + 1,
      looksNorthOrSouth ? 1 : width,
    );
    const halfX = looksNorthOrSouth ? width / 2 : 0.25;
    const halfZ = looksNorthOrSouth ? 0.25 : width / 2;
    block(x - halfX, x + halfX, z - halfZ, z + halfZ);
    world.stationViews[stationId] = {
      standAt: [x + sine * width * 1.16, z + cosine * width * 1.16],
      lookAt: [x, y - 0.15, z],
      texture,
    };
  };

  /** Label with live values that floats over a machine. getValues returns [title, value, is it bad?]. */
  const floatingLabel = (x, y, z, getValues, width = 2.6) => {
    const draw = (ctx, pixelWidth, pixelHeight) => {
      const [title, value, isBad] = getValues();
      ctx.fillStyle = isBad ? COLORS.red : COLORS.navy;
      ctx.beginPath();
      ctx.roundRect(4, 4, pixelWidth - 8, pixelHeight - 8, 22);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = DRAW.font(50, 800);
      ctx.textBaseline = "middle";
      ctx.fillText(title, 28, 50);
      ctx.font = DRAW.font(40, 600);
      ctx.fillText(value, 28, 106, pixelWidth - 50);
    };
    const map = liveTexture(draw, x, z, 512, 150);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    );
    sprite.scale.set(width, width * 0.293, 1);
    sprite.position.set(x, y, z);
    sprite.userData.separate = true;
    scene.add(sprite);
  };

  /* ---------- small parts ---------- */

  /** Wheel of a valve. axis: the direction of its spindle. */
  const handwheel = (x, y, z, axis) => {
    const wheel = add(new THREE.TorusGeometry(0.2, 0.028, 6, 18), paints.red, x, y, z);
    if (axis === "x") {
      wheel.rotation.y = Math.PI / 2;
    }
    if (axis === "y") {
      wheel.rotation.x = Math.PI / 2;
    }
  };

  /**
   * Fence around a rectangle.
   * @param {{x: number, halfWidth: number}} gate opening in the south side
   */
  const fence = (west, east, north, south, gate) => {
    const gateWest = gate.x - gate.halfWidth;
    const gateEast = gate.x + gate.halfWidth;
    const isInGate = (x, z) => x > gateWest && x < gateEast && Math.abs(z - south) < 1;

    const posts = [];
    for (let x = west; x <= east + 0.01; x += 3) {
      posts.push([x, north], [x, south]);
    }
    for (let z = north + 3; z < south; z += 3) {
      posts.push([west, z], [east, z]);
    }
    for (const [x, z] of posts) {
      if (!isInGate(x, z)) {
        cylinder(0.04, 0.04, 1.9, paints.darkSteel, x, 0.95, z, scene, 6);
      }
    }
    for (const y of [0.55, 1.2, 1.8]) {
      rod([west, y, north], [east, y, north], 0.018, paints.steel);
      rod([west, y, south], [gateWest, y, south], 0.018, paints.steel);
      rod([gateEast, y, south], [east, y, south], 0.018, paints.steel);
      for (const x of [west, east]) {
        rod([x, y, north], [x, y, south], 0.018, paints.steel);
      }
    }
    block(west - 0.1, west + 0.1, north, south);
    block(east - 0.1, east + 0.1, north, south);
    block(west, east, north - 0.1, north + 0.1);
    block(west, gateWest, south - 0.1, south + 0.1);
    block(gateEast, east, south - 0.1, south + 0.1);
  };

  /* ---------- people ---------- */

  /** People further away do not move: nobody can see it, and it saves time. */
  const FAR_AWAY = 72;

  const distanceToCamera = ({ position }) =>
    world.camera ? Math.hypot(world.camera.position.x - position.x, world.camera.position.z - position.z) : 0;

  /**
   * Puts a person into the field.
   * @param {object} options see PEOPLE.create; also `angle`: where the person looks to
   */
  const person = (x, z, options, floorHeight = 0) => {
    const newPerson = PEOPLE.create({
      shirt: "#c0632a",
      pants: options.shirt || "#c0632a",
      vestColor: "#b9d23a",
      ...options,
    });
    const { group } = newPerson;
    group.position.set(x, floorHeight, z);
    group.rotation.y = options.angle || 0;
    group.userData.stayInScene = group.userData.moves = true;
    scene.add(group);
    if (!options.sitting) {
      GFX.addFootShadow(group).position.y = floorHeight ? 0.01 : 0.055;
    }
    world.people.push(newPerson);
    return newPerson;
  };

  /** A person who stays in one place, but moves a little. */
  const standingPerson = (...where) => {
    const someone = person(...where);
    animations.push((time, delta) => {
      if (distanceToCamera(someone.group) < FAR_AWAY) {
        someone.animate(time, delta);
      }
    });
    return someone;
  };

  /**
   * A person who walks from stop to stop and looks at visitors who come close.
   * @param {{at: number[], wait: number, face?: number}[]} stops
   */
  const walkingPerson = (x, z, options, stops) => {
    const walker = person(x, z, options);
    const step = walker.walkRound(stops, {
      firstWait: 1 + random() * 3,
      visitorNear: ({ group }) => (world.visitorWalks && distanceToCamera(group) < 1.5 ? world.camera.position : null),
    });
    animations.push((time, delta) => {
      if (distanceToCamera(walker.group) < FAR_AWAY) {
        step(time, delta);
      }
    });
  };

  return {
    ...kit,
    world,
    scene,
    paints,
    random,
    shining,
    flat,
    sign,
    liveTexture,
    board,
    floatingLabel,
    handwheel,
    fence,
    standingPerson,
    walkingPerson,
  };
};
