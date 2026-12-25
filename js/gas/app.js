/**
 * GAS FIELD APP: starts the gas field page and draws every picture.
 *
 * The world is built in world/, the words and the simulated readings come from data/, the side panel from panels/.
 *
 * Modes: "intro" the start page, "walk" on foot, "panel" the side panel is open, "tour" a guided tour, "drone" from above.
 */
PAGE.start(["500 20px Archivo", "800 expanded 60px Archivo"], async () => {
  const { angleTowards, shortestTurn } = NAVIGATION;
  const $ = (selector) => document.querySelector(selector);
  const EYE_HEIGHT = 1.68;
  const BODY_RADIUS = 0.34;
  const FIELD_BORDER = { west: -103, east: 110, north: -62, south: 62 };

  const settings = { sens: 1, quality: "auto", narr: true, ...MEMORY.get("set", {}) };
  const visitor = { x: -52, z: -1, yaw: 0.9, pitch: 0, speedX: 0, speedZ: 0 };

  const view = new View({ canvas: $("#view"), settings, exposure: 0.95, near: 1.5, far: 800 });
  const { camera, renderer } = view;

  const world = GFX.buildRepeatable(buildField);
  const { scene } = world;
  world.camera = camera;
  await Promise.all([
    GFX.applyStoredLight(window.LIGHT_FIELD),
    GFX.loadMaterialPictures(window.MATERIAL_PICTURES),
    PEOPLE.ready,
  ]);
  GFX.paintSky(renderer, world.sky, [38, 70, 30]);

  /* ---------- modes ---------- */

  let mode = "intro";
  /** Where to return to when the panel is closed: "walk" or "drone". */
  let modeBehindPanel = "walk";
  let mustDraw = true;
  const isSeenFromAbove = () => mode === "drone" || (mode === "panel" && modeBehindPanel === "drone");

  const setMode = (newMode) => {
    if (newMode === "panel" && mode !== "panel") {
      modeBehindPanel = mode === "drone" ? "drone" : "walk";
    }
    mode = newMode;
    const fromAbove = isSeenFromAbove();
    document.body.dataset.mode = { drone: "3d", intro: "start" }[mode] || mode; /* names used in the style sheets */
    orbit.enabled = mode === "drone";
    scene.fog.near = fromAbove ? 220 : 110;
    scene.fog.far = fromAbove ? 560 : 330;
    camera.near = mode === "drone" || mode === "intro" ? 1.5 : 0.08;
    world.officeRoof.visible = world.officeCeiling.visible = !fromAbove;
    world.visitorMarker.visible = fromAbove;
    if (mode !== "walk") {
      controls.stopMoving();
    }
    setLens();
    showKeyHint();
  };

  const setLens = () => {
    const isUpright = innerWidth < innerHeight;
    const panelBesideView = mode === "panel" && innerWidth > 1000;
    view.setLens({ fieldOfView: isUpright ? 80 : 66, shift: panelBesideView ? 300 : 0 });
    mustDraw = true;
  };
  addEventListener("resize", setLens);

  let hintTimer = 0;
  const showKeyHint = () => {
    const hint = $("#keys");
    hint.textContent =
      mode === "drone"
        ? "Drag to turn, scroll to zoom, click a sign to go there"
        : controls.isTouch
          ? "Tap the ground to walk. Drag to look. Tap a board to open it."
          : controls.isCaptured
            ? "W A S D to walk, Shift to run, click to open, right click for the menu"
            : "Click here to look around with the mouse";
    hint.classList.remove("seen");
    clearTimeout(hintTimer);
    if (controls.isCaptured || mode === "drone") {
      hintTimer = setTimeout(() => hint.classList.add("seen"), 8000);
    }
  };

  /* ---------- places ---------- */

  const isBlocked = (x, z) =>
    x < FIELD_BORDER.west ||
    x > FIELD_BORDER.east ||
    z < FIELD_BORDER.north ||
    z > FIELD_BORDER.south ||
    world.blockedAreas.some(
      ([west, east, north, south]) =>
        x > west - BODY_RADIUS && x < east + BODY_RADIUS && z > north - BODY_RADIUS && z < south + BODY_RADIUS,
    );
  const canStand = (x, z) => !isBlocked(x, z);
  const freePlace = (x, z) =>
    NAVIGATION.nearestFree([x, z], canStand, { step: 0.4, maxRadius: 6, directions: 16 }) || [x, z];
  const routes = new NAVIGATION.RouteFinder({ west: -104, north: -63, east: 111, south: 63 }, isBlocked);

  /** The zone of the field in which the visitor is. */
  const zoneOf = ({ x, z }) => {
    if (z > 12 && x > 8 && x < 50) {
      return "office";
    }
    if (z > 12 && x < -26) {
      return "rig";
    }
    if (x > 62) {
      return "city";
    }
    if (x > -2 && z < 4) {
      return "plant";
    }
    if (x <= -30 && z < 6) {
      return "wells";
    }
    if (z < 6) {
      return "line";
    }
    return x < 0 ? "rig" : "office";
  };

  /** Puts the visitor somewhere. lookAt is a point [x, y, z] or an angle. */
  const placeVisitor = ([x, z], lookAt) => {
    const yaw = Array.isArray(lookAt) ? angleTowards(lookAt[0] - x, lookAt[2] - z) : lookAt;
    Object.assign(visitor, { x, z, yaw, pitch: 0, speedX: 0, speedZ: 0 });
    walkTarget = null;
  };

  /** Where to stand for a board; on a narrow screen further away, until the whole board fits. */
  const viewingPlace = ({ standAt, lookAt }, extraDistance = 0) => {
    const dx = standAt[0] - lookAt[0];
    const dz = standAt[1] - lookAt[2];
    const distance = Math.hypot(dx, dz) || 1;
    const visibleWidth = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    const needed = ((distance / 1.16) * 1.12) / visibleWidth;
    const factor = (Math.max(distance, needed) + extraDistance) / distance;
    return freePlace(lookAt[0] + dx * factor, lookAt[2] + dz * factor);
  };

  const goToStation = (id) => {
    const station = world.stationViews[id];
    placeVisitor(viewingPlace(station), station.lookAt);
    visitor.pitch = 0.04;
  };

  const goToPlace = (zone) => {
    tours.end();
    const [x, z, angle] = world.arrivalPoints[zone];
    placeVisitor(freePlace(x, z), angle);
    panel.close();
    setMode("walk");
    controls.capture();
  };

  const goToGallery = () => {
    controls.release();
    location.href = "index.html#room=sites";
  };

  /* ---------- walking ---------- */

  /** Where the visitor walks to after a click: { way, seconds, stuckSeconds, attempts, onArrive, lookAt }, or null. */
  let walkTarget = null;

  /** Walks to a place, and then opens something if `onArrive` is given. */
  const walkTo = (place, { onArrive, lookAt } = {}) => {
    walkTarget = {
      goal: place,
      way: routes.find([visitor.x, visitor.z], place),
      seconds: 0,
      stuckSeconds: 0,
      attempts: 0,
      onArrive,
      lookAt,
    };
  };

  const isPersonInTheWay = (x, z) =>
    world.people.some(({ group: { position } }) => {
      const distance = Math.hypot(position.x - x, position.z - z);
      const isCloserThanBefore = distance < Math.hypot(position.x - visitor.x, position.z - visitor.z);
      return position.y < 2 && distance < 0.62 && isCloserThanBefore;
    });

  /** Speed towards the walk target, or null when the visitor stops. */
  const speedTowardsTarget = (delta) => {
    const target = walkTarget;
    target.seconds += delta;
    if (target.way.length > 1 && Math.hypot(target.way[0][0] - visitor.x, target.way[0][1] - visitor.z) < 0.35) {
      target.way.shift();
    }
    const dx = target.way[0][0] - visitor.x;
    const dz = target.way[0][1] - visitor.z;
    const distance = Math.hypot(dx, dz);
    const isStuck = Math.hypot(visitor.speedX, visitor.speedZ) < 0.3;
    target.stuckSeconds = isStuck ? target.stuckSeconds + delta : 0;

    if (distance < 0.35 || target.stuckSeconds > 1.2 || target.seconds > 60) {
      arrive(target);
      return null;
    }
    if (target.stuckSeconds > 0.5 && target.attempts < 6) {
      const [x, z] = freePlace(Math.round(visitor.x * 2) / 2, Math.round(visitor.z * 2) / 2);
      Object.assign(visitor, { x, z });
      target.way = routes.find([x, z], target.goal);
      target.stuckSeconds = 0;
      target.attempts++;
      return null;
    }
    const speed = target.way.length > 1 ? 6.5 : Math.min(8, 1.5 + distance * 1.6);
    if (!controls.isCaptured && !controls.drag) {
      visitor.yaw += shortestTurn(angleTowards(dx, dz) - visitor.yaw) * Math.min(1, delta * 3);
    }
    return [(dx / distance) * speed, (dz / distance) * speed];
  };

  const arrive = ({ goal, onArrive, lookAt }) => {
    walkTarget = null;
    if (onArrive && Math.hypot(goal[0] - visitor.x, goal[1] - visitor.z) < 5) {
      visitor.yaw = angleTowards(lookAt.x - visitor.x, lookAt.z - visitor.z);
      visitor.pitch = 0;
      onArrive();
    }
  };

  const walk = (delta) => {
    if (controls.isMovingByKeys) {
      walkTarget = null;
    }
    const followsTarget = !!walkTarget;
    const speed = followsTarget
      ? speedTowardsTarget(delta)
      : NAVIGATION.speedFromKeys(visitor, controls.keys, delta, { walkSpeed: 5, runSpeed: 11 });
    if (!speed) {
      return;
    }
    if (isBlocked(visitor.x, visitor.z)) {
      [visitor.x, visitor.z] = freePlace(visitor.x, visitor.z);
      return;
    }
    NAVIGATION.move(
      visitor,
      speed,
      delta,
      10,
      (x, z) => !isBlocked(x, z) && (followsTarget || !isPersonInTheWay(x, z)),
    );
  };

  /* ---------- mouse, touch and keyboard ---------- */

  /** What the visitor faces and could open, or null. */
  let facing = null;

  const openFacing = () => {
    if (facing && mode === "walk") {
      facing.userData.onClick();
    }
  };

  /** A click on a thing opens it, from far away after walking there. A click on the ground walks there. */
  const tapWhileWalking = (screenX, screenY) => {
    if (controls.isCaptured && facing) {
      openFacing();
      return;
    }
    const { hit, floor, floorDistance } = view.pick(screenX, screenY, world.clickAreas, 70);
    if (hit && hit.distance < Math.min(60, floorDistance + 1)) {
      const { onClick } = hit.object.userData;
      if (hit.distance < 7) {
        onClick();
        return;
      }
      const dx = visitor.x - hit.point.x;
      const dz = visitor.z - hit.point.z;
      const distance = Math.hypot(dx, dz);
      const place = freePlace(hit.point.x + (dx / distance) * 4.6, hit.point.z + (dz / distance) * 4.6);
      walkTo(place, { onArrive: onClick, lookAt: hit.point });
    } else if (floor) {
      walkTo(freePlace(...floor));
    }
  };

  const controls = new Controls({
    canvas: view.canvas,
    visitor,
    settings,
    isWalking: () => mode === "walk",
    usesMouseLook: () => true,
    onTap: (screenX, screenY) => {
      if (mode === "walk") {
        tapWhileWalking(screenX, screenY);
      } else if (mode === "drone") {
        const { floor } = view.pick(screenX, screenY, [], 500);
        if (floor) {
          placeVisitor(freePlace(...floor), visitor.yaw);
          setMode("walk");
          controls.capture();
        }
      }
    },
    onCapture: (isCaptured, byVisitor) => {
      showKeyHint();
      if (byVisitor && mode === "walk") {
        showDroneView();
      }
    },
  });
  document.body.classList.toggle("touch", controls.isTouch);
  $("#prompt").onclick = openFacing;

  const SHORTCUTS = {
    KeyE: openFacing,
    KeyH: goToGallery,
    KeyM: () => PANELS.places(),
    KeyG: () => PANELS.tours(),
    KeyT: () => PANELS.stories(),
    KeyC: () => PANELS.checklists(),
  };
  addEventListener("keydown", (event) => {
    const { code, target } = event;
    const isTyping = target.matches && target.matches("input, select, textarea");
    if (isTyping && code !== "Escape") {
      return;
    }
    if (code === "Escape") {
      if (panel.isOpen) {
        panel.close();
      } else if (mode === "tour") {
        tours.end();
      } else if (mode === "walk") {
        showDroneView();
      }
      return;
    }
    if (panel.isOpen || mode === "intro") {
      return;
    }
    if ((mode === "walk" || mode === "tour") && controls.pressKey(code)) {
      tours.end();
      event.preventDefault();
    } else if (!event.repeat) {
      if (SHORTCUTS[code]) {
        SHORTCUTS[code]();
      } else if (code === "Enter" && document.activeElement === view.canvas) {
        openFacing();
      } else if (/^Digit[1-6]$/.test(code)) {
        goToPlace(GAS.places[code.slice(5) - 1][0]);
      }
    }
  });

  /* ---------- side panel ---------- */

  const panel = new SidePanel({
    onOpen: () => {
      tours.end();
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
      setMode("panel");
    },
    onClose: () => {
      setMode(modeBehindPanel);
      view.canvas.focus();
      if (mode === "walk") {
        controls.capture();
      }
    },
  });
  $("#panel-close").onclick = () => panel.close();

  /* ---------- drone view ---------- */

  const orbit = view.createOrbitControls({ minDistance: 18, maxDistance: 250, maxPolarAngle: Math.PI * 0.46 });

  const showDroneView = () => {
    tours.end();
    panel.hide();
    setMode("drone");
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    camera.up.set(0, 1, 0);
    orbit.target.set(2, 0, -2);
    camera.position.set(4, 66, 92).multiplyScalar(innerWidth < innerHeight ? 1.95 : 1.14);
    orbit.update();
  };

  /** Where the names of the zones float. */
  const ZONE_LABELS = {
    wells: [-50, 9, -24],
    line: [-12, 5, -13],
    plant: [34, 17, -36],
    rig: [-58, 46, 36],
    city: [86, 12, 4],
    office: [29, 13, 25],
  };
  const zoneLabels = GAS.places.map(([zone, name, icon]) => {
    const label = UI.element("button", {
      type: "button",
      class: "lbl3d",
      tabindex: -1,
      onclick: () => goToPlace(zone),
    });
    label.innerHTML = iconSVG(icon) + name;
    $("#labels").append(label);
    return { label, position: new THREE.Vector3(...ZONE_LABELS[zone]) };
  });

  const placeZoneLabels = () => {
    for (const { label, position } of zoneLabels) {
      const spot = mode === "drone" ? view.screenPosition(position) : null;
      label.style.display = spot ? "" : "none";
      if (spot) {
        const x = Math.max(74, Math.min(innerWidth - 74, spot[0]));
        label.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${spot[1].toFixed(1)}px)`;
      }
    }
  };

  /* ---------- tours ---------- */

  const tours = createFieldTours({ view, visitor, settings, viewingPlace, freePlace, setMode, EYE_HEIGHT });

  /** Starts a tour or a story. */
  const playTour = (stops, options) => {
    tours.end();
    panel.hide();
    $("#intro").hidden = true;
    setMode("tour");
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    tours.play(stops, options);
  };

  /* ---------- buttons for the station nearby ---------- */

  let shownNearby = "";
  const showNearbyButtons = () => {
    const zone = zoneOf(visitor);
    let nearest = null;
    let nearestDistance = 9;
    for (const id of GAS.STATION_ORDER) {
      const { lookAt } = world.stationViews[id];
      const distance = Math.hypot(lookAt[0] - visitor.x, lookAt[2] - visitor.z);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = id;
      }
    }
    if (shownNearby === zone + nearest) {
      return;
    }
    shownNearby = zone + nearest;
    const [, name, icon] = GAS.places.find(([id]) => id === zone);
    $("#room").innerHTML = iconSVG(icon) + `<span>${name}</span>`;
    $("#quick").replaceChildren(...(nearest ? PANELS.stationButtons(nearest) : []));
  };

  /* ---------- draw ---------- */

  /** The person would stand between the camera and what the tour shows. */
  const hidesTheView = ({ x, z }) => {
    const { stop, tour } = tours;
    if (!stop || !tour.way || tour.way.isShowingOverview) {
      return false;
    }
    const { position } = camera;
    const dx = stop.lookAt[0] - position.x;
    const dz = stop.lookAt[2] - position.z;
    const share = ((x - position.x) * dx + (z - position.z) * dz) / (dx * dx + dz * dz);
    const besideLine = Math.hypot(position.x + dx * share - x, position.z + dz * share - z);
    return share > 0 && share < 0.96 && besideLine < 0.6 + 2.4 * share;
  };

  const showPeople = () => {
    const MINIMUM_DISTANCE = mode === "tour" ? 1 : 0.5;
    for (const { group, options } of world.people) {
      const { position } = group;
      const distance = Math.hypot(position.x - camera.position.x, position.z - camera.position.z);
      const isFarEnough =
        isSeenFromAbove() || mode === "intro" || options.sitting || distance > MINIMUM_DISTANCE || position.y > 2;
      group.visible = isFarEnough && !hidesTheView(position);
    }
  };

  /** Draws one board again when there is a new reading; only boards that are near. */
  let nextBoard = 0;
  const updateOneBoard = () => {
    const { liveTextures } = world;
    for (let i = 0; i < liveTextures.length; i++) {
      nextBoard = (nextBoard + 1) % liveTextures.length;
      const texture = liveTextures[nextBoard];
      const { drawnAt, position } = texture.userData;
      const isUpToDate = drawnAt === GAS.time && texture !== world.chatTexture;
      const distance = Math.hypot(position[0] - camera.position.x, position[1] - camera.position.z);
      if (isUpToDate || (distance > 47 && drawnAt !== undefined)) {
        continue;
      }
      texture.userData.drawnAt = GAS.time;
      world.redraw(texture);
      return;
    }
  };

  const findFacing = () => {
    const isWalking = mode === "walk";
    if (isWalking) {
      showNearbyButtons();
      const { hit } = view.pick(innerWidth / 2, innerHeight / 2, world.clickAreas, 9);
      facing = hit && hit.object;
    }
    const showsPrompt = isWalking && facing && (controls.isTouch || controls.isCaptured);
    $("#prompt").hidden = !showsPrompt;
    if (showsPrompt) {
      const { label } = facing.userData;
      $("#prompt-text").textContent = typeof label === "function" ? label() : label;
    }
    $("#g-what").classList.toggle("alert", GAS.alarms.length > 0);
    $("#g-what").dataset.n = GAS.alarms.length || "";
  };

  const placeCamera = (time) => {
    if (mode === "intro") {
      const angle = time * 0.05 + 2.2;
      camera.position.set(Math.cos(angle) * 86 - 4, 30 + Math.sin(time * 0.1) * 4, Math.sin(angle) * 70);
      camera.lookAt(0, 4, -6);
    } else if (isSeenFromAbove()) {
      world.visitorMarker.position.set(visitor.x, 0.12, visitor.z);
      if (orbit.enabled) {
        orbit.update();
      }
    } else {
      const eyeHeight = mode === "tour" ? visitor.eyeHeight : EYE_HEIGHT;
      view.followVisitor(visitor, visitor.x, eyeHeight, visitor.z);
    }
    camera.updateMatrixWorld();
    world.sky.position.set(camera.position.x, 0, camera.position.z);
  };

  const updateBoards = PAGE.everyFew(0.09, updateOneBoard);
  const updateFacing = PAGE.everyFew(0.1, findFacing);

  let pictureNumber = 0;

  const drawPicture = ({ seconds, delta, milliseconds }) => {
    if (mode === "walk") {
      walk(delta);
    } else if (mode === "tour" && tours.tour) {
      tours.update(delta);
    }
    placeCamera(seconds);
    world.visitorWalks = mode === "walk" || mode === "panel";
    showPeople();
    world.animations.forEach((animate) => animate(seconds, delta));
    updateBoards(delta);
    updateFacing(delta);
    placeZoneLabels();
    view.quality.measure(milliseconds, seconds);

    /* behind an open panel a third of the pictures is enough */
    pictureNumber++;
    if (mode !== "panel" || pictureNumber % 3 === 0 || mustDraw) {
      mustDraw = false;
      view.draw(scene);
    }
  };
  const clock = PAGE.createClock(drawPicture);

  /* ---------- start ---------- */

  window.APP = {
    world,
    visitor,
    camera,
    renderer,
    settings,
    panel,
    tours,
    mode: () => mode,
    setMode,
    frame: clock.frame,
    isBlocked,
    walkTo,
    goToStation,
    goToPlace,
    goToGallery,
    playTour,
    showDroneView,
    releaseMouse: () => controls.release(),
  };
  window.PANELS = createFieldPanels(APP);

  PAGE.showIcons();
  $("#home").onclick = goToGallery;
  $("#g-tours").onclick = PANELS.tours;
  $("#g-places").onclick = PANELS.places;
  $("#g-what").onclick = PANELS.stories;
  $("#g-list").onclick = PANELS.myList;
  $("#g-more").onclick = PANELS.more;
  $("#g-drone").onclick = () => {
    if (mode === "drone") {
      setMode("walk");
      controls.capture();
    } else {
      showDroneView();
    }
  };
  $("#i-tour").onclick = () => PANELS.startTour("quick");
  $("#i-choose").onclick = () => {
    $("#intro").hidden = true;
    PANELS.tours();
  };
  $("#i-walk").onclick = () => {
    $("#intro").hidden = true;
    goToPlace("wells");
  };

  view.resize();
  setMode("intro");
  document.body.classList.add("ready");
  clock.start();

  /** Counts down on the start page, then starts the short tour. A click on the page stops the countdown. */
  const startTourSoon = () => {
    let left = 12;
    const timer = setInterval(() => {
      if (mode !== "intro" || $("#intro").hidden) {
        clearInterval(timer);
      } else if (!document.hidden) {
        left--;
        $("#i-auto").textContent = `The tour starts by itself in ${left} s`;
        if (left <= 0) {
          clearInterval(timer);
          PANELS.startTour("quick");
        }
      }
    }, 1000);
    $("#intro").addEventListener("pointerdown", () => {
      clearInterval(timer);
      $("#i-auto").textContent = "";
    });
  };

  /* links from the gallery: #tour=quick starts a tour, #place=rig opens the field at that zone */
  const link = new URLSearchParams(location.hash.slice(1));
  NOTICE.whenAccepted(() => {
    if (link.get("tour")) {
      setTimeout(() => mode === "intro" && PANELS.startTour(link.get("tour")), 1600);
    } else if (world.arrivalPoints[link.get("place")]) {
      $("#intro").hidden = true;
      const [x, z, angle] = world.arrivalPoints[link.get("place")];
      placeVisitor([x, z], angle);
      setMode("walk");
    } else if (!window.TEST_WITHOUT_CLOCK) {
      startTourSoon();
    }
  });
});
