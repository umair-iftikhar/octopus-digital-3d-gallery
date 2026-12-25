/**
 * OVERVIEW: the gallery from above, turning (3D view) or as a floor plan (top view), with everything that lies over it:
 * room names, live values, the legend, the colours of the machines and the card "Factory now".
 */
window.createOverview = ({ view, world, visitor, getMode, onOpenRoom }) => {
  const { element } = UI;
  const { camera } = view;
  const $ = (selector) => document.querySelector(selector);

  let showsLabels = true;
  let showsUtilities = false;
  const isShown = () => ["3d", "2d"].includes(getMode());

  /* ---------- camera ---------- */

  const orbit = view.createOrbitControls({ minDistance: 8, maxDistance: 230, maxPolarAngle: Math.PI * 0.47 });

  /** Puts the camera above the building. kind: "3d" or "2d" (floor plan). */
  const placeCamera = (kind) => {
    const is3d = kind === "3d";
    const shape = innerWidth / innerHeight;
    const distance = Math.max(1, 1.75 / shape) * (shape < 1 ? 0.75 : 1);
    orbit.target.set(3, 0, 7);
    orbit.enableRotate = is3d;
    orbit.mouseButtons.LEFT = is3d ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
    orbit.touches.ONE = is3d ? THREE.TOUCH.ROTATE : THREE.TOUCH.PAN;
    camera.rotation.order = "XYZ";
    if (is3d) {
      camera.position.set(3 - 10 * distance, 85 * distance, 7 + 77 * distance);
    } else {
      camera.position.set(3, 120 * distance, 7.01);
    }
    orbit.update();
  };

  const zoom = (factor) => {
    const offset = camera.position.clone().sub(orbit.target);
    offset.setLength(Math.max(orbit.minDistance, Math.min(orbit.maxDistance, offset.length() * factor)));
    camera.position.copy(orbit.target).add(offset);
  };

  /* ---------- labels that float over the view ---------- */

  const makeLabel = (tag, className, html, attributes = {}) => {
    const node = element(tag, { ...attributes, class: "lbl3d " + className });
    node.innerHTML = html;
    $("#labels").append(node);
    return node;
  };

  /** Where the name of a room floats, when that is not above its middle: [y, z]. */
  const LABEL_PLACES = { hall: [9, 5], factory: [8.5, -1] };
  const labels = Object.entries(world.rooms).map(([id, { name, bounds }]) => {
    const [west, east, north, south] = bounds;
    const [y, z] = LABEL_PLACES[id] || [6, (north + south) / 2];
    return {
      node: makeLabel("button", "", iconSVG(id) + name, {
        type: "button",
        tabindex: -1,
        onclick: () => onOpenRoom(id),
      }),
      position: new THREE.Vector3((west + east) / 2, y, z),
      isVisible: () => showsLabels && isShown(),
    };
  });
  const visitorPosition = new THREE.Vector3();
  labels.push({
    node: makeLabel("div", "you", "You are here"),
    position: visitorPosition,
    isVisible: () => showsLabels && isShown(),
  });
  for (const { x, y, z, read, isWarning } of world.utilityReadings) {
    labels.push({
      node: makeLabel("div", isWarning ? "ut warn" : "ut", ""),
      position: new THREE.Vector3(x, y, z),
      read,
      isVisible: () => showsUtilities && (isShown() || (getMode() === "walk" && world.room === "factory")),
    });
  }

  /** Writes the value of a label again when it has changed, and measures the label. */
  const updateLabel = (label) => {
    const [name, value] = label.read ? label.read() : [];
    if (label.read && label.value !== value) {
      label.value = value;
      label.node.innerHTML = `${name}<b>${value}</b>`;
      label.width = 0;
    }
    if (!label.width) {
      label.width = label.node.offsetWidth;
      label.height = label.node.offsetHeight;
    }
  };

  /** Puts all labels in place; a label moves up until it covers no other one. */
  const placeLabels = () => {
    visitorPosition.set(visitor.x, 1.4, visitor.z);
    const placed = [];
    for (const label of labels) {
      const spot = label.isVisible() ? view.screenPosition(label.position) : null;
      label.node.style.display = spot ? "" : "none";
      if (!spot) {
        continue;
      }
      updateLabel(label);
      const { width, height } = label;
      const x = spot[0];
      let y = spot[1];
      for (let tries = 0; tries < 8; tries++) {
        const covered = placed.find(
          (other) =>
            Math.abs(other.x - x) < (other.width + width) / 2 + 3 &&
            Math.abs(other.y - y) < (other.height + height) / 2 + 2,
        );
        if (!covered) {
          break;
        }
        y = covered.y - (covered.height + height) / 2 - 3;
      }
      placed.push({ x, y, width, height });
      label.node.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  };

  /* ---------- machine tags: larger when seen from above ---------- */

  const updateMachineTags = (isFromAbove) => {
    for (const { tag } of world.machines) {
      const { height } = tag.userData;
      tag.scale.set(...(isFromAbove ? [3.9, 1.3, 1] : [1.35, 0.45, 1]));
      tag.position.y = height + (isFromAbove ? 2.6 : 1.75);
      tag.visible = showsLabels;
    }
  };

  /* ---------- colours, labels, utilities, legend ---------- */

  const showLegend = () => {
    const { green, amber, red, lightGrey } = DRAW.COLORS;
    const entry = ([color, text]) => `<span><i class="dot" style="background:${color}"></i>${text}</span>`;
    const byStatus = [
      [green, "Running"],
      [amber, "Slow"],
      [red, "Stopped"],
      [lightGrey, "Idle"],
    ];
    const byRate = [
      [green, "90% of normal or more"],
      [amber, "75 to 90%"],
      [red, "Under 75%"],
      [lightGrey, "Not running"],
    ];
    const utilities = [
      ["#1D9E75", "Utility reading"],
      [amber, "Below normal"],
    ];
    $("#legend").innerHTML = [
      ...(PLANT.colorBy === "status" ? byStatus : byRate).map(entry),
      "<em>Tag, floor pad and stack light</em>",
      ...(showsUtilities ? utilities.map(entry) : []),
    ].join("");
  };
  const colorButtons = document.querySelectorAll("[data-c]");
  for (const button of colorButtons) {
    button.onclick = () => {
      PLANT.colorBy = button.dataset.c;
      colorButtons.forEach((other) => other.classList.toggle("on", other === button));
      world.paintMachines();
      showLegend();
    };
  }
  /** Button that switches something on and off. */
  const switchButton = (selector, onChange) => {
    const button = $(selector);
    button.onclick = () => {
      const isOn = button.classList.toggle("on");
      button.setAttribute("aria-pressed", String(isOn));
      onChange(isOn);
    };
  };
  switchButton("#b-lab", (isOn) => {
    showsLabels = isOn;
    world.machines.forEach(({ tag }) => (tag.visible = isOn));
  });
  switchButton("#b-util", (isOn) => {
    showsUtilities = isOn;
    world.utilityGroup.visible = isOn;
    showLegend();
  });
  showLegend();

  /* ---------- card "Factory now" ---------- */

  const updateFactoryCard = () => {
    world.paintMachines();
    const machines = PLANT.machines.map(({ id }) => PLANT.machine(id));
    const { STATES } = PLANT;
    const counts = Object.entries(STATES).map(([state, [name, color]]) => {
      const count = machines.filter((machine) => machine.state === state).length;
      return `<span title="${name}"><i class="dot" style="background:${color}"></i>${count}</span>`;
    });
    $("#now-v").textContent = PLANT.lineResult().made.toLocaleString();
    $("#now-c").innerHTML = counts.join("") + `<span>of ${machines.length}</span>`;

    const needAttention = machines.filter(({ state }) => ["stop", "slow"].includes(state));
    const button = ({ id, name, state }) =>
      element(
        "button",
        { type: "button", onclick: () => PANELS.machine(id) },
        element("span", {}, element("b", {}, id), element("small", {}, name)),
        element("span", { class: "pill " + state }, STATES[state][0]),
      );
    const list = needAttention.length ? needAttention.map(button) : [UI.paragraph("Nothing right now")];
    $("#now-l").replaceChildren(...list);
  };
  PLANT.listeners.push(updateFactoryCard);
  updateFactoryCard();

  /* ---------- what is under the mouse ---------- */

  const pick = (screenX, screenY) => {
    const tags = showsLabels ? world.machines.map(({ tag }) => tag) : [];
    return view.pick(screenX, screenY, [...world.clickAreas, ...tags], 400);
  };

  return { orbit, placeCamera, zoom, pick, placeLabels, updateMachineTags };
};
