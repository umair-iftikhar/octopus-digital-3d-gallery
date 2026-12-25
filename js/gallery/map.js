/**
 * ROOM MAP: the floor plan with all rooms, and buttons that lead to a room, its demo or its video.
 */
window.createRoomMap = ({ world, visitor, onOpenRoom }) => {
  const { element, button } = UI;
  const box = document.querySelector("#map");
  const plan = box.querySelector("svg");
  const visitorDot = box.querySelector("#dot");

  const SHORT_NAMES = {
    factory: "Factory",
    office: "Office",
    leaders: "Leadership",
    diglog: "Digital Log",
    library: "Library",
    stories: "Stories",
  };
  /** Doors: gaps in the walls of the plan. */
  const DOORS =
    "M-10-2V2M10-2V2M-2-14H2M11-14H13.4M10-21.4V-19M-2 14H2M-10 19V22.2M10 19V22.2M37.2-14H39.8M-10-17.4V-15M5.2 28H8.4";

  const svg = (tag, attributes, ...children) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    node.append(...children);
    return node;
  };

  /* ---------- plan ---------- */

  for (const [id, { name, bounds }] of Object.entries(world.rooms)) {
    const [west, east, north, south] = bounds;
    const textY = (north + south) / 2 + (id === "hall" ? 6 : 0.8);
    const room = svg(
      "g",
      { class: "rm", "data-room": id },
      svg("rect", { x: west, y: north, width: east - west, height: south - north }),
      svg("text", { x: (west + east) / 2, y: textY }, SHORT_NAMES[id] || name),
    );
    room.addEventListener("click", () => onOpenRoom(id));
    plan.insertBefore(room, visitorDot);
  }
  plan.insertBefore(svg("path", { class: "gap", d: DOORS }), visitorDot);

  /* ---------- list of rooms ---------- */

  /** Fills the list; call it once the panels are there. */
  const fillList = () => {
    const rows = Object.entries(world.rooms).map(([id, { name }], i) => {
      const key = i < 10 ? `${(i + 1) % 10}. ` : "";
      const roomButton = button("", () => onOpenRoom(id), "", id);
      roomButton.append(element("span", {}, key + name));
      roomButton.dataset.room = id;

      const small = (label, icon, onClick) => {
        const node = button(label, onClick, "mini");
        node.insertAdjacentHTML("afterbegin", iconSVG(icon));
        node.setAttribute("aria-label", `${label}, ${name}`);
        return node;
      };
      const product = ROOM_PRODUCTS[id];
      const video = PANELS.videoOf(product || (["leaders", "history"].includes(id) && "about"));
      const openDemo = () => {
        onOpenRoom(id);
        PANELS.product(product);
      };
      return element(
        "div",
        { class: "rrow" },
        roomButton,
        product && small("Demo", product, openDemo),
        video && small("Video", "play", () => PANELS.playVideo(video)),
      );
    });
    box.querySelector(".rooms").replaceChildren(...rows);
  };

  /** Marks the room in which the visitor is. */
  const markRoom = (roomId) => {
    for (const node of box.querySelectorAll("[data-room]")) {
      node.setAttribute("aria-current", String(node.dataset.room === roomId));
    }
  };

  return {
    fillList,
    markRoom,
    get isOpen() {
      return !box.hidden;
    },
    open() {
      visitorDot.setAttribute("cx", visitor.x);
      visitorDot.setAttribute("cy", visitor.z);
      box.hidden = false;
      box.querySelector("button").focus();
    },
    hide() {
      box.hidden = true;
    },
  };
};

/** The product that belongs to a room. */
window.ROOM_PRODUCTS = {
  factory: "omniconnect",
  office: "omnichat",
  diglog: "digitallog",
  fuel: "fintechfuel",
  twin: "apx",
  library: "omnidocs",
};
