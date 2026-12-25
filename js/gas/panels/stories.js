/**
 * FIELD STORIES: "What if ...?" One problem in the gas field, followed from the first reading to the solution.
 */
window.createStoryPanels = ({ world, panel, playTour }, { likeButton }) => {
  const { element, paragraph, heading, row, button, option } = UI;

  /** One step: the station where it happens, the caption, and the short name and icon for the strip at the top. */
  const step = (station, title, text, name, icon, more = {}) => ({
    ...world.stationViews[station],
    title,
    text,
    name,
    icon,
    ...more,
  });

  /** Sets one of the simulated problems (see GAS.change) to a strength between 0 and 1. */
  const causing = (problem, strength) => () => GAS.change(problem, strength);

  const message = (title, text, reply) => CARDS.phoneMessage(() => ({ title, text, reply }));

  const STORIES = [
    {
      id: "glow",
      name: "Pressure drops at a well",
      icon: "fuel",
      text: "From the well to the alarm, the operator and the manager.",
      products: ["wells", "round", "chat", "wall"],
      without: "Without live data, this is found on the next visit to the well.",
      steps: [
        step(
          "wells",
          "W-07 is losing pressure",
          "One of twelve wells starts to lose pressure. Its tile turns red on the board, and the field total begins to fall.",
          "Well",
          "fuel",
          { onStart: causing("low", 1) },
        ),
        step(
          "ctrl",
          "The reading travels",
          "The reading leaves the site in one direction only. It passes two firewalls and an edge device on the way to OmniConnect.",
          "OmniConnect",
          "omniconnect",
          {
            onStart: causing("low", 1),
            card: message("W-07: pressure low", "Wellhead pressure is falling. Flow is down too."),
          },
        ),
        step(
          "round",
          "The operator checks",
          "The operator is sent to that well. The tablet shows the right checklist, and the choke valve turns out to be almost closed.",
          "Digital Log",
          "digitallog",
          {
            onStart: causing("low", 1),
            card: CARDS.table("Wellhead round, W-07", "digitallog", () => [
              ["Wellhead pressure", "below normal", "low", true],
              ["Choke valve", "Almost closed", "found", true],
              ["Valves and flanges", "No leak", "fine"],
              ["Photo and position", "saved", "yes"],
            ]),
          },
        ),
        step(
          "chat",
          "The manager asks",
          "At head office, the manager asks which well needs attention. OmniChat answers with the number and what is normal for that well.",
          "OmniChat",
          "omnichat",
          { onStart: causing("low", 1), question: GAS.questions[0] },
        ),
        step(
          "wall",
          "Back to normal",
          "The valve is set again and production recovers. The day's minimum, maximum and average go to the production database without any typing.",
          "Recovered",
          "office",
          { onStart: causing("low", 0) },
        ),
      ],
    },
    {
      id: "gfoam",
      name: "The amine starts to foam",
      icon: "factory",
      text: "A warning before the gas goes off specification.",
      products: ["amine", "pumps", "meter"],
      without: "Without a model, the first sign is often off-spec gas.",
      steps: [
        step(
          "amine",
          "Something changes in absorber B",
          "The gas still looks fine, but the temperature profile in absorber B is changing. The model compares it with normal operation, and the severity climbs.",
          "Absorber",
          "factory",
          { onStart: causing("foam", 0.6) },
        ),
        step(
          "amine",
          "Yellow, then red",
          "First a yellow alert, then a red one. The operator sees which readings are away from their expected value, not just an alarm bell.",
          "Alert",
          "warn",
          {
            onStart: causing("foam", 1),
            card: message("Absorber B: foaming risk", "Severity is high. Check antifoam and gas rate.", "Checking now"),
          },
        ),
        step(
          "hse",
          "The operator acts",
          "The operator doses antifoam, lowers the gas rate a little and logs both steps on the tablet. The next shift can read what was done.",
          "Digital Log",
          "digitallog",
          {
            onStart: causing("foam", 0.5),
            card: CARDS.table("Amine unit log", "digitallog", () => [
              ["Antifoam", "dosed", "done"],
              ["Gas rate", "reduced by 5%", "done"],
              ["Absorber level", "back in range", "fine"],
            ]),
          },
        ),
        step(
          "meter",
          "Sales gas stays on specification",
          "The foam goes down before it carries over. Sales gas stays on specification, and nobody has to call the customer.",
          "Sales gas",
          "digitallog",
          { onStart: causing("foam", 0) },
        ),
      ],
    },
    {
      id: "ghelm",
      name: "No helmet on the rig floor",
      icon: "warn",
      text: "A camera sees it and the right person hears about it.",
      products: ["cam", "rigdl", "hse"],
      without: "Without the camera, it depends on who happens to look.",
      steps: [
        step(
          "cam",
          "The camera sees it",
          "A crew member steps close to the rig without a helmet. The camera marks it at once.",
          "Camera",
          "camera",
          { onStart: causing("helmet", 1) },
        ),
        step(
          "rig",
          "Only the alert leaves the rig",
          "The video is processed on the rig and stays there. OmniConnect receives a short text alert, so it works with a small internet line too.",
          "OmniConnect",
          "omniconnect",
          {
            onStart: causing("helmet", 1),
            card: message("Rig floor: no helmet", "Camera 1. A picture is kept on site.", "Talking to the crew"),
          },
        ),
        step(
          "rigdl",
          "It becomes an action",
          "The HSE officer talks to the crew and logs a short safety talk. It is about safety, so the system does not recognise faces or name people.",
          "Digital Log",
          "digitallog",
          {
            onStart: causing("helmet", 0),
            card: CARDS.table("Safety talk", "digitallog", () => [
              ["Topic", "Helmet in the red zone", "done"],
              ["Crew present", "6", "noted"],
              ["Open actions", "none", "closed"],
            ]),
          },
        ),
      ],
    },
    {
      id: "gcity",
      name: "Low pressure in the city",
      icon: "rooms",
      text: "A region at the end of the line runs low.",
      products: ["net", "tbs", "chat"],
      without: "Without sensors, the first report is a phone call from a customer.",
      steps: [
        step(
          "net",
          "The Market region runs low",
          "It is a cold morning and everyone is cooking. Pressure in the Market region falls under the limit, and the sensors there report at once.",
          "Sensors",
          "rooms",
          { onStart: causing("city", 1) },
        ),
        step(
          "tbs",
          "Where does it come from?",
          "The border station that feeds this region shows low outlet pressure and a valve that is not open enough. The cabinet door is closed, so nobody has touched it.",
          "Station",
          "tour",
          { onStart: causing("city", 1) },
        ),
        step(
          "chat",
          "One question",
          "The duty engineer asks in plain words where the pressure is low, and gets the four lowest regions.",
          "OmniChat",
          "omnichat",
          { onStart: causing("city", 1), question: GAS.questions[4] },
        ),
        step(
          "net",
          "The region recovers",
          "The valve is opened and pressure returns. The record shows how long customers were affected, and why.",
          "Recovered",
          "rooms",
          { onStart: causing("city", 0) },
        ),
      ],
    },
  ];

  for (const story of STORIES) {
    story.steps.forEach((step, i) => (step.voiceKey = story.id + (i + 1)));
  }

  const play = (story) => {
    GAS.backToNormal();
    playTour(story.steps, { story, onFinish: () => recap(story) });
  };

  const stories = () =>
    panel.show(
      { icon: "warn", title: "What if?", subtitle: "Pick a problem and follow it" },
      element(
        "div",
        { class: "opts" },
        STORIES.map((story) => option(story.name, story.text, story.icon, () => play(story))),
      ),
      row(
        button("Back to normal", () => {
          GAS.backToNormal();
          UI.toast("Everything is back to normal");
        }),
      ),
    );

  const recap = (story) => {
    const next = STORIES[(STORIES.indexOf(story) + 1) % STORIES.length];
    panel.show(
      { icon: story.icon, title: story.name, subtitle: "What just happened" },
      element(
        "ol",
        { class: "path" },
        story.steps.map(({ icon, name, title }) => {
          const item = element("li");
          item.innerHTML = iconSVG(icon);
          item.append(element("span", {}, element("b", {}, name), title));
          return item;
        }),
      ),
      paragraph(story.without),
      heading("What was used"),
      story.products.map((id) =>
        element(
          "div",
          { class: "prow" },
          element("b", {}, GAS.stations[id].title),
          GAS.statusPill(GAS.stations[id].status),
          button("Open", () => PANELS.station(id)),
          likeButton(id),
        ),
      ),
      row(
        button("Next: " + next.name, () => play(next), "primary"),
        button("All stories", stories),
      ),
    );
  };

  return { STORIES, playStory: play, stories };
};
