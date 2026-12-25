/**
 * STATION PANELS: what opens at a board in the gas field. A live picture, the explanation, something to try, the
 * checklists of that place, and the facts.
 */
window.createStationPanels = ({ world, panel, goToStation }, { likeButton, videoOf, openVideo }) => {
  const { element, paragraph, note, heading, row, button, range, stat } = UI;
  const seenStations = MEMORY.get("gasseen", []);

  /** Small experiments, by station id. Every entry gives the content for the panel. */
  const thingsToTry = {
    wells: (wellNumber = 6) => {
      let chosen = wellNumber;
      const readings = panel.live(() => {
        const well = GAS.well(GAS.wells[chosen]);
        return [
          element(
            "div",
            { class: "stats three" },
            stat(well.pressure.toLocaleString() + " psig", "wellhead pressure", well.isLow ? "bad" : ""),
            stat(well.temperature + " °F", "temperature"),
            stat(well.flow + " MMscfd", "flow", well.isLow ? "bad" : ""),
          ),
        ];
      });
      const select = element(
        "select",
        { id: "gw", "aria-label": "Well" },
        GAS.wells.map((well, index) => element("option", { value: index, selected: index === chosen }, well.id)),
      );
      select.onchange = () => (chosen = +select.value);
      return [
        heading("Look at one well"),
        select,
        readings,
        range(
          "Let pressure fall at W-07",
          0,
          100,
          5,
          Math.round(GAS.low * 100),
          (percent) => percent + "%",
          (percent) => GAS.change("low", percent / 100),
        ),
      ];
    },
    amine: () => [
      heading("Make it foam"),
      range(
        "Foam in absorber B",
        0,
        100,
        5,
        Math.round(GAS.foam * 100),
        (percent) => percent + "%",
        (percent) => GAS.change("foam", percent / 100),
      ),
      panel.live(() =>
        element(
          "div",
          { class: "stats" },
          stat(
            Math.round(GAS.foamRisk) + " of 100",
            GAS.foamRisk >= 75 ? "red alert" : GAS.foamRisk > 33 ? "yellow alert" : "severity, no alert",
            GAS.foamRisk > 33 ? "bad" : "",
          ),
          stat((2.6 + GAS.foamRisk * 0.05).toFixed(1) + " psi", "pressure drop, usual 3"),
        ),
      ),
      paragraph("The alert comes while the pressure drop is still small. That is the time an operator needs."),
    ],
    pumps: () => [
      heading("Wear pump A down"),
      range(
        "Internal wear",
        0,
        100,
        5,
        Math.round(GAS.wear * 100),
        (percent) => percent + "%",
        (percent) => GAS.change("wear", percent / 100),
      ),
      panel.live(() =>
        element(
          "div",
          { class: "stats" },
          stat((78 - GAS.wear * 20).toFixed(1) + "%", "efficiency, design 78%", GAS.wear > 0.35 ? "bad" : ""),
          stat(
            Math.max(4, Math.round(62 - GAS.wear * 58)) + " days",
            "until the strainer needs cleaning",
            GAS.wear > 0.7 ? "bad" : "",
          ),
        ),
      ),
      panel.live(() =>
        GAS.wear > 0.35
          ? element(
              "div",
              {},
              element("b", {}, "What to check"),
              element(
                "ul",
                { class: "rl" },
                [
                  "Vibration sensor and its cable",
                  "Alignment and coupling",
                  "Bearings and foundation bolts",
                  "Suction strainer and surge drum level",
                ].map((check) => element("li", {}, check)),
              ),
            )
          : paragraph("No alert on this pump."),
      ),
    ],
    meter: () => {
      const inputs = { pressureDrop: 167, pressure: 900, temperature: 101 };
      const result = panel.live(() =>
        element(
          "div",
          { class: "bigsum" },
          element(
            "b",
            {},
            GAS.gasFlow(inputs.pressureDrop, inputs.pressure, inputs.temperature).toFixed(1) + " MMscfd",
          ),
          "in this meter run. Three runs like this carry the sales gas.",
        ),
      );
      return [
        heading("Try the flow calculation"),
        range(
          "Differential pressure",
          5,
          250,
          1,
          inputs.pressureDrop,
          (value) => value + " inH₂O",
          (value) => (inputs.pressureDrop = value),
        ),
        range(
          "Line pressure",
          300,
          1300,
          10,
          inputs.pressure,
          (value) => value + " psia",
          (value) => (inputs.pressure = value),
        ),
        range(
          "Gas temperature",
          50,
          160,
          1,
          inputs.temperature,
          (value) => value + " °F",
          (value) => (inputs.temperature = value),
        ),
        result,
        note(
          "Short form of the AGA 3 orifice method: 8 inch line, 4 inch plate, gravity 0.65. The real calculation also uses the full gas analysis.",
        ),
      ];
    },
    cam: () => [
      heading("Test the camera"),
      panel.live(() => {
        const toggle = button(
          GAS.helmet ? "Put the helmet on" : "Take the helmet off",
          () => GAS.change("helmet", GAS.helmet ? 0 : 1),
          GAS.helmet ? "primary" : "danger",
        );
        return [
          paragraph(
            GAS.helmet ? "Alert sent. The board outside shows it now." : "The crew member near the rig wears a helmet.",
          ),
          toggle,
        ];
      }),
      note("A pilot covers one complete rig. Accuracy is agreed and tested on site before anything is scaled."),
    ],
    net: () => [
      heading("Lower the pressure in one region"),
      range(
        "Market region",
        0,
        100,
        5,
        Math.round(GAS.city * 100),
        (percent) => percent + "%",
        (percent) => GAS.change("city", percent / 100),
      ),
      panel.live(() =>
        element(
          "div",
          { class: "stats" },
          stat(GAS.region(11) + " psig", "Market, limit 20", GAS.region(11) < 20 ? "bad" : ""),
          stat(
            GAS.regions.filter((region, index) => GAS.region(index) < 20).length + " of 16",
            "regions under the limit",
          ),
        ),
      ),
    ],
    chat: () => {
      const conversation = element("div", { class: "chat", "aria-live": "polite" });
      const ask = (question2) => {
        conversation.append(element("p", { class: "q" }, question2));
        const reply = element("div", { class: "a" }, element("i", {}, "Looking at live data"));
        conversation.append(reply);
        setTimeout(() => {
          const answer = GAS.answer(question2);
          reply.replaceChildren(paragraph(answer.text));
          if (answer.rows) {
            const chart = element("canvas", {
              width: 900,
              height: answer.rows.length * 56 + 10,
              role: "img",
              "aria-label": answer.text,
            });
            DRAW.bars(
              chart.getContext("2d"),
              4,
              6,
              890,
              answer.rows,
              answer.unit,
              Math.max(...answer.rows.map((row) => row[1])) * 1.05,
              56,
              230,
            );
            reply.append(chart);
          }
          reply.scrollIntoView({ block: "end", behavior: "smooth" });
        }, 600);
      };
      const input = element("input", {
        type: "text",
        "aria-label": "Your question",
        placeholder: "Ask about wells, amine, rig or city",
      });
      const form = element(
        "form",
        {
          class: "ask",
          onsubmit: (event) => {
            event.preventDefault();
            if (input.value.trim()) {
              ask(input.value.trim());
              input.value = "";
            }
          },
        },
        input,
        element("button", { class: "primary", type: "submit" }, "Ask"),
      );
      setTimeout(() => ask(GAS.questions[0]), 150);
      return [
        conversation,
        element(
          "div",
          { class: "chips" },
          GAS.questions.map((question2) => button(question2, () => ask(question2))),
        ),
        form,
        note("Scripted demo. The answers come from the simulated field, not from an AI model."),
      ];
    },
    rigdoc: () => {
      const answer = element("div", { class: "docans", "aria-live": "polite" }, paragraph("Choose a question."));
      return [
        heading("Ask a question"),
        element(
          "div",
          { class: "chips" },
          GAS.docs.map((doc) =>
            button(doc[0], () => answer.replaceChildren(paragraph(doc[1]), element("cite", {}, "Source: " + doc[2]))),
          ),
        ),
        answer,
        note("Example text written for this demo. Do not use it for real work."),
      ];
    },
    moc: () => {
      const steps = ["Request", "Department review", "Process safety review", "Approval", "Closed"];
      let current = 1;
      const list = element("ol", { class: "path" });
      const message = element("p", { class: "msg", role: "status" });
      const draw = () => {
        list.replaceChildren(
          ...steps.map((t, index) => {
            const item = element("li", { class: index < current ? "done" : index === current ? "now" : "" });
            item.innerHTML = iconSVG(index < current ? "digitallog" : "tour");
            item.append(
              element(
                "span",
                {},
                element("b", {}, t),
                index < current ? "done" : index === current ? "waiting for a decision" : "later",
              ),
            );
            return item;
          }),
        );
      };
      draw();
      return [
        heading("Move a request forward"),
        paragraph("Replace the relief valve on the inlet separator"),
        list,
        row(
          button(
            "Approve this step",
            () => {
              if (current < steps.length) {
                current++;
                message.textContent =
                  current >= steps.length ? "Closed. The full trail is saved." : "Sent to: " + steps[current];
              }
              draw();
            },
            "primary",
          ),
          button("Send back", () => {
            current = Math.max(0, current - 1);
            message.textContent = "Sent back with a comment.";
            draw();
          }),
        ),
        message,
      ];
    },
  };
  const boardTextureOf = (id) => world.liveTextures.find((texture) => texture === world.stationViews[id].texture);

  /** Opens a station. `well` is the number of the well that was clicked. */
  const station = (id, well) => {
    const { title, text, status, products, lists, facts } = GAS.stations[id];
    if (!seenStations.includes(id)) {
      seenStations.push(id);
      MEMORY.set("gasseen", seenStations);
    }
    const board = boardTextureOf(id);
    const withVideo = products.filter(videoOf);
    panel.show(
      {
        icon: GAS.PRODUCT_ICONS[products[0]],
        title,
        subtitle: products.map((product) => GAS.PRODUCT_NAMES[product]).join(" and "),
      },
      paragraph(GAS.statusPill(status)),
      board ? panel.liveCanvas(1024, 576, board.userData.draw) : null,
      paragraph(text),
      thingsToTry[id] ? thingsToTry[id](well) : null,
      lists
        ? [
            heading("Fill in a checklist"),
            element(
              "div",
              { class: "chips" },
              lists.map((list) => button(GAS.lists[list].title, () => PANELS.checklist(list))),
            ),
          ]
        : null,
      heading("What it looks like in practice"),
      element(
        "ul",
        { class: "rl" },
        facts.map((fact) => element("li", {}, fact)),
      ),
      row(
        withVideo.map((product) =>
          button(GAS.PRODUCT_NAMES[product] + " video", () => openVideo(videoOf(product)), "", "play"),
        ),
        (SHOTS[products[0]] || []).length
          ? button("Real screens", () => showScreen(products[0], 0, id), "", "camera")
          : null,
        likeButton(id),
      ),
      nextRow(id),
    );
  };

  /** Goes to a station and opens it, after a moment to look at the place. */
  const visit = (id) => {
    panel.close();
    goToStation(id);
    setTimeout(() => {
      if (!panel.isOpen) {
        station(id);
      }
    }, 350);
  };

  /** Button to the next station on the way through the field. */
  const nextRow = (id) => {
    const next = GAS.STATION_ORDER[(GAS.STATION_ORDER.indexOf(id) + 1) % GAS.STATION_ORDER.length];
    return row(button("Next: " + GAS.stations[next].title, () => visit(next), "primary"));
  };

  /** A screenshot of the real product. */
  const showScreen = (id, number, stationId) => {
    const screens = SHOTS[id];
    const screen = screens[number % screens.length];
    panel.show(
      {
        icon: GAS.PRODUCT_ICONS[id],
        title: GAS.PRODUCT_NAMES[id],
        subtitle: "Real screen " + ((number % screens.length) + 1) + " of " + screens.length,
      },
      element("img", { src: screen.src, alt: screen.title, class: "shot" }),
      paragraph(screen.title),
      row(
        screens.length > 1 ? button("Next", () => showScreen(id, number + 1, stationId)) : null,
        button("Back", () => station(stationId), "primary"),
      ),
    );
  };

  /** Buttons at the top of the screen for the station nearby. */
  const stationButtons = (id) => {
    const { title, products, lists } = GAS.stations[id];
    const video = products.map(videoOf).find(Boolean);
    return [
      button(title, () => station(id), "", GAS.PRODUCT_ICONS[products[0]]),
      lists && button("Checklist", () => PANELS.checklist(lists[0]), "", "digitallog"),
      video && button("Video", () => openVideo(video), "", "play"),
    ].filter(Boolean);
  };
  return { station, visit, stationButtons };
};
