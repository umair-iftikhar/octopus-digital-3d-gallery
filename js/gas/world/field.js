/**
 * FIELD: builds the whole gas field and prepares it for fast drawing.
 *
 * x points east, z south; one unit is one metre.
 *
 * Do not change the order in which parts are added without calculating the light again (see docs/ARCHITECTURE.md): the
 * stored light belongs to the points of the scene in exactly this order.
 *
 * @returns {object} world: the scene and everything the app needs to know about it
 */
window.buildField = () => {
  const world = {
    scene: new THREE.Scene(),
    /** Set by the app. */
    camera: null,
    /** Set by the app: true while the visitor walks, so people look at them. */
    visitorWalks: false,
    people: [],
    /** Boards that change: textures with their place. */
    liveTextures: [],
    /** The chat wall in the office; it is always up to date. */
    chatTexture: null,
    /** By station: { standAt, lookAt, viewFrom?, texture? }. viewFrom is a look from above in tours. */
    stationViews: {},
    /** Where one stands after choosing a place: [x, z, angle]. */
    arrivalPoints: {
      wells: [-55, -2.4, 0.62],
      line: [-16, -2.6, 0.1],
      plant: [27, -5.6, 0],
      rig: [-52, 8.6, 2.95],
      city: [64.5, 1.4, -1.75],
      office: [23, 10, Math.PI],
    },
  };
  const { scene } = world;
  const kit = createFieldKit(world);
  Object.assign(world, {
    blockedAreas: kit.blockedAreas,
    clickAreas: kit.clickAreas,
    animations: kit.animations,
    redraw: kit.redraw,
  });

  const { landscape, wells, pipeline, plant, rig, city, office, roadside } = FIELD_PARTS;
  [landscape, wells, pipeline, plant, rig, city, office, roadside].forEach((build) => build(kit));

  /** First look at a station in a tour: camera x, y, z, then the point it looks at. */
  const VIEWS_FROM_ABOVE = {
    wells: [-64, 3.2, -11.5, -72, 1.6, -21],
    round: [-41, 2.6, -15.5, -48, 1.3, -25],
    corr: [-28.6, 2.4, -10.4, -17, 0.7, -12.4],
    patrol: [-13, 3, -10, -2, 0.9, -14.4],
    ctrl: [11.5, 3.2, -33, 2, 1.4, -41],
    amine: [33, 9.6, -27, 24, 5.6, -41],
    pumps: [13.6, 2.6, -34.6, 22, 0.9, -36.4],
    membrane: [29, 4.4, -47.4, 18, 0.6, -53],
    teg: [38.5, 3.6, -37.4, 46, 2.2, -42],
    comp: [46.4, 2.8, -16.8, 55, 1.2, -23.6],
    meter: [30, 3.4, -11.4, 37, 1, -15],
    hse: [15.4, 2.2, -3.9, 20, 1.2, -8.4],
    rig: [-33, 10, 3, -57, 10.5, 36],
    rigdl: [-49, 2.6, 23, -53.4, 1.2, 29],
    cam: [-46, 3, 23.5, -53.4, 1.4, 28.6],
    net: [70.5, 3.2, 10.4, 90, 0.9, 13.6],
    tbs: [79.6, 3.6, -8.6, 87, 1, -15],
    wall: [23, 3.2, 16, 29, 1.7, 30],
  };
  for (const [station, viewFrom] of Object.entries(VIEWS_FROM_ABOVE)) {
    world.stationViews[station].viewFrom = viewFrom;
  }

  /* ---------- join what never moves; a few large pieces are drawn much faster than thousands of small ones ---------- */

  const canBeJoined = ({ isMesh, isInstancedMesh, children, userData, material, visible }) =>
    isMesh &&
    !isInstancedMesh &&
    !children.length &&
    !userData.separate &&
    !userData.onClick &&
    !userData.stayInScene &&
    !material.map &&
    !material.transparent &&
    visible;

  /** Parts with a name of their own stay together; all others are joined by area of the field. */
  const batchOf = ({ userData, position }) =>
    userData.batch || `${Math.floor((position.x + 110) / 38)}_${position.z > 3 ? 1 : 0}`;

  GFX.maxEdge = 1.3;
  const namedPieces = {};
  for (const mesh of GFX.joinStaticParts(scene, canBeJoined, { batchOf })) {
    namedPieces[mesh.userData.batch] = mesh;
  }
  /* what is mostly hidden is drawn last, so its hidden parts cost nothing */
  namedPieces.ground.renderOrder = 5;
  namedPieces.dunes.renderOrder = 6;

  const { officeFloor, officeCeiling } = GFX.buildFlatFaces();
  scene.add(officeFloor, officeCeiling);
  officeFloor.renderOrder = 4;
  /* roof and ceiling are hidden in the view from above */
  world.officeRoof = namedPieces.roof;
  world.officeCeiling = new THREE.Group();
  world.officeCeiling.add(officeCeiling, namedPieces.lamps);
  scene.add(world.officeCeiling);

  /* printed signs get the light of their place; live screens shine by themselves */
  const liveTextures = new Set(world.liveTextures);
  scene.traverse(({ isMesh, material, userData }) => {
    if (isMesh && material.map && !userData.separate && !liveTextures.has(material.map)) {
      GFX.printedBoards.push(material);
    }
  });

  /** Ring that shows where the visitor stands, for the view from above. */
  world.visitorMarker = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 2.4, 32),
    kit.shining("#064A70", { side: THREE.DoubleSide }),
  );
  world.visitorMarker.rotation.x = -Math.PI / 2;
  world.visitorMarker.visible = false;
  scene.add(world.visitorMarker);

  return world;
};
