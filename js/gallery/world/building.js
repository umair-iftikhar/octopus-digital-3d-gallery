/**
 * BUILDING: builds all rooms of the gallery and prepares them for fast drawing.
 *
 * x points east, z south; one unit is one metre.
 *
 * Do not change the order in which rooms and parts are added without calculating the light again (see
 * docs/ARCHITECTURE.md): the stored light belongs to the points of the scene in exactly this order.
 *
 * @returns {object} world: the scene and everything the app needs to know about it
 */
window.buildGallery = () => {
  const world = {
    scene: new THREE.Scene(),
    /** By id: name, bounds [west, east, north, south] and the place to start: [x, z, angle]. The order is the menu. */
    rooms: {
      hall: { name: "Main hall", bounds: [-10, 10, -14, 14], start: [0, 12, 0] },
      history: { name: "History", bounds: [-38, -10, -9, 9], start: [-12, 0, Math.PI / 2] },
      factory: { name: "Digital factory", bounds: [10, 44, -14, 14], start: [12.5, 0, -Math.PI / 2] },
      office: { name: "Manager's office", bounds: [10, 24, -26, -14], start: [12.2, -15.4, -0.55] },
      leaders: { name: "Leadership and vision", bounds: [-10, 10, -28, -14], start: [0, -15.5, 0] },
      diglog: { name: "Digital Log area", bounds: [-34, -10, 14, 32], start: [-11.6, 20.6, Math.PI / 2] },
      fuel: { name: "Fuel station", bounds: [10, 38, 14, 36], start: [11.6, 20.6, -Math.PI / 2] },
      twin: { name: "Twin lab", bounds: [24, 44, -26, -14], start: [38.5, -15.6, 0.5] },
      library: { name: "Document library", bounds: [-26, -10, -28, -14], start: [-11.6, -16, 1.1] },
      stories: { name: "Customer stories", bounds: [-10, 10, 14, 28], start: [0, 15.6, Math.PI] },
      sites: { name: "Sites", bounds: [-10, 10, 28, 40], start: [0, 30.4, Math.PI] },
    },
    /** The room in which the visitor is; set by the app. */
    room: "hall",
    /** Set by the app. */
    camera: null,
    /** Set by the app: true while the visitor walks, so people greet them. */
    visitorWalks: false,
    /** Ceilings, lamps and roofs; hidden in the view from above. */
    ceilings: [],
    /** Machines with an ID tag; see factory.js. */
    machines: [],
    /** Values that float over the factory in the utilities layer: { x, y, z, read, isWarning? }. */
    utilityReadings: [],
    /** Boards that change with every reading. */
    liveTextures: [],
    /** Boards that are drawn again when something special happens. */
    chatTexture: null,
    meetingTexture: null,
    welcomeTexture: null,
    portraits: {},
    /** Loaded portrait photos by leader. */
    photoImages: {},
    /** Digital Log: where to stand at a checkpoint, and whether the visitor does the round now. */
    checkpoints: {},
    roundsPaused: false,
  };
  const { scene } = world;
  scene.background = new THREE.Color("#dfe9ef");
  const kit = createGalleryKit(world);
  Object.assign(world, {
    blockedAreas: kit.blockedAreas,
    clickAreas: kit.clickAreas,
    animations: kit.animations,
    redraw: kit.redraw,
  });

  const { roomGroups, wallMesh } = buildRooms(world, kit);
  Object.assign(world, { roomGroups });
  addMarkers(world, kit);

  /* printed boards take the light of their room; screens shine by themselves */
  const screens = new Set([...world.liveTextures, world.chatTexture, world.meetingTexture]);
  scene.traverse(({ isMesh, material, userData }) => {
    const map = isMesh && material.map;
    if (map && !userData.separate && !screens.has(map) && !map.userData.shinesItself) {
      GFX.printedBoards.push(material);
    }
  });

  /* ---------- what the app can do with the building ---------- */

  /** Rooms that can be seen through the doors of a room. */
  const NEIGHBOURS = {
    hall: ["history", "factory", "leaders", "stories"],
    history: ["hall", "factory"],
    factory: ["hall", "office", "twin", "history"],
    office: ["factory", "leaders"],
    leaders: ["hall", "office", "library", "stories"],
    stories: ["hall", "diglog", "fuel", "leaders", "sites"],
    sites: ["stories"],
    diglog: ["stories", "fuel"],
    fuel: ["stories", "diglog"],
    twin: ["factory"],
    library: ["leaders"],
  };

  /** Draws only what can be seen from a room, or everything in the view from above. */
  world.showRoom = (roomId, isFromAbove) => {
    for (const [id, group] of Object.entries(roomGroups)) {
      group.visible = isFromAbove || id === roomId || NEIGHBOURS[roomId].includes(id);
    }
    world.outside.visible = !isFromAbove;
  };
  world.isRoomVisible = (roomId) => roomGroups[roomId].visible;

  /** In the view from above the roof is gone and the walls are clear. */
  world.openRoof = (isOpen) => {
    world.ceilings.forEach((part) => (part.visible = !isOpen));
    const { material } = wallMesh;
    if (material.transparent !== isOpen) {
      Object.assign(material, { transparent: isOpen, opacity: isOpen ? 0.2 : 1, depthWrite: !isOpen });
      material.needsUpdate = true;
    }
    world.visitorMarker.visible = isOpen;
  };

  world.roomAt = kit.roomAt;
  world.paintMachines();
  return world;
};

/** Calls the builders of all rooms, then sorts all parts into one group per room and joins what never moves. */
window.buildRooms = (world, kit) => {
  const { scene, rooms } = world;
  const { shell, hall, history, leadership, factory, office } = ROOM_BUILDERS;
  const { stories, sites, digitalLog, fuelStation, twinLab, library, hosts } = ROOM_BUILDERS;
  const builders = [shell, hall, history, leadership, factory, office];
  builders.push(stories, sites, digitalLog, fuelStation, twinLab, library, hosts);
  builders.forEach((build) => build(kit));

  /* ---------- one group per room, so rooms that cannot be seen are not drawn ---------- */

  const roomGroups = {};
  for (const id of Object.keys(rooms)) {
    roomGroups[id] = new THREE.Group();
    roomGroups[id].userData.stayInScene = true;
    scene.add(roomGroups[id]);
  }
  const box = new THREE.Box3();
  const middle = new THREE.Vector3();
  const roomOf = (part) => {
    if (rooms[part.userData.place]) {
      return part.userData.place;
    }
    if (part.isSprite) {
      return kit.roomAt(part.position.x, part.position.z);
    }
    part.updateMatrixWorld(true);
    box.setFromObject(part).getCenter(middle);
    return kit.roomAt(middle.x, middle.z);
  };
  for (const part of [...scene.children]) {
    const isClickArea = part.userData.onClick && !part.isSprite;
    const roomId = !part.userData.stayInScene && !isClickArea && roomOf(part);
    if (roomId) {
      roomGroups[roomId].add(part);
    }
  }

  /* ---------- join what never moves: a few large pieces are drawn much faster than thousands of small ones ---------- */

  const overheadParts = new Set(world.ceilings);
  const canBeJoined = (mesh) =>
    mesh.isMesh &&
    !mesh.isInstancedMesh &&
    !mesh.children.length &&
    !mesh.userData.separate &&
    !mesh.userData.onClick &&
    !mesh.userData.stayInScene &&
    !mesh.material.map &&
    mesh.visible &&
    !overheadParts.has(mesh);
  const isOverhead = (mesh) => mesh.isMesh && overheadParts.has(mesh);

  for (const group of Object.values(roomGroups)) {
    GFX.joinStaticParts(group, canBeJoined);
  }
  for (const group of Object.values(roomGroups)) {
    world.ceilings.push(...GFX.joinStaticParts(group, isOverhead, { deep: false }));
  }
  world.ceilings = world.ceilings.filter((part) => part.parent);
  world.ceilings.forEach((part) => (part.renderOrder = 2));

  /* what is mostly hidden is drawn last, so its hidden parts cost nothing */
  const { walls: wallMesh, ...floorsAndCeilings } = GFX.buildFlatFaces();
  wallMesh.material = GFX.wallMaterial();
  wallMesh.renderOrder = 2;
  scene.add(wallMesh);
  for (const [name, mesh] of Object.entries(floorsAndCeilings)) {
    const [kind, roomId] = name.split(":");
    mesh.renderOrder = 3;
    roomGroups[roomId].add(mesh);
    if (kind === "ceiling") {
      world.ceilings.push(mesh);
    }
  }

  for (const texture of [...world.liveTextures, world.chatTexture]) {
    GFX.keepSharp(texture);
    texture.needsUpdate = true;
  }
  /* boards never move, so their position is calculated only once */
  for (const group of Object.values(roomGroups)) {
    for (const child of group.children) {
      if (child.isMesh && child.material.map && !child.userData.separate) {
        child.updateMatrix();
        child.matrixAutoUpdate = false;
      }
    }
  }
  return { roomGroups, wallMesh };
};

/** Rings on the floor: where a click leads to, and where the visitor stands in the view from above. */
window.addMarkers = (world, { add, shining }) => {
  const ring = (inner, outer, sides, y, material) => {
    const marker = add(new THREE.RingGeometry(inner, outer, sides), material, 0, y, 0);
    marker.rotation.x = -Math.PI / 2;
    marker.visible = false;
    return marker;
  };
  const clear = { transparent: true, opacity: 0.85, depthWrite: false };
  world.floorMarker = ring(0.2, 0.3, 36, 0.03, shining("#0A78B8", clear));
  world.visitorMarker = ring(0.7, 1, 32, 0.06, shining("#064A70", { side: THREE.DoubleSide }));
};
