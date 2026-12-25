/**
 * MENU PANELS: places, tours, my list and more.
 */
window.createMenuPanels = ({ world, panel, tours: tourPlayer, playTour, goToPlace, goToGallery }, helpers) => {
  const { element, paragraph, note, heading, row, button, option, tile } = UI;
  const { likeButton } = helpers;

  const places = () =>
    panel.show(
      { icon: "rooms", title: "Places", subtitle: "Where do you want to go?" },
      GAS.places.map(([zone, name, icon]) =>
        element(
          "div",
          { class: "pl" },
          element(
            "div",
            { class: "plh" },
            button(name, () => goToPlace(zone), "primary", icon),
          ),
          element(
            "div",
            { class: "chips" },
            GAS.STATION_ORDER.filter((id) => GAS.stations[id].zone === zone).map((id) =>
              button(GAS.stations[id].title, () => PANELS.visit(id)),
            ),
          ),
        ),
      ),
      row(button("Back to the gallery", goToGallery, "", "hall")),
    );

  /* ---------- tours ---------- */

  const stationsOf = ({ stations }) => (stations === "all" ? GAS.STATION_ORDER : stations);

  const stopsFor = (stations) =>
    stations.map((id) => {
      const { title, text, status, products } = GAS.stations[id];
      return { ...world.stationViews[id], title, text, status, products, station: id, voiceKey: id };
    });

  const tours = () =>
    panel.show(
      { icon: "tour", title: "Tours", subtitle: "Choose one, with voice" },
      row(button("Walk on my own", () => panel.close(), "primary")),
      element(
        "div",
        { class: "opts" },
        FIELD_TOURS.map(({ id, name, about }) => option(name, about, "tour", () => startTour(id))),
      ),
    );

  const startTour = (id) => {
    const tour = FIELD_TOURS.find((other) => other.id === id) || FIELD_TOURS[0];
    playTour(stopsFor(stationsOf(tour)), { onFinish: () => showTourEnd(tour) });
  };

  const showTourEnd = (tour) =>
    panel.show(
      { icon: "tour", title: "That was the tour", subtitle: tour.name },
      paragraph(
        "Choose what fits your company, then send the list. A good start is one site with the systems you already have.",
      ),
      stationsOf(tour).map((id) => {
        const { title, status, products } = GAS.stations[id];
        const line = element("div", { class: "prow" });
        line.innerHTML = iconSVG(GAS.PRODUCT_ICONS[products[0]]);
        line.append(element("b", {}, title), GAS.statusPill(status), likeButton(id));
        return line;
      }),
      row(
        button("Send my list", myList, "primary", "send"),
        button("Another tour", tours),
        button("Walk around", () => panel.close()),
      ),
    );

  /* ---------- my list and more ---------- */

  const myList = () =>
    panel.show(
      { icon: "heart", title: "My list", subtitle: "The same list as in the gallery" },
      ENQUIRY.form({ gasTopics: ENQUIRY.GAS_TOPICS, gasTopicsFirst: true, subject: "Oil and gas: please contact me" }),
    );

  const startFresh = () => {
    if (confirm("Clear My list and the contact details on this computer?")) {
      ENQUIRY.startFresh();
      panel.close();
      UI.toast("Ready for the next visitor");
    }
  };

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
        tile("Checklists", "digitallog", () => PANELS.checklists()),
        tile("Videos", "play", () => PANELS.videos()),
        tile(tourPlayer.settings.narr ? "Voice is on" : "Voice is off", "sound", () => {
          tourPlayer.setVoice(!tourPlayer.settings.narr);
          more();
        }),
        tile(
          "Back to normal",
          "reset",
          closeAnd(() => {
            GAS.backToNormal();
            UI.toast("Everything is back to normal");
          }),
        ),
        tile("Full screen", "full", closeAnd(UI.toggleFullScreen)),
        tile("New visitor", "history", startFresh),
        tile("About this project", "office", closeAnd(NOTICE.show)),
        tile("Back to the gallery", "hall", goToGallery),
      ),
      heading("Which status means what"),
      element("div", { class: "r" }, element("span", {}, "Exists and can be set up at a site"), GAS.statusPill("run")),
      element("div", { class: "r" }, element("span", {}, "An idea that can be built"), GAS.statusPill("ready")),
      note("The field on this page and all its readings are simulated. No real company is shown."),
    );

  return { places, tours, startTour, myList, more };
};
