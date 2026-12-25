/**
 * PRODUCT PANELS: a small demo of every product. All demos work with the simulated plant (PLANT), so what happens in one
 * can be seen in the others and in the 3D rooms.
 */
window.createProductPanels = ({ panel, goToRoom }, helpers) => {
  const { element, paragraph, note, heading, row, button, range, stat } = UI;
  const { lineButton, productLinks, SIMULATION_NOTE } = helpers;

  const percent = (value) => value + "%";
  const rupeesPerUnit = (value) => `Rs ${value} per kWh`;
  const stats = (...entries) => element("div", { class: "stats" }, entries);

  /* ---------- OmniConnect ---------- */

  const omniconnect = () => {
    const SOURCES = [
      ["PLC", "Filling line"],
      ["Energy analyser", "Electrical panel"],
      ["Vibration sensor", "Pump P-101"],
      ["Digital Log", "Operator entries"],
    ];
    const isConnected = SOURCES.map(() => true);

    /** One row per source: [address, raw value, place in the hierarchy, unit]. */
    const signals = () => {
      const round = PLANT.rounds.find(({ bad }) => bad) || PLANT.checkpoint("E-12");
      const { id, question, value, unit } = round;
      return [
        ["DB12.DBD4", PLANT.running ? "94" : "0", "Lahore site / Filling / Line 1 / Speed", "bottles/min"],
        ["40012", String(PLANT.totalPower()), "Lahore site / Utilities / Main panel / Load", "kW"],
        ["AI_07", PLANT.vibration().toFixed(1), "Lahore site / Utilities / P-101 / Vibration", "mm/s"],
        [id, String(value), `Lahore site / Process / ${id} / ${question}`, unit],
      ];
    };
    const rows = element("tbody");
    const update = () =>
      rows.replaceChildren(
        ...signals().map(([address, value, context, unit], i) =>
          element(
            "tr",
            { class: isConnected[i] ? "" : "off" },
            element("td", {}, element("code", {}, address), element("br"), value),
            element("td", {}, isConnected[i] ? context : "No data arriving"),
            element("td", {}, isConnected[i] ? value + " " + unit : ""),
          ),
        ),
      );
    const switches = SOURCES.map(([name, what], i) => {
      const node = button("", () => {
        isConnected[i] = !isConnected[i];
        node.setAttribute("aria-pressed", String(isConnected[i]));
        update();
      });
      node.className = "toggle";
      node.setAttribute("aria-pressed", "true");
      node.append(element("b", {}, name), element("span", {}, what));
      return node;
    });
    const titles = ["Raw signal", "With context", "Value"].map((title) => element("th", {}, title));
    panel.every(1000, update);
    return {
      demo: [
        heading("Connect or disconnect a source"),
        element("div", { class: "grid2" }, switches),
        heading("What OmniConnect makes of it"),
        element("table", {}, element("thead", {}, element("tr", {}, titles)), rows),
        button("Follow the data through the factory", () => {
          panel.close();
          goToRoom("factory");
        }),
      ],
      explanation: [
        paragraph(
          "A PLC address means nothing to a manager. Once it has a place in the hierarchy and a unit, every dashboard, alarm and question can use it.",
        ),
        note(SIMULATION_NOTE),
      ],
    };
  };

  /* ---------- OmniOEE ---------- */

  const omnioee = () => {
    const own = { availability: 85, performance: 90, quality: 98 };
    const result = stats();
    const update = () => {
      const { availability, performance, quality } = own;
      const losses = [
        ["Availability", 100 - availability],
        ["Performance", ((100 - performance) * availability) / 100],
        ["Quality", ((100 - quality) * availability * performance) / 10000],
      ].sort((a, b) => b[1] - a[1]);
      const [name, points] = losses[0];
      result.replaceChildren(
        stat(((availability * performance * quality) / 10000).toFixed(1) + "%", "OEE"),
        stat(name, `biggest loss, ${points.toFixed(1)} points`),
      );
    };
    const slider = (label, field, low, step) =>
      range(label, low, 100, step, own[field], percent, (value) => {
        own[field] = value;
        update();
      });
    update();
    return {
      demo: [
        panel.liveCanvas(1024, 576, DASHBOARDS.oee),
        row(lineButton()),
        heading("Try your own line"),
        slider("Availability", "availability", 40, 1),
        slider("Performance", "performance", 40, 1),
        slider("Quality", "quality", 80, 0.5),
        result,
      ],
      explanation: [
        paragraph(
          "Stop the line, wait a few seconds and watch availability fall. The stop appears as a reason of its own.",
        ),
        note(SIMULATION_NOTE),
      ],
    };
  };

  /* ---------- energy monitoring ---------- */

  const ems = () => {
    const tariff = { solarShare: 30, grid: 38, solar: 9 };
    const cost = panel.live(() => {
      const { solarShare, grid, solar } = tariff;
      const average = (solarShare * solar + (100 - solarShare) * grid) / 100;
      return stats(
        stat("Rs " + Math.round(PLANT.totalPower() * average).toLocaleString("en-PK"), "per hour at this load"),
        stat("Rs " + average.toFixed(1), "average cost per kWh"),
      );
    });
    return {
      demo: [
        panel.liveCanvas(1024, 576, DASHBOARDS.energy),
        row(lineButton()),
        heading("What does this load cost?"),
        range("Share from solar", 0, 100, 5, 30, percent, (value) => (tariff.solarShare = value)),
        range("Grid tariff", 20, 60, 1, 38, rupeesPerUnit, (value) => (tariff.grid = value)),
        range("Solar cost", 2, 20, 1, 9, rupeesPerUnit, (value) => (tariff.solar = value)),
        cost,
      ],
      explanation: [note("Tariffs are examples. Move them to match your own. " + SIMULATION_NOTE)],
    };
  };

  /* ---------- Asset Performance X ---------- */

  const apx = () => {
    const wear = Math.round(PLANT.wear * 100);
    const loss = () => {
      const pump = PLANT.pump();
      const mark = pump.loss > 8 ? "bad" : "";
      return stats(
        stat(pump.loss.toFixed(1) + " points", "below expected efficiency", mark),
        stat((pump.actualPower - pump.expectedPower).toFixed(1) + " kW", "extra power, all day", mark),
      );
    };
    const overhaul = () => {
      PLANT.setWear(0.04);
      PANELS.product("apx");
    };
    return {
      demo: [
        panel.liveCanvas(1024, 576, DASHBOARDS.pump),
        heading("Wear the pump down"),
        range("Internal wear", 0, 100, 1, wear, percent, (value) => PLANT.setWear(value / 100)),
        panel.live(loss),
        row(button("Overhaul the pump", overhaul, "primary")),
      ],
      explanation: [
        paragraph(
          "The pump still runs and nothing has tripped, so nobody notices. The twin shows the loss because it knows what this pump should deliver at this flow.",
        ),
        note("A gap shows lost performance. It does not by itself name the fault. " + SIMULATION_NOTE),
      ],
    };
  };

  /* ---------- Digital Log ---------- */

  const digitallog = () => ({
    demo: [
      panel.liveCanvas(1024, 576, DASHBOARDS.rounds),
      row(button("Do a round with a tablet", () => PANELS.startRound(), "primary")),
    ],
    explanation: [],
  });

  /* ---------- Fintech Fuel ---------- */

  const fintechfuel = () => {
    const { fuel } = PLANT;
    const message = element(
      "p",
      { class: "msg", role: "status" },
      "Cars at the station lower these tanks while you watch.",
    );
    const sellOneDay = () => {
      fuel.sellOneDay();
      const low = fuel.tanks.filter((tank) => fuel.daysOfCover(tank) < 2).map(({ name }) => name);
      message.textContent = `Day ${fuel.day}` + (low.length ? `. Order now: ${low.join(", ")}.` : ".");
    };
    const books = () => {
      const { book, difference } = fuel.compareWithBooks();
      return stats(
        stat(Math.round(book).toLocaleString(), "litres expected in tanks"),
        stat(Math.round(difference).toLocaleString(), "litres difference", fuel.isMissingFuel ? "bad" : ""),
      );
    };
    /** Button that does something and says what happened. */
    const act = (label, action, result) =>
      button(label, () => {
        action();
        message.textContent = result;
      });
    return {
      demo: [
        panel.liveCanvas(1024, 640, DASHBOARDS.fuel, 500),
        row(
          button("Sell for one day", sellOneDay, "primary"),
          act("Receive a delivery", () => fuel.deliver(), "Delivery received."),
          act("Lose 400 litres of diesel", () => fuel.lose(400), "Stock left the tank without a sale."),
        ),
        message,
        panel.live(books),
        row(act("Start a new count", () => fuel.startNewBooks(), "Books set to the measured stock.")),
      ],
      explanation: [
        paragraph(
          "Opening stock, plus deliveries, minus sales, should match the tank. A gap shows up the same day, not at month end.",
        ),
        note("Example station with made-up volumes."),
      ],
    };
  };

  /* ---------- OmniChat ---------- */

  const omnichat = () => {
    const conversation = element("div", { class: "chat", "aria-live": "polite" });
    const input = element("input", {
      type: "text",
      "aria-label": "Your question",
      placeholder: "Ask about the line, energy or the pump",
    });

    const chart = ({ text, rows, unit }) => {
      const height = rows.length * 56 + 10;
      const canvas = element("canvas", { width: 900, height, role: "img", "aria-label": text });
      const largest = Math.max(...rows.map(([, value]) => value));
      DRAW.bars(canvas.getContext("2d"), 4, 6, 890, rows, unit, largest * 1.05, 56, 230);
      return canvas;
    };
    const ask = (question) => {
      const reply = element("div", { class: "a" }, element("i", {}, "Querying plant data"));
      conversation.append(element("p", { class: "q" }, question), reply);
      reply.scrollIntoView({ block: "nearest" });
      setTimeout(() => {
        const answer = OMNICHAT.answer(question);
        reply.replaceChildren(
          paragraph(answer.text),
          ...(answer.rows ? [chart(answer)] : []),
          ...(answer.sql
            ? [element("details", {}, element("summary", {}, "Show the query"), element("pre", {}, answer.sql))]
            : []),
        );
        reply.scrollIntoView({ block: "end", behavior: "smooth" });
      }, 650);
    };
    const submit = (event) => {
      event.preventDefault();
      const question = input.value.trim();
      if (question) {
        ask(question);
        input.value = "";
      }
    };
    setTimeout(() => ask(OMNICHAT.questions[0]), 200);
    return {
      demo: [
        conversation,
        element(
          "div",
          { class: "chips" },
          OMNICHAT.questions.map((question) => button(question, () => ask(question))),
        ),
        element(
          "form",
          { class: "ask", onsubmit: submit },
          input,
          element("button", { class: "primary", type: "submit" }, "Ask"),
        ),
      ],
      explanation: [
        paragraph("Stop the filling line in the factory, come back and ask again. The answers change with the plant."),
        note(
          "Scripted demo: answers are calculated from the simulated plant next door, not by an AI model. In the product, the language model receives your question and the data structure, not your data rows. Queries run on your own database.",
        ),
      ],
    };
  };

  /* ---------- OmniDocs ---------- */

  const omnidocs = () => {
    const SECTIONS = [
      ["1. Scope", "This procedure covers mechanical seal replacement on centrifugal pump P-101."],
      ["2. Permits", "A maintenance permit and an electrical isolation certificate are needed before work starts."],
      [
        "3. Isolation",
        "Stop the pump. Close the discharge valve, then the suction valve. Lock and tag the motor breaker. Drain the casing through the drain valve.",
      ],
      [
        "4. Reassembly",
        "Tighten casing bolts in a cross pattern to 65 Nm in two passes. Check that the shaft turns freely by hand.",
      ],
      [
        "5. Return to service",
        "Open the suction valve and vent the casing. Start the pump against a nearly closed discharge valve. Check seal leakage after 30 minutes.",
      ],
    ];
    /** [question, answer, number of the section it was found in] */
    const QUESTIONS = [
      [
        "How do I isolate the pump?",
        "Stop it, close the discharge valve, then the suction valve, lock and tag the breaker, and drain the casing.",
        2,
      ],
      ["What torque for the casing bolts?", "65 Nm, in a cross pattern, in two passes.", 3],
      ["Which permits do I need?", "A maintenance permit and an electrical isolation certificate.", 1],
      ["When do I check for seal leaks?", "30 minutes after the pump is back in service.", 4],
    ];
    const sections = SECTIONS.map(([title, text]) =>
      element("section", {}, element("b", {}, title), element("span", {}, text)),
    );
    const reply = element(
      "div",
      { class: "docans", "aria-live": "polite" },
      paragraph("Choose a question. The answer comes with the section it was found in."),
    );
    const show = (answer, found) => {
      const [title] = SECTIONS[found];
      const source = "Source: SOP-P101, section " + title.replace(".", ",");
      reply.replaceChildren(paragraph(answer), element("cite", {}, source));
      sections.forEach((section, i) => section.classList.toggle("hit", i === found));
      sections[found].scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    return {
      demo: [
        element(
          "div",
          { class: "chips" },
          QUESTIONS.map(([question, answer, found]) => button(question, () => show(answer, found))),
        ),
        reply,
        element("article", { class: "doc" }, heading("SOP-P101, seal replacement"), sections),
      ],
      explanation: [note("Example document written for this demo. Do not use it for real work.")],
    };
  };

  /* ---------- open a product ---------- */

  const DEMOS = { omniconnect, omnioee, ems, apx, digitallog, fintechfuel, omnichat, omnidocs };

  /** The demo comes first; the reading is one click away. */
  const product = (id) => {
    const { name, line, body } = GALLERY.products.find((other) => other.id === id);
    VISIT.markSeen("demo:" + id);
    const { demo, explanation } = DEMOS[id]();
    panel.show(
      { icon: id, title: name, subtitle: line },
      element("div", { class: "demo" }, demo),
      element("details", { class: "about" }, element("summary", {}, "How it works"), paragraph(body), explanation),
      productLinks(id),
    );
  };

  return { product };
};
