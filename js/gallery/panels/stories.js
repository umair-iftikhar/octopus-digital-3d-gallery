/**
 * STORIES: "What if ...?" One event in the plant, followed through every product it touches.
 */
window.createStoryPanels = ({ world, panel, playTour, goToRoom }, { videoButton }) => {
  const { element, paragraph, note, heading, row, button, option } = UI;

  /* ---------- places where steps happen: [room, standAt, lookAt] ---------- */

  const PLACES = {
    filler: ["factory", [22.6, -2.2], [22.2, 2.7, 6]],
    cloud: ["factory", [34, -1.4], [33.2, 2.6, -6.4]],
    oeeScreen: ["factory", [37.2, -7], [43.8, 3.6, -8]],
    energyScreen: ["factory", [37, 0.8], [43.8, 3.6, 0]],
    alarmScreen: ["factory", [27.3, 3.3], [27.5, 4, 13.7]],
    pump: ["factory", [16.4, -4.6], [18, 1, -7.5]],
    office: ["office", [14.4, -21.2], [17, 1.75, -25.5]],
    documents: ["library", [-16.6, -18.4], [-18.75, 2.1, -27]],
    exchanger: ["diglog", [-26.6, 23.6], [-29.5, 1.5, 28.2]],
    supervisorWall: ["diglog", [-22, 19.6], [-22, 3.1, 14.2]],
    twin: ["twin", [33.1, -16.2], [36.6, 1.4, -20]],
    twinDashboard: ["twin", [33.1, -18.6], [33.1, 2.5, -25.8]],
    tanks: ["fuel", [21.9, 22.6], [16.7, -1.6, 20.4]],
    fuelDashboard: ["fuel", [22, 20.4], [22, 3.4, 14.2]],
  };

  /**
   * One step of a story.
   * @param {string} place name in PLACES
   * @param {string} name short name for the strip at the top, with its icon
   * @param {{onStart?: Function, card?: Function, question?: string}} more
   *   onStart: what happens in the plant, card: picture at the side (see CARDS), question: asked on the chat wall
   */
  const step = (place, title, text, name, icon, more = {}) => {
    const [room, standAt, lookAt] = PLACES[place];
    return { room, standAt, lookAt, title, text, name, icon, ...more };
  };

  /* ---------- events in the plant ---------- */

  const setLine = (isRunning) => () => {
    if (PLANT.running !== isRunning) {
      PLANT.toggleLine("Filler stop");
    }
  };
  const setWear = (wear) => () => PLANT.setWear(wear);
  const setLeak = (power, isLogged) => () => PLANT.setLeak(power, isLogged);
  const loseFuel = () => {
    if (!PLANT.fuel.isMissingFuel) {
      PLANT.fuel.lose(600);
    }
  };

  /** The reading that the first story follows: the visitor's own bad reading, if there is one. */
  const followedReading = () => PLANT.rounds.find(({ bad }) => bad) || PLANT.checkpoint("E-12");
  const makeBadReading = () => {
    world.roundsPaused = true;
    if (!PLANT.rounds.some(({ bad }) => bad)) {
      PLANT.logReading("E-12", 104, "Operator 2", "Bypass valve stuck");
    }
  };
  const repairReadings = () => {
    world.roundsPaused = true;
    for (const { id, low, high, by } of PLANT.rounds.filter(({ bad }) => bad)) {
      const middle = Math.round((low + high) / 2);
      PLANT.logReading(id, middle, by === "You" ? "You" : "Operator 2", "Repaired and checked");
    }
  };

  /* ---------- cards that several steps use ---------- */

  const fillingSpeed = () => {
    const { made } = PLANT.minutes[PLANT.minutes.length - 1];
    return (PLANT.running ? made || 94 : 0) + " bottles/min";
  };
  const connectedReadings = (getRows) =>
    CARDS.table("OmniConnect: one place for every reading", "omniconnect", getRows);
  const readingsCard = connectedReadings(() => {
    const { by, name, question, value, unit, bad, remark } = followedReading();
    return [
      ["PLC", "Filling line, speed", fillingSpeed()],
      ["Vibration sensor", "Pump P-101", PLANT.vibration().toFixed(1) + " mm/s"],
      ["Energy analyser", "Main electrical panel", PLANT.totalPower() + " kW"],
      ["Digital Log, typed by " + by, `${name}, ${question.toLowerCase()}`, `${value} ${unit}`, bad],
      ["Remark", remark || "none", "", bad],
    ];
  });

  /* ---------- the stories ---------- */

  const STORIES = [
    {
      id: "report",
      name: "An operator reports a problem",
      icon: "digitallog",
      text: "One entry on a tablet reaches the supervisor, OmniConnect and OmniChat.",
      without: "On paper, this reading waits in a file until someone turns the page.",
      products: ["digitallog", "omniconnect", "omnichat", "omnidocs"],
      backToNormal: () => {
        repairReadings();
        world.roundsPaused = false;
      },
      tryIt: { label: "Log a reading yourself", room: "diglog", open: () => PANELS.checkpoint("TK-04") },
      steps: [
        step(
          "exchanger",
          "A reading above the limit",
          "The operator scans the code on the heat exchanger and types the reading. It is above the limit.",
          "Operator",
          "digitallog",
          {
            onStart: makeBadReading,
            card: CARDS.form(() => {
              const { value, unit, low, high, remark, ...reading } = followedReading();
              const limits = `Normal: ${low} to ${high} ${unit}`;
              return { ...reading, value: `${value} ${unit}`, limits, remark: remark || "" };
            }),
          },
        ),
        step(
          "supervisorWall",
          "The supervisor sees it",
          "Digital Log asked for a remark before it saved. Now the supervisor sees a red line that says who, what and when.",
          "Supervisor",
          "leaders",
          { onStart: makeBadReading },
        ),
        step(
          "cloud",
          "The same entry reaches OmniConnect",
          "The entry also goes to OmniConnect. A reading typed by a person now sits next to the readings from machines and sensors.",
          "OmniConnect",
          "omniconnect",
          { onStart: makeBadReading, card: readingsCard },
        ),
        step(
          "alarmScreen",
          "An alarm goes out",
          "OmniConnect raises an alarm. It shows on the screens, and can go out by email or text message to the people who need it.",
          "Alarm",
          "warn",
          {
            onStart: makeBadReading,
            card: CARDS.phoneMessage(() => {
              const { id, question, value, unit, remark } = followedReading();
              const text = `${question} ${value} ${unit}. Remark: ${remark || "none"}`;
              return { title: id + " out of range", text };
            }),
          },
        ),
        step(
          "office",
          "The manager asks OmniChat",
          "The manager was never in that area. He asks OmniChat what the operators reported, and the answer comes from that one entry.",
          "OmniChat",
          "omnichat",
          { onStart: makeBadReading, question: "What did the operators report today?" },
        ),
        step(
          "documents",
          "What should we do now?",
          "OmniDocs opens the procedure and shows the section that answers the question. Nobody searches through binders.",
          "OmniDocs",
          "omnidocs",
          {
            onStart: makeBadReading,
            card: CARDS.documentAnswer(() => {
              const { id } = followedReading();
              return {
                question: id + " is out of range. What now?",
                answer:
                  "Take the reading again. If it is still out of range, tell the shift supervisor and isolate the equipment.",
                source: `SOP-${id}, section 2`,
                sections: ["1. Scope", "2. Reading out of range", "3. Return to service"],
                foundLine: 1,
              };
            }),
          },
        ),
        step(
          "supervisorWall",
          "Closed, with proof",
          "The fault is repaired and the next reading is normal. The whole story stays on record, from the first reading to the repair.",
          "Closed",
          "digitallog",
          { onStart: repairReadings },
        ),
      ],
    },
    {
      id: "line",
      name: "The filling line stops",
      icon: "omnioee",
      text: "A stop hits OEE and energy. OmniChat explains it and OmniDocs helps to fix it.",
      without: "Without this, the reason is often guessed at the end of the shift.",
      products: ["omniconnect", "omnioee", "omnichat", "omnidocs", "digitallog"],
      backToNormal: setLine(true),
      tryIt: { label: "Stop the line yourself", room: "factory", open: () => PANELS.product("omnioee") },
      steps: [
        step(
          "filler",
          "The filler stops",
          "The filler has just stopped. Its lamp turns red, and the machines after it have to wait.",
          "Filler",
          "factory",
          { onStart: setLine(false) },
        ),
        step(
          "cloud",
          "The signal travels",
          "Nobody has to call anyone. The controller reports the stop, the gateway sends it, and OmniConnect gives it a name, a place and a time.",
          "OmniConnect",
          "omniconnect",
          {
            onStart: setLine(false),
            card: connectedReadings(() => {
              const [, load] = PLANT.feeders().find(([name]) => name === "Filling line");
              const oee = (PLANT.lineResult().oee * 100).toFixed(1);
              return [
                ["PLC, address DB12.DBD4", "Lahore site / Filling / Line 1 / Speed", "0 bottles/min", true],
                ["PLC", "Line 1, capper", "Waiting"],
                ["Energy analyser", "Filling line, load", load + " kW"],
                ["Calculated", "OEE, last 5 hours", oee + "%"],
              ];
            }),
          },
        ),
        step(
          "oeeScreen",
          "OEE falls",
          "On the wall, OEE starts to fall. The stop gets a bar of its own, so the lost minutes do not hide in an average.",
          "OmniOEE",
          "omnioee",
          { onStart: setLine(false) },
        ),
        step(
          "office",
          "The manager asks why",
          "The manager is not on the floor. He asks OmniChat why production was lost, and gets the reasons in minutes and bottles.",
          "OmniChat",
          "omnichat",
          { onStart: setLine(false), question: "Why did we lose production today?" },
        ),
        step(
          "documents",
          "How do we clear it?",
          "The technician needs the right steps. OmniDocs finds them in the procedure and shows where they are written.",
          "OmniDocs",
          "omnidocs",
          {
            onStart: setLine(false),
            card: CARDS.documentAnswer(() => ({
              question: "How do I clear a bottle jam?",
              answer: "Press the emergency stop, lock the guard open, remove the bottles, then reset from the panel.",
              source: "SOP-FL01, section 3",
              sections: ["1. Scope", "2. Safety", "3. Clearing a jam"],
              foundLine: 2,
            })),
          },
        ),
        step(
          "filler",
          "Running again",
          "The operator logs the cause on the tablet and starts the line. Tomorrow's meeting begins with facts, not with opinions.",
          "Running",
          "digitallog",
          {
            onStart: setLine(true),
            card: CARDS.form(() => ({
              id: "FL-01",
              name: "Filler",
              question: "Reason for the stop",
              value: "Bottle jam",
              remarkLabel: "Action",
              remark: "Jam cleared, guide rail adjusted",
              done: "Saved. The line is running.",
            })),
          },
        ),
      ],
    },
    {
      id: "pump",
      name: "A pump wears out quietly",
      icon: "apx",
      text: "Nothing trips, but the pump uses more power every day. The twin notices.",
      without: "Without a twin, the first sign is usually the breakdown.",
      products: ["apx", "omnichat", "digitallog", "ems"],
      backToNormal: setWear(0.06),
      tryIt: { label: "Wear the pump down yourself", room: "twin", open: () => PANELS.product("apx") },
      steps: [
        step(
          "pump",
          "The pump still runs",
          "This pump is running. No alarm, no trip. But inside, it is slowly wearing out.",
          "Pump",
          "factory",
          { onStart: setWear(0.4) },
        ),
        step(
          "twin",
          "The twin changes colour",
          "The digital twin knows what this pump should deliver. Actual performance drifts away from expected, and the twin changes colour.",
          "Digital twin",
          "apx",
          { onStart: setWear(0.85) },
        ),
        step(
          "twinDashboard",
          "The loss has a number",
          "The loss now has a number. You can see the extra power long before anything breaks.",
          "APX",
          "ems",
          {
            onStart: setWear(0.85),
            card: CARDS.compare(() => {
              const { actual, expected, actualPower, expectedPower } = PLANT.pump();
              return {
                title: "Pump P-101",
                icon: "apx",
                values: [
                  [actual.toFixed(0) + "%", `efficiency, expected ${expected}%`, true],
                  ["+" + (actualPower - expectedPower).toFixed(1), "kilowatts extra, all day", true],
                ],
                text: "Still running. No alarm from the machine itself.",
              };
            }),
          },
        ),
        step(
          "office",
          "One question is enough",
          "The manager asks OmniChat if the pump is healthy. The answer gives the numbers and suggests an inspection.",
          "OmniChat",
          "omnichat",
          { onStart: setWear(0.85), question: "Is pump P-101 healthy?" },
        ),
        step(
          "pump",
          "Checked and repaired",
          "The inspection goes on the operator's round, so the pump is repaired in a planned stop, not in the middle of the night.",
          "Repaired",
          "digitallog",
          {
            onStart: setWear(0.04),
            card: CARDS.form(() => ({
              id: "P-101",
              name: "Pump",
              question: "Bearing noise",
              value: "Unusual",
              bad: true,
              remarkLabel: "Action",
              remark: "Overhauled in planned stop",
              done: "Saved. Efficiency is back to normal.",
            })),
          },
        ),
      ],
    },
    {
      id: "air",
      name: "Compressed air leaks",
      icon: "ems",
      text: "Nobody hears it over the machines. The energy screen does.",
      without: "Without this, the leak is paid for on every electricity bill.",
      products: ["ems", "digitallog", "omniconnect", "omnichat"],
      backToNormal: setLeak(0),
      tryIt: { label: "Open energy monitoring", room: "factory", open: () => PANELS.product("ems") },
      steps: [
        step(
          "filler",
          "Everything looks normal",
          "The line is running and every lamp is green. But somewhere here, compressed air is leaking.",
          "Leak",
          "factory",
          {
            onStart: () => {
              setLine(true)();
              PLANT.setLeak(28);
            },
          },
        ),
        step(
          "energyScreen",
          "The energy screen notices",
          "The energy screen shows it. Compressed air uses more power than usual, although production is the same.",
          "Energy",
          "ems",
          {
            onStart: setLeak(28),
            card: CARDS.compare(() => ({
              title: "Compressed air",
              icon: "ems",
              values: [
                ["64", "kilowatts, usual load"],
                [String(64 + PLANT.leak), "kilowatts now", true],
              ],
              text: "Same bottles per minute. More power.",
            })),
          },
        ),
        step(
          "filler",
          "The operator finds it",
          "The operator gets a leak check on the tablet. He finds the hose at the filler and logs it.",
          "Digital Log",
          "digitallog",
          {
            onStart: setLeak(28, true),
            card: CARDS.form(() => ({
              id: "AC-01",
              name: "Air system",
              question: "Leak found?",
              value: "Yes",
              bad: true,
              remark: "Hose at the filler",
              by: "Line operator",
              time: PLANT.clock,
            })),
          },
        ),
        step(
          "cloud",
          "Two facts, one place",
          "OmniConnect holds both facts side by side: the extra power from the meter, and the leak from the operator.",
          "OmniConnect",
          "omniconnect",
          {
            onStart: setLeak(28, true),
            card: connectedReadings(() => [
              ["Energy analyser", "Compressed air, load", `${64 + PLANT.leak} kW`, true],
              ["PLC", "Filling line, speed", fillingSpeed()],
              ["Digital Log, typed by the line operator", "Leak found: hose at the filler", "Yes", true],
            ]),
          },
        ),
        step(
          "office",
          "OmniChat connects them",
          "So when the manager asks why compressed air uses more power, OmniChat can answer from both.",
          "OmniChat",
          "omnichat",
          { onStart: setLeak(28, true), question: "Why is compressed air using more power?" },
        ),
        step(
          "energyScreen",
          "Back to normal",
          "The hose is replaced, and the load goes back down. The screen proves that the repair worked.",
          "Fixed",
          "ems",
          { onStart: setLeak(0) },
        ),
      ],
    },
    {
      id: "fuel",
      name: "Fuel goes missing",
      icon: "fintechfuel",
      text: "600 litres leave a tank without a sale. The daily count finds it.",
      without: "Without a daily count, the gap shows up at month end, if at all.",
      products: ["fintechfuel"],
      backToNormal: () => {
        if (PLANT.fuel.isMissingFuel) {
          PLANT.fuel.startNewBooks();
        }
      },
      tryIt: { label: "Lose some fuel yourself", room: "fuel", open: () => PANELS.product("fintechfuel") },
      steps: [
        step(
          "tanks",
          "Under your feet",
          "Look down. There are three tanks under the glass, and the diesel level is falling with no car at the pump.",
          "Tank",
          "fintechfuel",
          { onStart: loseFuel },
        ),
        step(
          "fuelDashboard",
          "The books do not match",
          "Fintech Fuel compares the tank with the books. Opening stock, plus deliveries, minus sales. Today, they do not match.",
          "Fintech Fuel",
          "fintechfuel",
          { onStart: loseFuel },
        ),
        step(
          "office",
          "Head office asks",
          "Head office asks in plain words how much is missing. FuelChat, the assistant inside Fintech Fuel, gives the answer the same day.",
          "FuelChat",
          "omnichat",
          { onStart: loseFuel, question: "How much fuel is missing at Station 14?" },
        ),
        step(
          "fuelDashboard",
          "Checked and closed",
          "The station checks the tank and starts a new count. The loss was one day old, not one month.",
          "Closed",
          "digitallog",
          { onStart: () => PLANT.fuel.startNewBooks() },
        ),
      ],
    },
    {
      id: "audit",
      name: "An auditor asks for proof",
      icon: "stories",
      text: "Every check, every name, every time. Found in seconds.",
      without: "With paper, someone spends the day looking for files.",
      products: ["digitallog", "omnidocs", "omnichat"],
      backToNormal: () => (world.roundsPaused = false),
      tryIt: { label: "Open Digital Log", room: "diglog", open: () => PANELS.product("digitallog") },
      steps: [
        step(
          "supervisorWall",
          "Show me your checks",
          "An auditor asks to see the safety checks. With Digital Log, every round is already in one place.",
          "Auditor",
          "stories",
        ),
        step(
          "documents",
          "What does the rule say?",
          "The auditor asks for the rule itself. OmniDocs answers, and names the document and the section.",
          "OmniDocs",
          "omnidocs",
          {
            card: CARDS.documentAnswer(() => ({
              question: "How often is the fire station checked?",
              answer: "Once in every shift. The pressure must be between 10 and 18 bar.",
              source: "SOP-FX07, section 2",
              sections: ["1. Scope", "2. Frequency and limits", "3. Records"],
              foundLine: 1,
            })),
          },
        ),
        step(
          "office",
          "Was anything out of range?",
          "And was anything out of range? OmniChat checks the entries and answers in one line.",
          "OmniChat",
          "omnichat",
          { question: "What did the operators report today?" },
        ),
        step(
          "supervisorWall",
          "Audit finished",
          "Name, time, reading and remark, for every check. That is what ready for an audit looks like.",
          "Ready",
          "digitallog",
        ),
      ],
    },
  ];

  /* every step has a recording: report1, report2, ... */
  for (const story of STORIES) {
    story.steps.forEach((each, i) => (each.voiceKey = story.id + (i + 1)));
  }

  /* ---------- play, menu, what just happened ---------- */

  const backToNormal = (except) => STORIES.filter((story) => story !== except).forEach((story) => story.backToNormal());

  const playStory = (story, startAt = 0) => {
    backToNormal(story);
    VISIT.markSeen("scen:" + story.id);
    playTour(story.steps, { story, startAt, onFinish: () => recap(story) });
  };

  const stories = () =>
    panel.show(
      { icon: "warn", title: "What if?", subtitle: "Pick a problem and follow it through the plant" },
      element(
        "div",
        { class: "opts" },
        STORIES.map((story) => option(story.name, story.text, story.icon, () => playStory(story))),
      ),
      row(
        button("Videos", () => PANELS.videos()),
        button("Back to normal", () => {
          backToNormal();
          UI.toast("Everything is back to normal");
        }),
      ),
      note("Simulated plant. Each story takes about a minute."),
    );

  const recap = (story) => {
    const next = STORIES[(STORIES.indexOf(story) + 1) % STORIES.length];
    const { tryIt } = story;
    const withIcon = (tag, attributes, icon, ...children) => {
      const node = element(tag, attributes);
      node.innerHTML = iconSVG(icon);
      node.append(...children.filter(Boolean));
      return node;
    };
    panel.show(
      { icon: story.icon, title: story.name, subtitle: "What just happened" },
      element(
        "ol",
        { class: "path" },
        story.steps.map(({ icon, name, title }) =>
          withIcon("li", {}, icon, element("span", {}, element("b", {}, name), title)),
        ),
      ),
      paragraph(story.without),
      heading("The products behind it"),
      story.products.map((id) => {
        const { name } = GALLERY.products.find((product) => product.id === id);
        return withIcon(
          "div",
          { class: "prow" },
          id,
          element("b", {}, name),
          button("Demo", () => PANELS.product(id)),
          videoButton(id),
          ENQUIRY.likeProduct(id),
        );
      }),
      row(
        button("Next: " + next.name, () => playStory(next), "primary"),
        button(tryIt.label, () => {
          panel.close();
          goToRoom(tryIt.room);
          tryIt.open();
        }),
        button("Play again", () => playStory(story)),
        button("All stories", stories),
      ),
    );
  };

  return { STORIES, readingsCard, playStory, stories };
};
