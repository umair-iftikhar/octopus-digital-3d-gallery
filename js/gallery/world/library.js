/** LIBRARY: bookcases, a reading table and pages that rise from the open book when a question is answered. */
ROOM_BUILDERS.library = (kit) => {
  const { world, scene, rooms, paints, add, box, roundedBox, cylinder, block, clickArea, animations } = kit;
  const { drawnTexture, picture, floor, ceiling, floorArea, lamp, wall, roomSign, plant, walkingPerson } = kit;
  const { paint, glow } = GFX;
  const { COLORS, font, wrappedText } = DRAW;
  const { write, EXPANDED } = BOARD_PARTS;

  floor(rooms.library.bounds, "#94683f", "oak");
  ceiling(rooms.library.bounds, 4.2, paint("#efe8db"));
  wall("x", -28, -26, -10, 4.2, paints.white, paints.officeWall);
  wall("z", -26, -28, -14, 4.2, paints.white, paints.officeWall);
  wall("x", -14, -26, -10, 4.2, paints.officeWall, paints.white);
  for (const z of [-24.5, -21, -17.5]) {
    lamp(-18, 4.2, z, 8, 0.18);
  }
  roomSign("library", -9.8, 3.15, -16.2, Math.PI / 2, COLORS.navy);
  roomSign("leaders", -10.2, 3.15, -16.2, -Math.PI / 2, COLORS.ink);

  /* ---------- bookcases ---------- */

  const oak = paint("#a9794a", "wood");
  const darkOak = paint("#80583a", "wood");
  const bookcase = createBookcases(kit, { oak, darkOak });
  const [EAST, WEST, SOUTH, NORTH] = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];
  const TITLES = ["Procedures", "Manuals", "Drawings", "Policies"];
  bookcase("library", { x: -25.84, z: -21, angle: EAST, width: 10.4, titles: TITLES });
  bookcase("library", { x: -23.35, z: -27.84, angle: SOUTH, width: 3.4, titles: ["Safety"] });
  bookcase("library", { x: -13.7, z: -27.84, angle: SOUTH, width: 4.4, titles: ["Contracts", "Quality"] });
  const maintenance = ["Maintenance", "Training", "Reports"];
  bookcase("library", { x: -19.6, z: -14.16, angle: NORTH, width: 7.6, titles: maintenance });
  bookcase("office", { x: 23.84, z: -20, angle: WEST, width: 3.6, height: 2.1 });

  /* ---------- reading table ---------- */

  const [X, Z] = [-18, -21];
  floorArea(6.4, 4.4, X, Z, paint("#35505f", "carpet"), 0.008);
  box(3.6, 0.07, 1.5, oak, X, 0.76, Z);
  box(3.3, 0.08, 1.2, darkOak, X, 0.69, Z);
  for (const legX of [-1.62, 1.62]) {
    for (const legZ of [-0.6, 0.6]) {
      box(0.08, 0.7, 0.08, darkOak, X + legX, 0.35, Z + legZ);
    }
  }
  block(-19.9, -16.1, -21.8, -20.2);

  /** side: where the back of the chair is, 1 is south. */
  const woodenChair = (x, z, side) => {
    const LEG = 0.035;
    roundedBox(0.46, 0.07, 0.44, 0.028, paints.cloth, x, 0.46, z);
    roundedBox(0.44, 0.44, 0.05, 0.022, paints.cloth, x, 0.76, z + side * 0.215);
    for (const legX of [-0.19, 0.19]) {
      box(LEG, 0.5, LEG, darkOak, x + legX, 0.68, z + side * 0.2);
    }
    for (const legX of [-0.19, 0.19]) {
      for (const legZ of [-0.18, 0.18]) {
        box(LEG, 0.45, LEG, darkOak, x + legX, 0.22, z + legZ);
      }
    }
    block(x - 0.24, x + 0.24, z - 0.25, z + 0.25);
  };
  for (const side of [1, -1]) {
    woodenChair(X - 0.95, Z + side * 1.25, side);
    woodenChair(X + 0.95, Z + side * 1.25, side);
  }

  /* lamp and open book on the table */
  cylinder(0.11, 0.12, 0.03, paints.dark, -16.7, 0.81, -21.35, scene, 20);
  cylinder(0.014, 0.014, 0.42, paints.dark, -16.7, 1.02, -21.35, scene, 8);
  cylinder(0.09, 0.17, 0.17, glow("#ffe9b8"), -16.7, 1.28, -21.35, scene, 24);
  const inkColor = paint("#9fb0bd");
  for (const side of [-1, 1]) {
    const tilt = side * 0.07;
    box(0.44, 0.035, 0.6, paints.plinth, X + side * 0.215, 0.835, Z).rotation.z = tilt;
    for (let line = 0; line < 7; line++) {
      const length = line % 3 === 2 ? 0.2 : 0.32;
      box(length, 0.003, 0.016, inkColor, X + side * 0.215, 0.862, Z - 0.22 + line * 0.07).rotation.z = tilt;
    }
  }
  box(0.92, 0.02, 0.64, paints.deepBlue, X, 0.808, Z);
  box(0.9, 0.05, 0.6, paints.plinth, X, 0.83, Z);

  /* ---------- pages float around the table; the one with the answer stays in the middle ---------- */

  const PAGE_COUNT = 9;
  const ANSWER = 4;
  const drawPage = (isAnswer) => (ctx, width, height) => {
    ctx.fillStyle = isAnswer ? "#ffe08a" : "#fff";
    ctx.fillRect(0, 0, width, height);
    for (let line = 0; line < 9; line++) {
      const isMarked = isAnswer && line > 2 && line < 6;
      ctx.fillStyle = isMarked ? "#c27a00" : "#b8c6d2";
      ctx.fillRect(18, 22 + line * 21, line % 3 === 2 ? 80 : 130, 9);
    }
  };
  const pages = Array.from({ length: PAGE_COUNT }, (_, i) => {
    const holder = new THREE.Group();
    holder.userData.place = "library";
    scene.add(holder);
    const map = drawnTexture(168, 224, drawPage(i === ANSWER));
    const material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false });
    const page = add(new THREE.PlaneGeometry(0.42, 0.56), material, 0, 0, 0, holder);
    page.userData.separate = true;
    page.scale.setScalar(i === ANSWER ? 1.3 : 0.8);
    return { holder, page };
  });
  animations.push((time) => {
    if (!world.isRoomVisible("library")) {
      return;
    }
    pages.forEach(({ holder, page }, i) => {
      if (i === ANSWER) {
        holder.position.set(X, 2.05, Z);
        page.rotation.y = Math.sin(time * 0.7) * 0.5;
      } else {
        const angle = time * 0.35 + i * 0.7;
        const y = 1.55 + Math.sin(angle * 1.6) * 0.25;
        holder.position.set(X + Math.cos(angle) * 0.95, y, Z + Math.sin(angle) * 0.76);
        page.rotation.y = -angle + Math.PI / 2;
      }
    });
  });
  const openDocuments = () => PANELS.product("omnidocs");
  clickArea("library", "Ask OmniDocs a question", openDocuments, X, 1.5, Z, 3.8, 2.4, 2.6);

  /* ---------- screen with an answer ---------- */

  const screen = drawnTexture(1024, 576, (ctx, width, height) => {
    ctx.fillStyle = "#eaf3f8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 86);
    write(ctx, "OmniDocs", 36, 58, 44, 800, "#fff", EXPANDED);
    ctx.fillStyle = COLORS.blue;
    ctx.fillRect(420, 120, 568, 66);
    write(ctx, "How do I isolate the pump?", 446, 164, 31, 600, "#fff");
    ctx.fillStyle = "#fff";
    ctx.fillRect(36, 214, 760, 230);
    ctx.fillStyle = COLORS.ink;
    ctx.font = font(31, 500);
    const answer =
      "Stop it, close the discharge valve, then the suction valve, lock and tag the breaker, and drain the casing.";
    const y = wrappedText(ctx, answer, 62, 262, 700, 42);
    write(ctx, "Source: SOP-P101, section 3", 62, y + 14, 28, 700, COLORS.blue);
  });
  box(4.6, 2.65, 0.1, paints.black, -18.75, 2.3, -27.84);
  picture(4.44, 2.5, screen, -18.75, 2.3, -27.77);
  clickArea("library", "Open OmniDocs", openDocuments, -18.75, 2.3, -27.4, 4.6, 2.8, 0.7);

  const librarian = { woman: true, scarf: "#4a2f55", skin: 0, shirt: "#6b4a78", longSleeves: true };
  walkingPerson("library", -19.3, -19.2, librarian, { speed: 0.8, hello: "It shows me the exact section" }, [
    { at: [-20.6, -19.2], wait: 5, face: 2.4 },
    { at: [-24.4, -19], wait: 5, face: WEST },
    { at: [-24.4, -23.6], wait: 4, face: WEST },
    { at: [-13.8, -26.4], wait: 5, face: NORTH },
    { at: [-14.6, -19], wait: 2 },
  ]);
  plant(-10.7, -27.3, 1.1);
  plant(-25, -14.9, 1);
};

/**
 * Open bookcases with rows of books and binders. All books of a room are drawn at once, so thousands of them cost
 * almost nothing.
 * @returns {Function} bookcase(roomId, { x, z, angle, width, height, titles }); x and z are the middle of the back
 */
window.createBookcases = ({ scene, box, block, drawnTexture, picture }, { oak, darkOak }) => {
  const { COLORS, font } = DRAW;
  const MAX_BOOKS = 4200;
  const SHELVES = 5;
  const DEPTH = 0.36;
  /** The first five are also used for binders. */
  const COVERS = ["#0a78b8", "#064a70", "#2f6d8f", "#e4e8ea", "#c9a24b", "#8a3b30", "#4f7a62", "#39434d"];
  const pick = (count) => COVERS[Math.floor(Math.random() * count)];

  const booksByRoom = {};
  /** One block of a book or a binder label, repeated for a whole room. */
  const manyBlocks = (roomId) => {
    const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), GFX.paint("#c8c8c8"), MAX_BOOKS);
    blocks.count = 0;
    blocks.frustumCulled = false;
    blocks.userData.place = roomId;
    scene.add(blocks);
    return blocks;
  };
  const booksOf = (roomId) =>
    (booksByRoom[roomId] = booksByRoom[roomId] || { covers: manyBlocks(roomId), labels: manyBlocks(roomId) });

  const helper = new THREE.Object3D();
  const color = new THREE.Color();

  return (roomId, { x, z, angle, width, height = 2.5, titles = [] }) => {
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
    /** From the place in the bookcase to the place in the room. */
    const toRoom = (across, forward) => [x + across * cosine + forward * sine, z - across * sine + forward * cosine];

    /* ---------- frame and shelves ---------- */

    const frame = new THREE.Group();
    frame.position.set(x, 0, z);
    frame.rotation.y = angle;
    frame.userData.place = roomId;
    scene.add(frame);
    const bays = Math.max(1, Math.round(width / 1.05));
    const bayWidth = width / bays;
    const shelfHeight = (height - 0.2) / SHELVES;
    box(width, height, 0.03, darkOak, 0, height / 2, 0.015, frame);
    box(width + 0.08, 0.06, DEPTH + 0.03, oak, 0, height, 0.18, frame);
    box(width, 0.1, DEPTH - 0.03, darkOak, 0, 0.05, 0.17, frame);
    for (let i = 0; i <= bays; i++) {
      box(0.045, height, DEPTH, oak, -width / 2 + i * bayWidth, height / 2, DEPTH / 2, frame);
    }
    for (let shelf = 0; shelf < SHELVES; shelf++) {
      box(width, 0.032, DEPTH - 0.01, oak, 0, 0.1 + shelf * shelfHeight, DEPTH / 2, frame);
    }

    /* ---------- books ---------- */

    const { covers, labels } = booksOf(roomId);
    const put = (blocks, across, y, forward, size, cover) => {
      if (blocks.count < MAX_BOOKS) {
        const [roomX, roomZ] = toRoom(across, forward);
        helper.position.set(roomX, y, roomZ);
        helper.rotation.y = angle;
        helper.scale.set(...size);
        helper.updateMatrix();
        blocks.setMatrixAt(blocks.count, helper.matrix);
        blocks.setColorAt(blocks.count, color.set(cover));
        blocks.count++;
      }
    };

    /** Matching binders with a white label. */
    const binders = (from, to, y) => {
      const THICKNESS = 0.068;
      const cover = pick(5);
      const binderHeight = shelfHeight * 0.8;
      const labelSize = [THICKNESS * 0.62, binderHeight * 0.24, 0.004];
      for (let left = from; left + THICKNESS < to; left += THICKNESS) {
        const middle = left + THICKNESS / 2;
        put(covers, middle, y + binderHeight / 2, 0.2, [THICKNESS - 0.006, binderHeight, 0.27], cover);
        put(labels, middle, y + binderHeight * 0.68, 0.337, labelSize, "#ffffff");
      }
    };
    /** Books of all sizes. */
    const books = (from, to, y) => {
      let left = from;
      while (left < to - 0.05) {
        const thickness = 0.03 + Math.random() * 0.032;
        const bookHeight = shelfHeight * (0.58 + Math.random() * 0.27);
        const cover = pick(8);
        const size = [thickness - 0.003, bookHeight, 0.22 + Math.random() * 0.04];
        put(covers, left + thickness / 2, y + bookHeight / 2, 0.19, size, cover);
        left += thickness;
      }
    };
    /** Three books that lie flat. */
    const lyingBooks = (middle, y) => {
      for (let i = 0; i < 3; i++) {
        put(covers, middle, y + 0.022 + i * 0.045, 0.19, [0.25 - i * 0.02, 0.042, 0.2], pick(8));
      }
    };

    for (let bay = 0; bay < bays; bay++) {
      for (let shelf = 0; shelf < SHELVES; shelf++) {
        const from = -width / 2 + bay * bayWidth + 0.04;
        const to = from + bayWidth - 0.08;
        const y = 0.1 + shelf * shelfHeight + 0.016;
        const kind = Math.random();
        if (kind > 0.62) {
          binders(from, to, y);
        } else if (kind < 0.2) {
          const end = from + (to - from) * 0.62;
          books(from, end, y);
          lyingBooks((end + to) / 2, y);
        } else {
          books(from, to, y);
        }
      }
    }

    /* ---------- titles above ---------- */

    titles.forEach((title, i) => {
      const texture = drawnTexture(640, 110, (ctx, pixelWidth, pixelHeight) => {
        ctx.fillStyle = COLORS.navy;
        ctx.fillRect(0, 0, pixelWidth, pixelHeight);
        ctx.fillStyle = "#fff";
        ctx.font = font(60, 700);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(title, pixelWidth / 2, pixelHeight / 2 + 3);
      });
      const share = width / titles.length;
      const across = -width / 2 + (i + 0.5) * share;
      picture(share * 0.8, 0.2, texture, across, height + 0.15, 0.3, 0, frame).userData.separate = true;
    });

    const corners = [toRoom(-width / 2, 0), toRoom(width / 2, DEPTH)];
    const [xs, zs] = [0, 1].map((axis) => corners.map((corner) => corner[axis]));
    block(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
  };
};
