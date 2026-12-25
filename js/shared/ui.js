/**
 * UI: small helpers to build the parts of the side panel. Used by both pages.
 */
window.UI = (() => {
  /**
   * Makes an HTML element.
   *   element("p", { class: "note" }, "Text", otherElement)
   *   element("button", { onclick: open }, "Open")
   * Attributes with the value false or null are left out, and so are children that are false or null.
   */
  const element = (tag, attributes = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (name === "class") {
        node.className = value;
      } else if (name.startsWith("on")) {
        node.addEventListener(name.slice(2), value);
      } else if (value !== false && value != null) {
        node.setAttribute(name, value);
      }
    }
    node.append(...children.flat(9).filter((child) => child != null && child !== false));
    return node;
  };

  const paragraph = (text, className = "") => element("p", { class: className }, text);

  /** Small grey remark. */
  const note = (text) => paragraph(text, "note");

  const heading = (text) => element("h3", {}, text);

  /** Things side by side, usually buttons. */
  const row = (...children) => element("div", { class: "row" }, ...children);

  const button = (text, onClick, className = "", icon) => {
    const node = element("button", { type: "button", class: className + (icon ? " ico" : ""), onclick: onClick });
    if (icon) {
      node.innerHTML = iconSVG(icon);
    }
    node.append(text);
    return node;
  };

  /**
   * Slider with a label and its current value.
   * @param {function(number): string} format how the value is written
   * @param {function(number): void} onInput
   */
  const range = (label, min, max, step, value, format, onInput) => {
    const output = element("output", {}, format(value));
    const input = element("input", { type: "range", min, max, step, value, "aria-label": label });
    input.addEventListener("input", () => {
      output.textContent = format(+input.value);
      onInput(+input.value);
    });
    return element("label", { class: "range" }, element("span", {}, label), output, input);
  };

  /** A large figure with a few words under it. */
  const stat = (value, label, className = "") =>
    element("div", { class: "stat " + className }, element("b", {}, value), element("span", {}, label));

  /** Wide button for a list of choices: an icon, a title and a line of explanation. */
  const option = (title, explanation, icon, onClick) => {
    const node = button("", onClick, "ico");
    node.innerHTML = iconSVG(icon);
    node.append(element("span", {}, title, element("small", {}, explanation)));
    return node;
  };

  /** Square button with an icon. */
  const tile = (label, icon, onClick) => {
    const node = button("", onClick, "tile");
    node.innerHTML = iconSVG(icon);
    node.append(element("b", {}, label));
    return node;
  };

  /** Tile that can be chosen: it shows whether isChosen() is true, and onClick changes that. */
  const choiceTile = (label, icon, isChosen, onClick) => {
    const show = () => node.setAttribute("aria-pressed", String(isChosen()));
    const node = tile(label, icon, () => {
      onClick();
      show();
    });
    show();
    return node;
  };

  /** Adds an id to a list, or takes it out when it is there. Returns the new list. */
  const toggled = (ids, id) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]);

  let toastTimer = 0;
  /** Shows a short message at the bottom of the screen. */
  const toast = (message, milliseconds = 3800) => {
    const box = document.querySelector("#toast");
    box.textContent = message;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (box.hidden = true), milliseconds);
  };

  const toggleFullScreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen().catch(() => toast("This browser does not allow full screen"));
    }
  };

  /**
   * Opens a web page in a new tab; only https links are allowed.
   * @returns {boolean} false when the browser blocked the new tab
   */
  const openLink = (url) => {
    if (!/^https:\/\/\S+$/i.test(url || "")) {
      return true;
    }
    const tab = window.open(url, "_blank");
    if (tab) {
      tab.opener = null;
    }
    return !!tab;
  };

  return {
    element,
    paragraph,
    note,
    heading,
    row,
    button,
    range,
    stat,
    option,
    tile,
    choiceTile,
    toggled,
    toast,
    toggleFullScreen,
    openLink,
  };
})();

/**
 * The panel at the side of the screen. Only one thing is shown at a time.
 *
 * Things in the panel may repeat work, such as a live chart. panel.every() takes care that this work stops as soon as
 * the panel shows something else.
 */
window.SidePanel = class SidePanel {
  /**
   * @param {{onOpen: Function, onClose: Function}} events onOpen: the panel was closed and is open now
   */
  constructor({ onOpen, onClose }) {
    this.onOpen = onOpen;
    this.onClose = onClose;
    this.isOpen = false;
    /** Repeated work of what is shown now, and of what is being built for the next show(). */
    this.running = [];
    this.upcoming = [];
    this.root = document.querySelector("#panel");
    this.body = document.querySelector("#panel-body");
  }

  /** Does something now, and again every `milliseconds`, for as long as its content is shown. */
  every(milliseconds, task) {
    task();
    this.upcoming.push(setInterval(task, milliseconds));
  }

  /**
   * Shows new content.
   * @param {{icon?: string, title: string, subtitle?: string}} heading
   * @param {...(Node|Array|null)} content
   */
  show({ icon, title, subtitle }, ...content) {
    this.running.forEach(clearInterval);
    this.running = this.upcoming;
    this.upcoming = [];
    /* the caller may add repeated work just after this call; it belongs to this content too */
    queueMicrotask(() => {
      this.running.push(...this.upcoming);
      this.upcoming = [];
    });

    const iconBox = this.root.querySelector("#panel-icon");
    iconBox.innerHTML = icon ? iconSVG(icon) : "";
    iconBox.hidden = !icon;
    this.root.querySelector("#panel-title").textContent = title;
    this.root.querySelector("#panel-sub").textContent = subtitle || "";
    this.body.replaceChildren(...content.flat(9).filter(Boolean));

    const wasOpen = this.isOpen;
    this.isOpen = true;
    this.root.hidden = false;
    if (!wasOpen) {
      this.onOpen();
    }
    this.body.scrollTop = 0;
    this.root.focus({ preventScroll: true });
    requestAnimationFrame(() => (this.body.scrollTop = 0));
  }

  close() {
    if (this.isOpen) {
      this.hide();
      this.onClose();
    }
  }

  /** Closes without telling anyone; for tours that take over. */
  hide() {
    [...this.running, ...this.upcoming].forEach(clearInterval);
    this.running = [];
    this.upcoming = [];
    this.isOpen = false;
    this.root.hidden = true;
  }

  /** Content that is built again several times a second. build() returns one element or a list. */
  live(build) {
    const box = UI.element("div");
    this.every(400, () => box.replaceChildren(...[build()].flat()));
    return box;
  }

  /** Canvas that is drawn again and again. draw gets (ctx, width, height). */
  liveCanvas(width, height, draw, milliseconds = 1000) {
    const canvas = UI.element("canvas", { width, height, role: "img", "aria-labelledby": "panel-title" });
    const ctx = canvas.getContext("2d");
    this.every(milliseconds, () => {
      ctx.clearRect(0, 0, width, height);
      draw(ctx, width, height);
    });
    return canvas;
  }
};
