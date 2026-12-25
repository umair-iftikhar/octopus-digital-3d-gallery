/**
 * GALLERY APP: starts the gallery page and draws every picture.
 *
 * The rooms are built in world/, the texts and the simulated plant come from data/, the side panel from panels/.
 *
 * Modes: "start" the start page, "walk" on foot, "3d" and "2d" from above, "tour" a guided tour, "panel" the side panel
 * is open, "map" the floor plan is open. The style sheet uses the same names (body[data-mode]).
 */
PAGE.start(["500 20px Archivo", "800 expanded 60px Archivo", "900 expanded 60px Archivo"], async () => {
  const { angleTowards, shortestTurn, smoothing } = NAVIGATION;
  const $ = (selector) => document.querySelector(selector);
  const EYE_HEIGHT = 1.66;
  const BODY_RADIUS = 0.34;
  const ENTRANCE = { x: 0.9, z: 12.6, yaw: 0, pitch: 0.04 };

  const settings = {
    sens: 1,
    fov: 0,
    quality: "auto",
    lang: "en",
    sound: false,
    night: false,
    calm: false,
    big: false,
    fps: true,
    narr: true,
    ...MEMORY.get("set", {}),
  };
  const saveSettings = () => MEMORY.set("set", settings);
  const visitor = { ...ENTRANCE, speedX: 0, speedZ: 0 };

  const view = new View({ canvas: $("#view"), settings, exposure: 1.06, near: 0.06, far: 560 });
  const { camera, renderer } = view;
  renderer.localClippingEnabled = true; /* the fuel in the tanks is cut off at its level */

  const world = GFX.buildRepeatable(buildGallery);
  const { scene, rooms } = world;
  world.camera = camera;
  GFX.paintSky(renderer, world.sky, [9, 16, 7]);
  await Promise.all([
    GFX.applyStoredLight(window.LIGHT_HALL),
    GFX.loadMaterialPictures(window.MATERIAL_PICTURES),
    PEOPLE.ready,
  ]);

  /* ---------- modes ---------- */

  let mode = "start";
  /** Where to return to when a panel or the map is closed: "walk", "3d" or "2d". */
  let modeBehind = "walk";
  const isOverlay = () => mode === "panel" || mode === "map";
  const isFromAbove = () => ["3d", "2d"].includes(isOverlay() ? modeBehind : mode);
  const isWalking = () => mode === "walk";

  const setMode = (newMode) => {
    if (newMode === "panel" || newMode === "map") {
      modeBehind = ["walk", "3d", "2d"].includes(mode) ? mode : modeBehind;
    } else {
      modeBehind = ["3d", "2d"].includes(newMode) ? newMode : "walk";
    }
    mode = newMode;
    const fromAbove = isFromAbove();
    document.body.dataset.mode = mode;
    world.openRoof(fromAbove);
    world.showRoom(world.room, fromAbove);
    world.visitorWalks = isWalking() || mode === "tour";
    world.floorMarker.visible = false;
    overview.orbit.enabled = mode === "3d" || mode === "2d";
    overview.updateMachineTags(fromAbove);
    for (const button of document.querySelectorAll("[data-m]")) {
      button.classList.toggle("on", button.dataset.m === mode);
    }
    if (!isWalking()) {
      walkTarget = null;
      controls.stopMoving();
    }
    $("#tip").hidden = true;
    view.canvas.style.cursor = "";
    setLens();
    showKeyHint();
  };

  const setLens = () => {
    const isUpright = innerWidth < innerHeight;
    if (isFromAbove()) {
      view.setLens({ fieldOfView: isUpright ? 62 : 42, shift: innerWidth > 900 ? 70 : 0 });
      return;
    }
    let shift = 0;
    if (mode === "start" && innerWidth > 900) {
      shift = -innerWidth * 0.24;
    } else if (mode === "panel" && innerWidth > 1000) {
      shift = 300;
    }
    view.setLens({ fieldOfView: (isUpright ? 82 : 68) + settings.fov, shift });
  };
  addEventListener("resize", setLens);

  const keyHint = () => {
    if (mode === "3d") {
      return "Drag to turn, scroll to zoom, click a room or a machine";
    }
    if (mode === "2d") {
      return "Drag to move, scroll to zoom, click a room or a machine";
    }
    if (controls.isTouch) {
      return "Tap the floor to walk. Drag to look. Tap a screen to try it.";
    }
    if (!settings.fps) {
      return "Click the floor to walk. Drag to look. Click a screen to try it.";
    }
    return controls.isCaptured
      ? "Move the mouse to look. W A S D to walk. Click to open. B demo, V video. Right click for the menu."
      : "Click here to look around with the mouse";
  };
  let hintTimer = 0;
  const showKeyHint = () => {
    const hint = $("#keys");
    hint.textContent = keyHint();
    hint.classList.remove("seen");
    clearTimeout(hintTimer);
    if (controls.isCaptured) {
      hintTimer = setTimeout(() => hint.classList.add("seen"), 8000);
    }
  };

  /* ---------- places ---------- */

  const isBlocked = (x, z) =>
    world.blockedAreas.some(
      ([west, east, north, south]) =>
        x > west - BODY_RADIUS && x < east + BODY_RADIUS && z > north - BODY_RADIUS && z < south + BODY_RADIUS,
    );
  const canStand = (x, z) => !isBlocked(x, z) && !!world.roomAt(x, z);
  const freePlace = (place) =>
    NAVIGATION.nearestFree(place, canStand, { step: 0.3, maxRadius: 3.2, directions: 12 }) || [visitor.x, visitor.z];
  const routes = new NAVIGATION.RouteFinder({ west: -38, north: -28, east: 44, south: 42 }, isBlocked);

  const placeVisitor = ([x, z], yaw) => {
    Object.assign(visitor, { x, z, yaw, pitch: 0, speedX: 0, speedZ: 0 });
  };

  /** Goes back to walking, whatever was open. */
  const startWalking = () => {
    tours.end();
    panel.hide();
    map.hide();
    setMode("walk");
  };

  const goToRoom = (id) => {
    const [x, z, yaw] = rooms[id].start;
    placeVisitor([x, z], yaw);
    startWalking();
  };

  /** Where to stand for a product; the others have a stand in the hall. */
  const PRODUCT_PLACES = {
    omniconnect: { standAt: [33.6, -2.4], lookAt: [34, -6.4] },
    digitallog: { standAt: [-22, 18.4], lookAt: [-22, 14.2] },
    fintechfuel: { standAt: [22, 19.6], lookAt: [22, 14.2] },
    omnichat: { standAt: [15.4, -18.2], lookAt: [17, -23] },
    omnidocs: { standAt: [-16.2, -18.8], lookAt: [-18, -21] },
    apx: { standAt: [33.1, -16], lookAt: [33.1, -20] },
    omnioee: { standAt: [36.4, -8.4], lookAt: [43.8, -8.4] },
    ems: { standAt: [36.4, 0], lookAt: [43.8, 0] },
  };
  const goToProduct = (id) => {
    const { standAt, lookAt } = PRODUCT_PLACES[id];
    placeVisitor(standAt, angleTowards(lookAt[0] - standAt[0], lookAt[1] - standAt[1]));
    startWalking();
    PANELS.product(id);
  };

  /* ---------- walk to where the visitor clicked ---------- */

  /** { way, speed, onArrive?, lookAt? }, or null. */
  let walkTarget = null;

  /** Walks to a place, turns to lookAt { x, z } and then opens something if `onArrive` is given. */
  const walkTo = (place, { onArrive, lookAt } = {}) => {
    walkTarget = { way: routes.find([visitor.x, visitor.z], place), speed: 1, onArrive, lookAt };
  };

  const followTarget = (delta) => {
    const target = walkTarget;
    if (!target.way.length) {
      if (target.lookAt) {
        const wanted = angleTowards(target.lookAt.x - visitor.x, target.lookAt.z - visitor.z);
        const turn = shortestTurn(wanted - visitor.yaw);
        visitor.yaw += turn * smoothing(9, delta);
        visitor.pitch *= 1 - Math.min(1, delta * 6);
        if (Math.abs(turn) > 0.06) {
          return;
        }
      }
      walkTarget = null;
      if (target.onArrive) {
        target.onArrive();
      }
      return;
    }
    const [x, z] = target.way[0];
    const dx = x - visitor.x;
    const dz = z - visitor.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.12) {
      target.way.shift();
      return;
    }
    target.speed = Math.min(4.6, target.speed + delta * 9);
    const step = Math.min(distance, target.speed * delta);
    visitor.x += (dx / distance) * step;
    visitor.z += (dz / distance) * step;
    if (!controls.drag && (!controls.isCaptured || target.onArrive)) {
      visitor.yaw += shortestTurn(angleTowards(dx, dz) - visitor.yaw) * smoothing(4, delta);
      visitor.pitch *= 1 - Math.min(1, delta * 2);
    }
  };

  const walk = (delta) => {
    if (controls.isMovingByKeys) {
      walkTarget = null;
    }
    if (walkTarget) {
      followTarget(delta);
      return;
    }
    const speed = NAVIGATION.speedFromKeys(visitor, controls.keys, delta, { walkSpeed: 3.5, runSpeed: 6.4 });
    /* somebody who stands inside a thing by mistake may always walk out */
    const isStuck = isBlocked(visitor.x, visitor.z);
    NAVIGATION.move(visitor, speed, delta, 11, (x, z) => isStuck || !isBlocked(x, z));
  };

  /* ---------- what one points at ---------- */

  const highWalls = world.blockedAreas.filter(({ hidesView }) => hidesView);
  const SIGHT = 36;

  /** Distance along a ray to the first wall. */
  const distanceToWall = ({ origin, direction }) => {
    for (let distance = 0.4; distance < SIGHT; distance += 0.16) {
      const x = origin.x + direction.x * distance;
      const z = origin.z + direction.z * distance;
      const isInWall = ([west, east, north, south]) => x > west && x < east && z > north && z < south;
      if (highWalls.some(isInWall)) {
        return distance;
      }
    }
    return SIGHT;
  };

  /**
   * What is under a point of the screen while walking.
   * @returns {{hit?: object, place?: number[]}} a thing that can be opened, or a place on the floor to walk to
   */
  const pointAt = (screenX, screenY) => {
    view.pick(screenX, screenY, [], SIGHT);
    const { origin, direction } = view.raycaster.ray;
    const wallDistance = distanceToWall(view.raycaster.ray);
    const visibleAreas = world.clickAreas.filter(({ userData }) => world.isRoomVisible(userData.place));
    const { hit, floorDistance } = view.pick(screenX, screenY, visibleAreas, Math.min(wallDistance + 0.35, SIGHT - 2));
    if (hit) {
      return { hit };
    }
    const isTooFar = Math.min(floorDistance, wallDistance) > 26;
    if (isTooFar || direction.y > 0.12) {
      return {};
    }
    const distance = Math.min(floorDistance, wallDistance - 0.6);
    return { place: freePlace([origin.x + direction.x * distance, origin.z + direction.z * distance]) };
  };

  /** Where to stand for a thing: straight in front of a flat one, else where the visitor comes from. */
  const placeInFrontOf = ({ object, point }) => {
    const { width, depth } = object.geometry.parameters;
    const { position } = object;
    if (Math.max(width, depth) > 1.6 * Math.min(width, depth)) {
      const distance = 2.4 + Math.max(width, depth) * 0.28;
      const place =
        width > depth
          ? [position.x, position.z + Math.sign(visitor.z - position.z) * distance]
          : [position.x + Math.sign(visitor.x - position.x) * distance, position.z];
      if (world.roomAt(...place)) {
        return { place, lookAt: position };
      }
    }
    const dx = visitor.x - point.x;
    const dz = visitor.z - point.z;
    const distance = Math.hypot(dx, dz);
    return { place: [point.x + (dx / distance) * 2.7, point.z + (dz / distance) * 2.7], lookAt: point };
  };

  const tapWhileWalking = (screenX, screenY) => {
    if (controls.isCaptured && facing) {
      openFacing();
      return;
    }
    const { hit, place } = pointAt(screenX, screenY);
    $("#tip").hidden = true;
    if (hit) {
      const { onClick } = hit.object.userData;
      if (Math.hypot(visitor.x - hit.point.x, visitor.z - hit.point.z) < 3.8) {
        onClick();
        return;
      }
      const { place: standAt, lookAt } = placeInFrontOf(hit);
      walkTo(freePlace(standAt), { onArrive: onClick, lookAt });
    } else if (place) {
      walkTo(place);
    }
  };

  const tapFromAbove = (screenX, screenY) => {
    const { hit, floor } = overview.pick(screenX, screenY);
    if (hit) {
      hit.object.userData.onClick();
    } else if (floor && canStand(...floor)) {
      placeVisitor(floor, visitor.yaw);
      setMode("walk");
      controls.capture();
    }
  };

  const labelOf = ({ label }) => (typeof label === "function" ? label() : label);

  /** Card for a machine with its values, or just the name of a thing. */
  const cardFor = (userData) => {
    if (!userData.machine) {
      return `<b>${labelOf(userData)}</b>`;
    }
    const { id, name, state, rows } = PLANT.machine(userData.machine);
    const lines = rows.slice(0, 4).map(([label, value]) => `<div class="r"><span>${label}</span><b>${value}</b></div>`);
    return `<h4>${id} ${name}<span class="pill ${state}">${PLANT.STATES[state][0]}</span></h4>${lines.join("")}`;
  };

  /** Shows a card beside a mouse that is not captured, and a ring where a click leads to. */
  const showTip = (hit, x, y) => {
    const tip = $("#tip");
    tip.hidden = !hit;
    if (hit) {
      tip.innerHTML = cardFor(hit.object.userData);
      tip.style.left = Math.min(x + 18, innerWidth - 300) + "px";
      tip.style.top = Math.min(y + 18, innerHeight - 200) + "px";
    }
  };
  let lastHover = 0;
  view.canvas.addEventListener("pointermove", ({ pointerType, buttons, clientX, clientY }) => {
    if (pointerType !== "mouse" || controls.isCaptured || performance.now() - lastHover < 45) {
      return;
    }
    lastHover = performance.now();
    world.floorMarker.visible = false;
    if (buttons || !["walk", "3d", "2d"].includes(mode)) {
      $("#tip").hidden = true;
      return;
    }
    const { hit, place } = isWalking() ? pointAt(clientX, clientY) : overview.pick(clientX, clientY);
    showTip(hit, clientX, clientY);
    view.canvas.style.cursor = hit || place ? "pointer" : "grab";
    if (place) {
      world.floorMarker.visible = true;
      world.floorMarker.position.set(place[0], 0.03, place[1]);
    }
  });

  /* ---------- what the visitor faces ---------- */

  /** What the visitor faces and could open, or null. */
  let facing = null;

  const openFacing = () => {
    if (facing && isWalking()) {
      facing.userData.onClick();
    }
  };
  $("#prompt").onclick = openFacing;

  const findFacing = () => {
    if (!isWalking()) {
      facing = null;
      $("#prompt").hidden = $("#aim").hidden = true;
      return;
    }
    const areas = world.clickAreas.filter(({ userData }) => userData.place === world.room);
    const { hit } = view.pick(innerWidth / 2, innerHeight / 2, areas, 5.2);
    facing = hit && hit.object;
    showNearbyButtons();
    const showsPrompt = !!facing && (controls.isTouch || controls.isCaptured);
    $("#prompt").hidden = !showsPrompt;
    $("#aim").hidden = !showsPrompt || !facing.userData.machine;
    if (showsPrompt) {
      $("#prompt-text").textContent = labelOf(facing.userData);
      $("#aim").innerHTML = facing.userData.machine ? cardFor(facing.userData) : "";
    }
  };

  /* ---------- buttons beside the room name: demo, video and screens of what is near ---------- */

  const nearestStand = () => {
    const areas = world.clickAreas.filter(({ userData }) => userData.place === "hall" && userData.product);
    const distanceTo = ({ position }) => Math.hypot(position.x - visitor.x, position.z - visitor.z);
    const [nearest] = areas.sort((a, b) => distanceTo(a) - distanceTo(b));
    return nearest && distanceTo(nearest) < 5.5 ? nearest.userData.product : "";
  };
  const productNearby = () => {
    const { product, machine } = facing ? facing.userData : {};
    const faced = machine ? PANELS.productOfMachine(machine) : product;
    if (faced) {
      return faced === "about" ? "" : faced;
    }
    return ROOM_PRODUCTS[world.room] || (world.room === "hall" ? nearestStand() : "");
  };

  let shownNearby = "";
  const showNearbyButtons = () => {
    const { room } = world;
    const id = productNearby();
    if (shownNearby === room + id) {
      return;
    }
    shownNearby = room + id;
    const quickButton = (key, icon, label, onClick) => {
      const node = UI.element("button", { type: "button", onclick: onClick });
      node.dataset.key = key;
      node.innerHTML = iconSVG(icon);
      node.append(UI.element("span", {}, label), UI.element("kbd", {}, key));
      return node;
    };
    const buttons = [];
    if (id) {
      const { name } = GALLERY.products.find((product) => product.id === id);
      buttons.push(quickButton("B", id, name + " demo", () => PANELS.product(id)));
    }
    const isAboutCompany = ["leaders", "history"].includes(room);
    const video = PANELS.videoOf(id || (isAboutCompany && "about"));
    if (video) {
      buttons.push(quickButton("V", "play", id ? "Video" : "About us, video", () => PANELS.playVideo(video)));
    } else if (!id) {
      buttons.push(quickButton("V", "play", "All videos", () => PANELS.videos()));
    }
    if ((SHOTS[id] || []).length) {
      buttons.push(quickButton("R", "camera", "Real screens", () => PANELS.screenshots(id)));
    }
    $("#quick").replaceChildren(...buttons);
  };
  const pressNearbyButton = (key) => {
    const button = $(`#quick [data-key="${key}"]`);
    if (button) {
      button.click();
    }
  };

  /* ---------- mouse, touch and keyboard ---------- */

  const controls = new Controls({
    canvas: view.canvas,
    visitor,
    settings,
    isWalking,
    usesMouseLook: () => settings.fps,
    onTap: (screenX, screenY) => {
      if (isWalking()) {
        tapWhileWalking(screenX, screenY);
      } else if (mode === "3d" || mode === "2d") {
        tapFromAbove(screenX, screenY);
      }
    },
    onCapture: (isCaptured, byVisitor) => {
      showKeyHint();
      if (byVisitor && isWalking()) {
        showOverview("3d");
      }
    },
  });
  document.body.classList.toggle("touch", controls.isTouch);

  const freeMouse = () => {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  };

  const showOverview = (kind) => {
    tours.end();
    panel.hide();
    map.hide();
    setMode(kind);
    freeMouse();
    overview.placeCamera(kind);
  };
  const walkAndCapture = () => {
    setMode("walk");
    view.canvas.focus();
    controls.capture();
  };

  const SHORTCUTS = {
    KeyE: openFacing,
    KeyM: () => openMap(),
    KeyG: () => playTour(allStops),
    KeyT: () => PANELS.stories(),
    KeyB: () => pressNearbyButton("B"),
    KeyV: () => pressNearbyButton("V"),
    KeyR: () => pressNearbyButton("R"),
    KeyP: () => app.savePicture(),
    KeyH: () => document.body.classList.toggle("bare"),
    KeyN: () => app.toggleNight(),
    KeyF: UI.toggleFullScreen,
    Slash: () => search.open(),
  };

  /** Esc closes what is open, step by step, and ends in the view from above. */
  const pressEscape = () => {
    const overlay = [$("#zoom"), $("#find")].find(({ hidden }) => !hidden);
    if (overlay) {
      overlay.hidden = true;
    } else if (panel.isOpen) {
      panel.close();
    } else if (map.isOpen) {
      closeMap();
    } else if (isWalking() || mode === "tour") {
      showOverview("3d");
    }
  };

  addEventListener("keydown", (event) => {
    const { code, target } = event;
    if (code === "Escape") {
      pressEscape();
      return;
    }
    const isTyping = target.matches && target.matches("input, select, textarea");
    const isSomethingOpen = panel.isOpen || !$("#zoom").hidden || !$("#find").hidden;
    if (isTyping || isSomethingOpen || mode === "start") {
      return;
    }
    if ((isWalking() || mode === "tour") && controls.pressKey(code)) {
      tours.end();
      event.preventDefault();
    } else if (event.repeat) {
      /* a key that is held down acts once */
    } else if (SHORTCUTS[code]) {
      SHORTCUTS[code]();
      event.preventDefault();
    } else if (code === "Enter" && document.activeElement === view.canvas) {
      openFacing();
    } else if (/^Digit\d$/.test(code)) {
      goToRoom(Object.keys(rooms)[(+code[5] + 9) % 10]);
    }
  });

  /* ---------- side panel, map, view from above ---------- */

  const panel = new SidePanel({
    onOpen: () => {
      tours.end();
      map.hide();
      setMode("panel");
      freeMouse();
    },
    onClose: () => {
      setMode(modeBehind);
      view.canvas.focus();
      if (isWalking()) {
        controls.capture();
      }
    },
  });
  $("#panel-close").onclick = () => panel.close();

  const goToRoomAndCapture = (id) => {
    goToRoom(id);
    controls.capture();
  };
  const map = createRoomMap({ world, visitor, onOpenRoom: goToRoomAndCapture });
  const openMap = () => {
    if (map.isOpen) {
      closeMap();
      return;
    }
    tours.end();
    panel.hide();
    setMode("map");
    freeMouse();
    map.open();
  };
  const closeMap = () => {
    map.hide();
    setMode(modeBehind);
    if (isWalking()) {
      controls.capture();
    }
  };

  const overview = createOverview({ view, world, visitor, getMode: () => mode, onOpenRoom: goToRoomAndCapture });

  /* ---------- tours ---------- */

  let isTalking = false;
  const tours = createGalleryTours({
    world,
    visitor,
    settings,
    saveSettings,
    routes,
    setMode,
    onTalking: (isOn) => (isTalking = isOn),
    EYE_HEIGHT,
  });
  const allStops = GALLERY_TOURS.find(({ id }) => id === "all").stops;

  /**
   * Starts a tour or a story.
   * @param {object[]} stops
   * @param {{fromEntrance?: boolean, story?: object, startAt?: number, onFinish?: Function}} options
   */
  const playTour = (stops, { fromEntrance = false, ...options } = {}) => {
    const startsAtEntrance = fromEntrance || mode === "start";
    tours.end();
    panel.hide();
    map.hide();
    setMode("tour");
    freeMouse();
    if (startsAtEntrance) {
      Object.assign(visitor, ENTRANCE);
    }
    tours.play(stops, options);
  };

  /* ---------- day and night, sound ---------- */

  const showNight = (isNight) => {
    const { uNightTint, uBulb } = GFX.uniforms;
    uNightTint.value.setRGB(...(isNight ? [0.13, 0.17, 0.27] : [1, 1, 1]), THREE.LinearSRGBColorSpace);
    uBulb.value.w = isNight ? 0.75 : 0;
    GFX.lightPrintedBoards();
    world.sky.material.color.set(isNight ? "#1c2740" : "#ffffff");
    scene.background.set(isNight ? "#0a1626" : "#dfe9ef");
  };
  /** At night there is one lamp, in the room of the visitor. */
  const moveBulb = (roomId) => {
    const [west, east, north, south] = rooms[roomId].bounds;
    const { value } = GFX.uniforms.uBulb;
    value.set((west + east) / 2, ["factory", "hall"].includes(roomId) ? 5.2 : 3.4, (north + south) / 2, value.w);
  };

  const soundscape = new Soundscape();

  /** Red number on the "What if?" button, and a signal for every new alarm. */
  let knownAlarms = 0;
  PLANT.listeners.push(() => {
    const count = PLANT.alarms.filter(({ cleared }) => !cleared).length;
    if (count > knownAlarms) {
      soundscape.playAlarm();
    }
    knownAlarms = count;
    $("#b-scen").classList.toggle("alert", count > 0);
    $("#b-scen").dataset.n = count || "";
  });

  /** Puts all settings into effect that are not read all the time. */
  const applySettings = () => {
    document.body.classList.toggle("big", settings.big);
    showNight(settings.night);
    setLens();
    if (settings.sound) {
      soundscape.switchOn();
    } else {
      soundscape.switchOff();
    }
  };
  const toggleSetting = (setting) => () => {
    settings[setting] = !settings[setting];
    saveSettings();
    applySettings();
  };

  for (const [id, source] of Object.entries(window.GALLERY_PHOTOS)) {
    const image = new Image();
    image.onload = () => {
      world.photoImages[id] = image;
      world.redraw(world.portraits[id]);
    };
    image.src = source;
  }

  /* ---------- draw ---------- */

  const reducesMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isCalm = () => reducesMotion || settings.calm;
  let stepPhase = 0;

  const placeCamera = (seconds, delta) => {
    if (isFromAbove()) {
      world.visitorMarker.position.set(visitor.x, 0.06, visitor.z);
      if (overview.orbit.enabled) {
        overview.orbit.update();
      }
    } else if (mode === "start") {
      const angle = isCalm() ? 0 : Math.sin(seconds * 0.16) * 0.35;
      const pitch = innerWidth < 700 ? -0.32 : 0.13;
      view.followVisitor({ yaw: angle, pitch }, Math.sin(angle) * 11, 2.1, Math.cos(angle) * 11.4);
    } else {
      if (isWalking()) {
        stepPhase += Math.hypot(visitor.speedX, visitor.speedZ) * delta * 2.1;
      }
      const headMovement = isCalm() ? 0 : Math.sin(stepPhase) * 0.018;
      view.followVisitor(visitor, visitor.x, EYE_HEIGHT + headMovement, visitor.z);
    }
    camera.updateMatrixWorld();
  };

  const updateRoom = () => {
    const roomId = world.roomAt(visitor.x, visitor.z) || world.room;
    if (roomId !== world.room) {
      enterRoom(roomId);
    }
  };
  const enterRoom = (roomId) => {
    world.room = roomId;
    world.showRoom(roomId, isFromAbove());
    moveBulb(roomId);
    map.markRoom(roomId);
    $("#room").innerHTML = `${iconSVG(roomId)}<span>${rooms[roomId].name}</span>`;
  };

  /** Draws one screen again when there is a new reading; one at a time, so no picture takes long. */
  const updateOneScreen = () => {
    const isOutdated = ({ userData }) => userData.drawnAt !== PLANT.clock && world.isRoomVisible(userData.place);
    const screen = world.liveTextures.find(isOutdated);
    if (screen) {
      screen.userData.drawnAt = PLANT.clock;
      world.redraw(screen);
    }
  };
  const updateChat = () => {
    if (world.room === "office") {
      world.redraw(world.chatTexture);
    }
  };

  /** Pictures of all rooms go to the graphics card quietly, one by one, so doors open without a pause. */
  const texturesToLoad = new Set();
  scene.traverse(({ material }) => {
    if (material && material.map) {
      texturesToLoad.add(material.map);
    }
  });
  const loadOneTexture = () => {
    const [texture] = texturesToLoad;
    if (texture) {
      renderer.initTexture(texture);
      texturesToLoad.delete(texture);
    }
  };

  const { everyFew } = PAGE;
  const regularTasks = [
    everyFew(0.07, updateOneScreen),
    everyFew(0.08, loadOneTexture),
    everyFew(0.09, findFacing),
    everyFew(0.25, updateChat),
  ];

  let pictureNumber = 0;

  const drawPicture = ({ seconds, delta, milliseconds }) => {
    if (isWalking()) {
      walk(delta);
    } else if (mode === "tour" && tours.tour) {
      tours.update(delta);
    }
    updateRoom();
    placeCamera(seconds, delta);
    world.animations.forEach((animate) => animate(seconds, delta));
    regularTasks.forEach((task) => task(delta));
    overview.placeLabels();
    soundscape.update({ room: world.room, x: visitor.x, z: visitor.z, isWalking: world.visitorWalks, isTalking });
    if (world.visitorWalks || (mode === "panel" && modeBehind === "walk")) {
      VISIT.spendTime(world.room, delta);
    }
    view.quality.measure(milliseconds, seconds);

    /* behind an open panel or map a quarter of the pictures is enough */
    pictureNumber++;
    if (!isOverlay() || pictureNumber % 4 === 0) {
      view.draw(scene);
    }
  };
  const clock = PAGE.createClock(drawPicture);

  /* ---------- start ---------- */

  const app = (window.APP = {
    world,
    visitor,
    camera,
    renderer,
    settings,
    saveSettings,
    applySettings,
    panel,
    tours,
    mode: () => mode,
    setMode,
    frame: clock.frame,
    isBlocked,
    walkTo,
    goToRoom,
    playTour,
    showOverview,
    releaseMouse: () => controls.release(),
    openSearch: () => search.open(),
    toggleSound: toggleSetting("sound"),
    toggleNight: toggleSetting("night"),
    savePicture: () => view.savePicture(scene, "Gallery " + rooms[world.room].name),
    setQuality: (quality) => {
      settings.quality = quality;
      saveSettings();
      view.quality.use(quality);
      view.resize();
    },
    /** 0 as long as nothing was measured. */
    picturesPerSecond: () => Math.round(1000 / (view.quality.averageTime || Infinity)),
  });
  window.PANELS = createGalleryPanels(app);
  const showWalking = () => mode === "start" && setMode("walk");
  const search = createSearch({ world, goToRoom, goToProduct, playTour, showWalking });
  map.fillList();

  PAGE.showIcons();
  for (const button of document.querySelectorAll("[data-tip]")) {
    button.setAttribute("aria-label", button.dataset.tip);
  }
  for (const button of document.querySelectorAll("[data-m]")) {
    button.onclick = () => {
      button.blur();
      if (button.dataset.m === "walk") {
        walkAndCapture();
      } else {
        showOverview(button.dataset.m);
      }
    };
  }
  for (const button of document.querySelectorAll("[data-z]")) {
    button.onclick = () => {
      const factor = +button.dataset.z;
      if (factor) {
        overview.zoom(factor);
      } else {
        overview.placeCamera(mode);
      }
    };
  }
  $("#btn-gas").onclick = () => (location.href = "oil-gas.html");
  $("#btn-enter").onclick = walkAndCapture;
  $("#btn-role").onclick = PANELS.chooseTour;
  $("#btn-tour2").onclick = PANELS.chooseTour;
  $("#btn-map").onclick = openMap;
  $("#map-close").onclick = closeMap;
  $("#d-3d").onclick = () => (isFromAbove() ? walkAndCapture() : showOverview("3d"));
  $("#b-scen").onclick = PANELS.stories;
  $("#b-desk").onclick = PANELS.myList;
  $("#b-more").onclick = PANELS.more;

  view.resize();
  enterRoom("hall");
  setMode("start");
  document.body.classList.toggle("big", settings.big);
  if (settings.night) {
    showNight(true);
  }
  if (settings.sound) {
    addEventListener("pointerdown", () => settings.sound && soundscape.switchOn(), { once: true });
  }
  document.body.classList.add("ready");
  clock.start();

  /* links to a place: #room=fuel, #open=omnichat, #tour=cfo */
  const link = new URLSearchParams(location.hash.slice(1));
  const followLink = () => {
    const tour = GALLERY_TOURS.find(({ id }) => id === link.get("tour"));
    if (tour) {
      playTour(tour.stops, { fromEntrance: true });
      return;
    }
    if (rooms[link.get("room")]) {
      goToRoom(link.get("room"));
    }
    if (GALLERY.products.some(({ id }) => id === link.get("open"))) {
      showWalking();
      PANELS.product(link.get("open"));
    }
  };
  NOTICE.whenAccepted(followLink);
});
