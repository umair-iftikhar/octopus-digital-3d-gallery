/**
 * MENU PANELS: tours, more and settings.
 */
window.createMenuPanels = (app) => {
  const { panel, settings, saveSettings, playTour } = app;
  const { element, heading, range, tile, option } = UI;

  const chooseTour = () =>
    panel.show(
      { icon: "tour", title: "What do you do?", subtitle: "See only what matters to you" },
      element(
        "div",
        { class: "opts" },
        GALLERY_TOURS.map(({ name, icon, stops }) =>
          option(name, stops.length + " stops", icon, () => playTour(stops)),
        ),
      ),
    );

  /** Closes the panel first, then does something. */
  const closeAnd = (action) => () => {
    panel.close();
    action();
  };

  const more = () =>
    panel.show(
      { icon: "more", title: "More" },
      element(
        "div",
        { class: "tiles" },
        tile("Search", "search", closeAnd(app.openSearch)),
        tile("Videos", "play", () => PANELS.videos()),
        tile("Passport and quiz", "stories", () => PANELS.passport()),
        tile("Sound on or off", "sound", closeAnd(app.toggleSound)),
        tile("Day or night", "moon", closeAnd(app.toggleNight)),
        tile("Full screen", "full", closeAnd(UI.toggleFullScreen)),
        tile("Save a picture", "camera", closeAnd(app.savePicture)),
        tile("Settings", "gear", showSettings),
      ),
      heading("For the presenter"),
      element(
        "div",
        { class: "tiles" },
        tile("Visit report", "history", () => PANELS.report()),
      ),
    );

  /* ---------- settings ---------- */

  const KEYS = [
    ["W A S D, arrows", "Walk"],
    ["Shift", "Run"],
    ["Click or E", "Open"],
    ["B, V, R", "Demo, video or real screens of what you are near"],
    ["Right click", "Free the mouse for the menu"],
    ["Esc", "3D view"],
    ["M", "Map"],
    ["1 to 0", "Go to a room"],
    ["/", "Search"],
    ["T", "Scenarios"],
    ["G", "Full tour"],
    ["N", "Day or night"],
    ["P", "Save a picture"],
    ["H", "Hide the controls"],
    ["F", "Full screen"],
  ];
  const QUALITIES = [
    ["auto", "Automatic"],
    ["low", "Low, for old laptops"],
    ["medium", "Medium"],
    ["high", "High"],
  ];
  const LANGUAGES = [
    ["en", "English"],
    ["ur", "Roman Urdu"],
  ];

  const select = (id, choices, chosen, onChange) => {
    const options = choices.map(([value, label]) => element("option", { value, selected: value === chosen }, label));
    return element("select", { id, onchange: ({ target }) => onChange(target.value) }, options);
  };

  /** Checkbox for one setting. */
  const checkbox = (label, setting, onChange = () => {}) => {
    const input = element("input", { type: "checkbox" });
    input.checked = !!settings[setting];
    input.onchange = () => {
      settings[setting] = input.checked;
      saveSettings();
      onChange(input.checked);
    };
    return element("label", { class: "chk" }, input, element("span", {}, label));
  };

  const changeQuality = (quality) => {
    /* smooth edges can only be switched on or off when the page starts */
    const needsReload = (settings.quality === "high") !== (quality === "high");
    app.setQuality(quality);
    if (needsReload) {
      UI.toast("Reload the page to finish the change");
    }
  };

  const showSettings = () => {
    const speed = element("b");
    const showSpeed = () => (speed.textContent = app.picturesPerSecond() || "");
    panel.every(500, showSpeed);
    const changeSetting = (setting) => (value) => {
      settings[setting] = value;
      saveSettings();
      app.applySettings();
    };
    const degrees = (value) => 68 + value + "°";
    const times = (value) => value.toFixed(1) + "x";
    panel.show(
      { icon: "gear", title: "Settings", subtitle: "Saved on this computer" },
      element(
        "div",
        { class: "form" },
        element("label", { for: "st-q" }, "Picture quality"),
        select("st-q", QUALITIES, settings.quality, changeQuality),
      ),
      element("div", { class: "r" }, element("span", {}, "Frames per second now"), speed),
      range("Mouse speed", 0.4, 2.5, 0.1, settings.sens, times, changeSetting("sens")),
      range("Field of view", -14, 20, 2, settings.fov, degrees, changeSetting("fov")),
      element("label", { for: "st-l" }, "Tour text"),
      select("st-l", LANGUAGES, settings.lang, changeSetting("lang")),
      checkbox("Sound", "sound", app.applySettings),
      checkbox("Mouse turns the view, as in a game", "fps"),
      checkbox("Voice for tours and stories (English)", "narr", (isOn) => app.tours.setVoice(isOn)),
      checkbox("Night", "night", app.applySettings),
      checkbox("Less movement", "calm"),
      checkbox("Larger text", "big", app.applySettings),
      heading("Keys"),
      KEYS.map(([key, action]) => element("div", { class: "r" }, element("span", {}, action), element("b", {}, key))),
    );
  };

  return { chooseTour, more, settings: showSettings };
};
