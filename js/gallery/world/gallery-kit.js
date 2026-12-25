/**
 * GALLERY KIT: the tools with which every room of the gallery is built. It has everything of SceneKit, and what only
 * rooms need: floors, walls with doors, lamps, signs, screens, plants and people.
 *
 * Every room has its own file and adds a function to ROOM_BUILDERS; building.js calls them one after the other.
 */
window.ROOM_BUILDERS = {};

window.createGalleryKit = (world) => {
  const { scene, rooms } = world;
  const { COLORS, font } = DRAW;
  const { paint, glow } = GFX;
  const kit = new SceneKit(scene, { cylinderSides: 28, sphereSides: [24, 16], sharpPictures: false });
  const { add, box, cylinder, block, clickArea, drawnTexture, redraw, picture, animations } = kit;

  const paints = {
    white: paint("#e9e8e3"),
    navy: paint("#3a5666"),
    paleGreen: paint("#cfd9d6"),
    officeWall: paint("#ddd5c6"),
    factoryWall: paint("#a9b0b2"),
    dark: paint("#3a444c"),
    steel: paint("#b4b8ba", "metal"),
    darkSteel: paint("#6a7176", "metal"),
    blue: paint("#1a6c9c"),
    deepBlue: paint("#2a5268"),
    cable: paint("#0c62a5"),
    cloth: paint("#37474f", "carpet"),
    yellow: paint("#d99e1c"),
    red: paint("#a8322b"),
    wood: paint("#94683f", "wood"),
    darkWood: paint("#583b26", "wood"),
    black: paint("#15181b"),
    leaves: paint("#4c7340"),
    plinth: paint("#dcdbd6"),
    skirt: paint("#c9c7c0"),
    glow: glow("#35c4ff", 0.6),
    lamp: glow("#ffffff", 12),
    glass: GFX.glass(),
  };

  /** Material that shines by itself and gets no shadow. */
  const shining = (color, options) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...options });

  const isInside = ([west, east, north, south], x, z) => x >= west && x <= east && z >= north && z <= south;
  /** Id of the room at a place, or undefined. */
  const roomAt = (x, z) => Object.keys(rooms).find((id) => isInside(rooms[id].bounds, x, z));

  /** Which way something on a wall looks. angle: 0 is south, a quarter turn is east. */
  const facing = (angle) => {
    const sine = Math.sin(angle);
    const cosine = Math.cos(angle);
    const looksNorthOrSouth = Math.abs(cosine) > 0.5;
    return {
      /** Place at a distance in front of a point on the wall. */
      inFront: (x, z, distance) => [x + sine * distance, z + cosine * distance],
      /** [size along x, size along z] of a box that hangs on the wall. */
      footprint: (width, depth) => (looksNorthOrSouth ? [width, depth] : [depth, width]),
    };
  };

  /* ---------- floors, ceilings, lamps ---------- */

  const floor = ([west, east, north, south], color, layer) =>
    GFX.addFlatFace({
      piece: "floor:" + roomAt((west + east) / 2, (north + south) / 2),
      corner: [west, 0, south],
      across: [east - west, 0, 0],
      up: [0, 0, north - south],
      material: paint(color, layer),
      detail: 7,
    });

  const ceiling = ([west, east, north, south], height, material) =>
    GFX.addFlatFace({
      piece: "ceiling:" + roomAt((west + east) / 2, (north + south) / 2),
      corner: [west, height, north],
      across: [east - west, 0, 0],
      up: [0, 0, south - north],
      material,
      detail: 2.5,
    });

  /** Marks a part that is hidden in the view from above, like the ceilings. */
  const overhead = (part) => world.ceilings.push(part);

  const lamp = (x, y, z, width, depth) => overhead(box(width, 0.06, depth, paints.lamp, x, y - 0.04, z));

  /** Flat coloured area on the floor, such as a walkway or a rug. */
  const floorArea = (width, depth, x, z, material, y = 0.006) => {
    add(new THREE.PlaneGeometry(width, depth), material, x, y, z).rotation.x = -Math.PI / 2;
  };

  /* ---------- walls ---------- */

  const WALL_THICKNESS = 0.3;
  const wallFace = (corner, across, up, material, detail = 5) =>
    GFX.addFlatFace({ piece: "walls", corner, across, up, material, detail });

  /** The faces of one piece of wall along x. */
  const wallPieceAlongX = (z, west, east, bottom, top, northPaint, southPaint) => {
    const [length, height] = [east - west, top - bottom];
    const north = z - WALL_THICKNESS / 2;
    const south = z + WALL_THICKNESS / 2;
    wallFace([west, bottom, south], [length, 0, 0], [0, height, 0], southPaint);
    wallFace([east, bottom, north], [-length, 0, 0], [0, height, 0], northPaint);
    wallFace([west, bottom, north], [0, 0, WALL_THICKNESS], [0, height, 0], paints.white);
    wallFace([east, bottom, south], [0, 0, -WALL_THICKNESS], [0, height, 0], paints.white);
    wallFace([west, top, south], [length, 0, 0], [0, 0, -WALL_THICKNESS], paints.white, 2);
    if (bottom > 0) {
      wallFace([west, bottom, north], [length, 0, 0], [0, 0, WALL_THICKNESS], paints.white, 3);
    }
  };

  /** The faces of one piece of wall along z. */
  const wallPieceAlongZ = (x, north, south, bottom, top, westPaint, eastPaint) => {
    const [length, height] = [south - north, top - bottom];
    const west = x - WALL_THICKNESS / 2;
    const east = x + WALL_THICKNESS / 2;
    wallFace([east, bottom, south], [0, 0, -length], [0, height, 0], eastPaint);
    wallFace([west, bottom, north], [0, 0, length], [0, height, 0], westPaint);
    wallFace([west, bottom, south], [WALL_THICKNESS, 0, 0], [0, height, 0], paints.white);
    wallFace([east, bottom, north], [-WALL_THICKNESS, 0, 0], [0, height, 0], paints.white);
    wallFace([west, top, south], [WALL_THICKNESS, 0, 0], [0, 0, -length], paints.white, 2);
    if (bottom > 0) {
      wallFace([west, bottom, north], [WALL_THICKNESS, 0, 0], [0, 0, length], paints.white, 3);
    }
  };

  /**
   * Wall with openings.
   * @param {"x"|"z"} direction the wall runs along x (west to east) or z (north to south)
   * @param {number} position its z, or its x
   * @param {number} from
   * @param {number} to
   * @param {number} height
   * @param {THREE.Material} paintLow the side that looks north (or west)
   * @param {THREE.Material} paintHigh the side that looks south (or east)
   * @param {{from: number, to: number, top: number, bottom?: number}[]} openings doors, or windows when they have a
   *   bottom; from west to east (or north to south)
   */
  const wall = (direction, position, from, to, height, paintLow, paintHigh, openings = []) => {
    const isAlongX = direction === "x";
    /** Box on the wall: length along the wall, thickness across it. */
    const boxOnWall = (length, boxHeight, thickness, material, along, y, across = 0) =>
      isAlongX
        ? box(length, boxHeight, thickness, material, along, y, position + across)
        : box(thickness, boxHeight, length, material, position + across, y, along);

    const piece = (start, end, bottom, top, isSolid) => {
      if (end - start < 0.01 || top - bottom < 0.01) {
        return;
      }
      const buildPiece = isAlongX ? wallPieceAlongX : wallPieceAlongZ;
      buildPiece(position, start, end, bottom, top, paintLow, paintHigh);
      if (!isSolid) {
        return;
      }
      if (bottom === 0 && end - start > 0.4) {
        for (const side of [-1, 1]) {
          const across = side * (WALL_THICKNESS / 2 + 0.01);
          boxOnWall(end - start, 0.11, 0.02, paints.skirt, (start + end) / 2, 0.055, across);
        }
      }
      const low = position - WALL_THICKNESS / 2;
      const high = position + WALL_THICKNESS / 2;
      const area = isAlongX ? block(start, end, low, high) : block(low, high, start, end);
      area.hidesView = top - bottom > 2;
    };

    const doorFrame = (door) => {
      const WIDTH = 0.12;
      const depth = WALL_THICKNESS + 0.1;
      const posts = [door.from + WIDTH / 2, door.to - WIDTH / 2];
      posts.forEach((along) => boxOnWall(WIDTH, door.top, depth, paints.blue, along, door.top / 2));
      const middle = (door.from + door.to) / 2;
      boxOnWall(door.to - door.from, WIDTH, depth, paints.blue, middle, door.top - WIDTH / 2);
    };

    let start = from;
    for (const opening of openings) {
      piece(start, opening.from, 0, height, true);
      piece(opening.from, opening.to, opening.top, height, false);
      if (opening.bottom) {
        piece(opening.from, opening.to, 0, opening.bottom, true);
      } else {
        doorFrame(opening);
      }
      start = opening.to;
    }
    piece(start, to, 0, height, true);
  };

  /* ---------- signs ---------- */

  /** Texture with one line of text on a clear background. */
  const words = (text, size, color, width = 1024, height = 128, weight = 700) =>
    drawnTexture(width, height, (ctx) => {
      ctx.fillStyle = color;
      ctx.font = font(size, weight);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, width / 2, height / 2);
    });

  /** Texture with white words on a dark plate. */
  const plate = (text, size, y, color = COLORS.ink, width = 768, height = 192) =>
    drawnTexture(width, height, (ctx) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#fff";
      ctx.font = font(size, 700);
      ctx.textAlign = "center";
      ctx.fillText(text, width / 2, y);
    });

  /** Icon and name of a room, above a door. */
  const roomSign = (roomId, x, y, z, angle, color, text = rooms[roomId].name) => {
    const texture = drawnTexture(1024, 128, (ctx, width, height) => {
      ctx.fillStyle = color;
      ctx.font = font(72, 700);
      ctx.textBaseline = "middle";
      const left = (width - ctx.measureText(text).width - 96) / 2;
      iconDraw(ctx, roomId, left, height / 2 - 40, 76, color);
      ctx.fillText(text, left + 96, height / 2);
    });
    picture(4, 0.5, texture, x, y, z, angle);
  };

  /** Sign with a play button that opens a product video. Left out when there is no video. */
  const videoSign = (roomId, topic, x, y, z, angle, width = 1.9) => {
    const video = CONFIG.videoList.find(({ id, topic: about }) => id === topic || about === topic);
    if (!video) {
      return;
    }
    const { inFront, footprint } = facing(angle);
    const draw = (ctx, pixelWidth, pixelHeight) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, pixelWidth, pixelHeight);
      BOARD_PARTS.dot(ctx, 68, 66, 44, COLORS.amber);
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.moveTo(54, 42);
      ctx.lineTo(54, 90);
      ctx.lineTo(94, 66);
      ctx.fill();
      ctx.fillStyle = COLORS.navy;
      ctx.font = font(52, 750);
      ctx.textBaseline = "middle";
      ctx.fillText("Watch the video", 136, 70, pixelWidth - 150);
    };
    const at = (distance) => {
      const [frontX, frontZ] = inFront(x, z, distance);
      return [frontX, y, frontZ];
    };
    const frame = box(width + 0.08, 0.5, 0.05, paints.dark, ...at(0.03));
    frame.rotation.y = angle;
    frame.userData.separate = true;
    picture(width, 0.42, drawnTexture(600, 133, draw), ...at(0.065), angle);
    const [sizeX, sizeZ] = footprint(width, 0.5);
    const open = () => PANELS.playVideo(video);
    clickArea(roomId, "Watch the video, " + video.length, open, ...at(0.2), sizeX, 0.7, sizeZ).userData.product = topic;
  };

  /* ---------- boards and screens ---------- */

  /**
   * Dark board on a wall with a picture on it.
   * @returns {function(number): number[]} place [x, y, z] at a distance in front of the wall
   */
  const wallBoard = ({
    x,
    y,
    z,
    angle,
    width,
    height,
    texture,
    margin = 0.2,
    thickness = 0.1,
    material = paints.black,
  }) => {
    const { inFront } = facing(angle);
    const at = (distance) => {
      const [frontX, frontZ] = inFront(x, z, distance);
      return [frontX, y, frontZ];
    };
    box(width + margin, height + margin, thickness, material, ...at(thickness / 2)).rotation.y = angle;
    picture(width, height, texture, ...at(thickness + 0.01), angle);
    return at;
  };

  /** Screen that is drawn again with every new reading, as long as its room can be seen. */
  const liveTexture = (roomId, draw, width = 1024, height = 576) => {
    const texture = drawnTexture(width, height, draw);
    texture.userData.place = roomId;
    world.liveTextures.push(texture);
    return texture;
  };

  const liveScreen = (roomId, draw, x, y, z, angle, width) => {
    const texture = liveTexture(roomId, draw);
    wallBoard({ x, y, z, angle, width, height: width * 0.5625, texture });
  };

  /** Real screenshot of a product in a frame. Left out when there is no such screenshot. */
  const screenshotFrame = (roomId, productId, number, x, y, z, angle, width) => {
    const screenshot = (SHOTS[productId] || [])[number];
    if (!screenshot) {
      return;
    }
    const height = width * 0.625;
    const image = new Image();
    const texture = drawnTexture(1024, 640, (ctx, pixelWidth, pixelHeight) => {
      ctx.fillStyle = "#eef4f8";
      ctx.fillRect(0, 0, pixelWidth, pixelHeight);
      if (image.width) {
        const scale = Math.min(pixelWidth / image.width, (pixelHeight - 70) / image.height);
        const [w, h] = [image.width * scale, image.height * scale];
        ctx.drawImage(image, (pixelWidth - w) / 2, 0, w, h);
      }
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(0, pixelHeight - 70, pixelWidth, 70);
      ctx.fillStyle = "#fff";
      ctx.font = font(28, 600);
      const caption = "Real app screen: " + screenshot.title.split(". ")[0];
      ctx.fillText(caption, 24, pixelHeight - 25, pixelWidth - 48);
    });
    image.onload = () => redraw(texture);
    image.src = screenshot.src;
    texture.userData.shinesItself = true;
    const at = wallBoard({ x, y, z, angle, width, height, texture, margin: 0.16, thickness: 0.08 });
    const [sizeX, sizeZ] = facing(angle).footprint(width, 0.7);
    const { name } = GALLERY.products.find(({ id }) => id === productId);
    const open = () => PANELS.screenshots(productId, number);
    clickArea(roomId, `See the real ${name} screens`, open, ...at(0.3), sizeX, height, sizeZ);
  };

  /* ---------- things that stand in several rooms ---------- */

  const plant = (x, z, size = 1) => {
    cylinder(0.24 * size, 0.18 * size, 0.5 * size, paints.plinth, x, 0.25 * size, z);
    cylinder(0.215 * size, 0.215 * size, 0.02, paints.darkWood, x, 0.49 * size, z);
    add(GFX.plantLeaves(24, 1.15 * size), paints.leaves, x, 0.49 * size, z).rotation.y = x * 3 + z;
    block(x - 0.25 * size, x + 0.25 * size, z - 0.25 * size, z + 0.25 * size);
  };

  /** Pump on a base frame. Returns the shaft, so it can be turned. */
  const pumpModel = (parent, size) => {
    const pump = new THREE.Group();
    pump.scale.setScalar(size);
    pump.position.y = 0.06;
    parent.add(pump);
    const lying = (radius, length, material, x) => {
      const part = cylinder(radius, radius, length, material, x, 0.46, 0, pump);
      part.rotation.z = Math.PI / 2;
      return part;
    };
    box(1.7, 0.12, 0.6, paints.darkSteel, 0, 0.06, 0, pump);
    lying(0.26, 0.72, paints.blue, -0.4);
    for (let rib = 0; rib < 5; rib++) {
      lying(0.285, 0.03, paints.deepBlue, -0.64 + rib * 0.12);
    }
    const shaft = lying(0.05, 0.4, paints.steel, 0.12);
    shaft.userData.separate = true;
    lying(0.34, 0.24, paints.steel, 0.42);
    lying(0.12, 0.36, paints.steel, 0.72);
    cylinder(0.1, 0.1, 0.5, paints.steel, 0.42, 0.95, 0, pump);
    cylinder(0.17, 0.17, 0.05, paints.darkSteel, 0.42, 1.2, 0, pump);
    return shaft;
  };

  /** A worn pump shakes. Returns how far it is from its place now, in metres. */
  const pumpShake = (time) => (PLANT.wear > 0.45 ? Math.sin(time * 70) * PLANT.wear * 0.012 : 0);

  /**
   * Lights that run along cables, from the last point of each cable to the first.
   * @param {{perCable: number, size: number, speed: number, roomId: string, isVisible?: function(): boolean}} options
   */
  const pulses = (cables, { perCable, size, speed, roomId, isVisible = () => true }) => {
    const geometry = new THREE.SphereGeometry(size, 10, 8);
    const lights = new THREE.InstancedMesh(geometry, paints.glow, cables.length * perCable);
    lights.frustumCulled = false;
    lights.userData.place = roomId;
    scene.add(lights);
    const matrix = new THREE.Matrix4();
    const point = new THREE.Vector3();
    animations.push((time) => {
      if (!isVisible()) {
        return;
      }
      cables.forEach((cable, i) => {
        for (let j = 0; j < perCable; j++) {
          const share = (time * speed + j / perCable + i * 0.13) % 1;
          cable.getPoint(1 - share, point);
          matrix.makeTranslation(point.x, point.y, point.z);
          lights.setMatrixAt(i * perCable + j, matrix);
        }
      });
      lights.instanceMatrix.needsUpdate = true;
    });
  };

  /* ---------- people ---------- */

  /**
   * Puts a person into a room.
   * @param {object} options see PEOPLE.create; also `angle`: where the person looks to, `name`: who logs a reading
   */
  const person = (roomId, x, z, options) => {
    const newPerson = PEOPLE.create({ shirt: "#23688f", pants: "#2d3642", ...options });
    const { group } = newPerson;
    newPerson.place = roomId;
    group.position.set(x, 0, z);
    group.rotation.y = options.angle || 0;
    group.userData.place = roomId;
    group.userData.moves = true;
    scene.add(group);
    if (!options.sitting) {
      GFX.addFootShadow(group).position.y = 0.012;
    }
    return newPerson;
  };

  /** A person who stays in one place, but moves a little. */
  const standingPerson = (roomId, x, z, options) => {
    const someone = person(roomId, x, z, options);
    animations.push((time, delta) => {
      if (world.isRoomVisible(roomId)) {
        someone.animate(time, delta);
      }
    });
  };

  /** Gives a person a speech bubble: person.say(text, seconds, isBadNews). */
  const addSpeechBubble = (speaker) => {
    const texture = drawnTexture(512, 112, () => {});
    const bubble = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
    );
    bubble.scale.set(1.7, 0.372, 1);
    bubble.position.y = 2.15;
    bubble.visible = false;
    speaker.group.add(bubble);
    let secondsLeft = 0;
    speaker.say = (text, seconds) => {
      texture.userData.draw = (ctx) => {
        ctx.font = font(38, 700);
        const width = Math.min(500, ctx.measureText(text).width + 56);
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = COLORS.blue;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.roundRect(256 - width / 2, 10, width, 84, 16);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = COLORS.ink;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 256, 54, 470);
      };
      redraw(texture);
      bubble.visible = true;
      secondsLeft = seconds;
    };
    speaker.updateSpeech = (delta) => {
      secondsLeft -= delta;
      bubble.visible = secondsLeft > 0;
    };
  };

  /** Where the visitor stands when close to a person, else null. */
  const visitorNear = ({ group: { position } }) => {
    if (!world.visitorWalks || !world.camera) {
      return null;
    }
    const visitor = world.camera.position;
    return Math.hypot(visitor.x - position.x, visitor.z - position.z) < 1.7 ? visitor : null;
  };

  /**
   * A person who walks from stop to stop and greets visitors.
   * @param {{speed?: number, hello: string}} manner
   * @param {{at: number[], wait?: number, face?: number, action?: Function}[]} stops
   */
  const walkingPerson = (roomId, x, z, options, { speed = 1, hello }, stops) => {
    const walker = person(roomId, x, z, options);
    addSpeechBubble(walker);
    const step = walker.walkRound(stops, {
      speed,
      firstWait: 1 + Math.random() * 3,
      visitorNear,
      onMeet: () => walker.say(hello, 2.5),
    });
    animations.push((time, delta) => {
      if (world.isRoomVisible(roomId)) {
        walker.updateSpeech(delta);
        step(time, delta);
      }
    });
  };

  return {
    ...kit,
    world,
    scene,
    rooms,
    paints,
    shining,
    facing,
    roomAt,
    floor,
    ceiling,
    overhead,
    lamp,
    floorArea,
    wall,
    words,
    plate,
    roomSign,
    videoSign,
    wallBoard,
    liveTexture,
    liveScreen,
    screenshotFrame,
    plant,
    pumpModel,
    pumpShake,
    pulses,
    person,
    standingPerson,
    addSpeechBubble,
    walkingPerson,
  };
};
