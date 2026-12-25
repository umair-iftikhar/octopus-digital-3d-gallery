/**
 * EXHIBIT PANELS: what opens at the boards, machines and portraits of the rooms.
 */
window.createExhibitPanels = (app, helpers) => {
  const { panel, goToRoom } = app;
  const { element, paragraph, note, heading, row, button, range, stat, option } = UI;
  const { lineButton, productLinks, SIMULATION_NOTE } = helpers;
  const productOf = (id) => GALLERY.products.find((product) => product.id === id);

  /* ---------- history ---------- */

  const history = (number) => {
    const { timeline } = GALLERY;
    const { year, title, text, source } = timeline[number];
    const earlier = timeline[number - 1];
    const later = timeline[number + 1];
    panel.show(
      { icon: "history", title: year, subtitle: title },
      paragraph(text),
      note("Source: " + source),
      row(
        earlier && button("Earlier: " + earlier.year, () => history(number - 1)),
        later && button("Later: " + later.year, () => history(number + 1)),
      ),
      element(
        "ol",
        { class: "years" },
        timeline.map((milestone, i) =>
          element(
            "li",
            {},
            element(
              "button",
              { type: "button", "aria-current": i === number ? "true" : null, onclick: () => history(i) },
              element("b", {}, milestone.year),
              element("span", {}, milestone.title),
            ),
          ),
        ),
      ),
    );
  };

  /* ---------- the way of the data ---------- */

  const journey = (step) => {
    const steps = GALLERY.journey;
    const isLast = step === steps.length - 1;
    panel.show(
      { icon: "omniconnect", title: "Follow the data", subtitle: `Step ${step + 1} of ${steps.length}` },
      element(
        "ol",
        { class: "steps" },
        steps.map(({ title, text }, i) =>
          element("li", { class: i === step ? "on" : "" }, element("b", {}, title), element("span", {}, text)),
        ),
      ),
      row(
        step > 0 && button("Previous step", () => journey(step - 1)),
        isLast
          ? button("Ask OmniChat about this plant", () => PANELS.product("omnichat"), "primary")
          : button("Next step", () => journey(step + 1), "primary"),
      ),
      heading("See it work"),
      paragraph(
        "Stop the line. The PLC reports it, the gateway sends it, OmniConnect recalculates OEE, and the dashboard and alarm change.",
      ),
      panel.liveCanvas(1024, 576, DASHBOARDS.oee),
      row(lineButton()),
      panel.liveCanvas(800, 360, DASHBOARDS.alarms),
      note(SIMULATION_NOTE),
    );
  };

  /* ---------- machines ---------- */

  const machine = (id) => {
    const { name } = PLANT.machine(id);
    const product = helpers.productOfMachine(id);
    const isOnLine = product === "omnioee";
    const LINKS = { apx: "Open Asset Performance X", ems: "Open energy monitoring", omnioee: "Open the OEE dashboard" };
    const readings = () => {
      const { state, rows } = PLANT.machine(id);
      const lines = rows.map(([label, value]) =>
        element("div", { class: "r" }, element("span", {}, label), element("b", {}, value)),
      );
      return [element("span", { class: "pill " + state }, PLANT.STATES[state][0]), ...lines];
    };
    VISIT.markSeen("asset");
    panel.show(
      { icon: "factory", title: id, subtitle: name },
      panel.live(readings),
      row(
        isOnLine && lineButton(),
        button(LINKS[product], () => PANELS.product(product), isOnLine ? "" : "primary"),
      ),
      isOnLine &&
        paragraph("The four machines work as one line. When the filler stops, the others wait and turn grey."),
      id === "BL-01" && paragraph("The boiler makes less steam than normal at this pressure, so its tag is amber."),
      note(SIMULATION_NOTE + " Machine shapes are indicative."),
    );
  };

  /* ---------- leaders ---------- */

  const leader = (id) => {
    const { name, role, role2, bio } = GALLERY.leaders[id];
    panel.show({ icon: "leaders", title: name, subtitle: `${role}. ${role2}` }, paragraph(bio));
  };

  /* ---------- customer stories, sites ---------- */

  const customerStory = (number) => {
    const { stories } = GALLERY;
    const { product, figure, result, customer, text, more } = stories[number];
    const goTo = (step) => () => customerStory((number + step + stories.length) % stories.length);
    VISIT.markSeen("story:" + number);
    panel.show(
      { icon: "stories", title: figure, subtitle: result },
      heading(customer),
      paragraph(text),
      paragraph(more),
      row(
        button("See " + productOf(product).name, () => PANELS.product(product), "primary"),
        button("Previous story", goTo(-1)),
        button("Next story", goTo(1)),
      ),
      note("Published Octopus Digital use case. The client name is left out."),
    );
  };

  const site = (id) => {
    const { name, icon, room, text, about } = SITES.find((other) => other.id === id);
    const image = element("img", { src: SITE_PICS[id], alt: name, class: "shot" });
    VISIT.markSeen("site:" + id);
    if (room) {
      panel.show(
        { icon, title: name, subtitle: text },
        image,
        paragraph(about),
        row(
          button("Go there", () => goToRoom(room), "primary"),
          button("Another site", () => goToRoom("sites")),
        ),
      );
      return;
    }
    const openField = (hash) => () => (location.href = "oil-gas.html" + hash);
    panel.show(
      { icon, title: name, subtitle: "Walk on your own, or choose a tour" },
      row(button("Walk on my own", openField("#place=wells"), "primary big")),
      image,
      heading("Tours that start by themselves"),
      element(
        "div",
        { class: "opts" },
        FIELD_TOURS.map((tour) => option(tour.name, tour.about, "tour", openField("#tour=" + tour.id))),
      ),
    );
  };

  /* ---------- real screenshots ---------- */

  const zoom = ({ src, title }) => {
    const box = document.querySelector("#zoom");
    box.replaceChildren(
      element("img", { src, alt: title }),
      button("Close the picture", () => (box.hidden = true)),
    );
    box.hidden = false;
    box.querySelector("button").focus();
  };

  const screenshots = (id, number = 0) => {
    const all = SHOTS[id] || [];
    if (!all.length) {
      PANELS.product(id);
      return;
    }
    const screenshot = all[number % all.length];
    const goTo = (step) => () => screenshots(id, (number + step + all.length) % all.length);
    const image = element("img", { src: screenshot.src, alt: screenshot.title, class: "shot" });
    image.onclick = () => zoom(screenshot);
    panel.show(
      { icon: id, title: productOf(id).name, subtitle: `Real screen ${(number % all.length) + 1} of ${all.length}` },
      image,
      paragraph(screenshot.title),
      row(
        all.length > 1 && button("Previous", goTo(-1)),
        all.length > 1 && button("Next", goTo(1)),
        button("Try the demo", () => PANELS.product(id)),
      ),
      productLinks(id),
    );
  };

  /* ---------- what-if on the twin ---------- */

  /** Pump affinity laws: flow changes with the speed, head with its square, power with its cube. */
  const twinWhatIf = () => {
    const NOW = { flow: 320, head: 50 };
    const plan = { speed: 100, hours: 6000, price: 38 };
    const results = () => {
      const share = plan.speed / 100;
      const powerNow = PLANT.pump().actualPower;
      const power = powerNow * share ** 3;
      const saving = Math.round((powerNow - power) * plan.hours * plan.price);
      return element(
        "div",
        { class: "stats" },
        stat(Math.round(NOW.flow * share) + " m³/h", "flow, now " + NOW.flow),
        stat((NOW.head * share ** 2).toFixed(0) + " m", "head, now " + NOW.head),
        stat(power.toFixed(1) + " kW", "power, now " + powerNow.toFixed(1)),
        stat("Rs " + saving.toLocaleString(), "energy cost difference per year"),
      );
    };
    const inHours = (value) => value.toLocaleString() + " h";
    const inRupees = (value) => `Rs ${value} per kWh`;
    panel.show(
      { icon: "apx", title: "What if?", subtitle: "Test a change on the twin, not on the plant" },
      paragraph("Slow the pump down and see what the twin expects."),
      range(
        "Pump speed",
        60,
        100,
        1,
        100,
        (value) => value + "%",
        (value) => (plan.speed = value),
      ),
      panel.live(results),
      range("Running hours per year", 1000, 8700, 100, 6000, inHours, (value) => (plan.hours = value)),
      range("Electricity price", 20, 60, 1, 38, inRupees, (value) => (plan.price = value)),
      row(button("Open Asset Performance X", () => PANELS.product("apx"))),
      note(
        "Uses the pump affinity laws and assumes a system with friction losses only. What-if shows a possible effect. It never controls the plant.",
      ),
    );
  };

  return { history, journey, machine, leader, customerStory, site, screenshots, twinWhatIf };
};
