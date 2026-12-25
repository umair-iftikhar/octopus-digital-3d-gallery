/**
 * VISIT PANELS: my list, the passport with its quiz, and the report for the presenter.
 */
window.createVisitPanels = ({ world, panel }, { copyText }) => {
  const { element, paragraph, note, heading, row, button, choiceTile } = UI;

  /** What the visitor likes, the contact details and the buttons to send them. */
  const myList = () =>
    panel.show(
      { icon: "heart", title: "My list", subtitle: "Tap what you like, then send it to Umair" },
      ENQUIRY.form({
        gasTopics: ENQUIRY.GAS_TOPICS.filter(([id]) => ENQUIRY.gasTopics.includes(id)),
        subject: "Octopus Digital products: please contact me",
      }),
    );

  /* ---------- passport and quiz ---------- */

  const passport = () => {
    const stamps = VISIT.stamps();
    const done = stamps.filter(({ isDone }) => isDone).length;
    panel.show(
      { icon: "stories", title: "Your passport", subtitle: `${done} of ${stamps.length} stamps` },
      element(
        "div",
        { class: "stamps" },
        stamps.map(({ title, icon, isDone }) => {
          const stamp = element("span", { class: isDone ? "on" : "" });
          stamp.innerHTML = iconSVG(icon);
          stamp.append(title);
          return stamp;
        }),
      ),
      row(
        button("Take the quiz", () => askQuestion(0, 0), "primary"),
        button("My list", myList),
      ),
    );
  };

  /** The first answer is the right one; they are shown in random order. */
  const QUIZ = [
    ["Where did Octopus Digital come from?", ["A spin-off of Avanceon", "A bank", "A university project"]],
    ["What happens to OEE when the filler stops?", ["Availability falls", "Quality rises", "Nothing"]],
    ["Which product answers from your documents and names the section?", ["OmniDocs", "Fintech Fuel", "OmniOEE"]],
    [
      "What does Asset Performance X compare?",
      ["Actual with expected performance", "This year's price with last year's", "Two operators"],
    ],
    [
      "How does Fintech Fuel find a loss?",
      ["Books against measured tank stock", "By counting cars by hand", "By asking the driver"],
    ],
    ["What does Digital Log ask for when a reading is out of range?", ["A remark", "A new tablet", "Nothing"]],
  ];

  const askQuestion = (number, score) => {
    if (number === QUIZ.length) {
      showScore(score);
      return;
    }
    const [question, answers] = QUIZ[number];
    const [rightAnswer] = answers;
    const shuffled = [...answers].sort(() => Math.random() - 0.5);
    const message = element("p", { class: "msg", role: "status" });
    const nextRow = row();
    let isAnswered = false;
    const choose = (answer) => (event) => {
      if (isAnswered) {
        return;
      }
      isAnswered = true;
      const isRight = answer === rightAnswer;
      event.target.classList.add(isRight ? "right" : "wrong");
      message.textContent = isRight ? "Right." : `The answer is: ${rightAnswer}.`;
      nextRow.append(button("Next", () => askQuestion(number + 1, score + (isRight ? 1 : 0)), "primary"));
    };
    panel.show(
      { icon: "stories", title: "Question " + (number + 1), subtitle: "of " + QUIZ.length },
      heading(question),
      element(
        "div",
        { class: "opts" },
        shuffled.map((answer) => button(answer, choose(answer))),
      ),
      message,
      nextRow,
    );
  };

  const showScore = (score) =>
    panel.show(
      { icon: "stories", title: "Quiz finished", subtitle: `${score} of ${QUIZ.length} right` },
      paragraph(
        score === QUIZ.length
          ? "All correct. You could give the next tour."
          : "Walk back to the stands you missed and try again.",
      ),
      row(
        button("Try again", () => askQuestion(0, 0), "primary"),
        button("Passport", passport),
      ),
    );

  /* ---------- report for the presenter ---------- */

  const summary = () => {
    const { visitor, products, gasTopics } = ENQUIRY;
    const { company } = visitor;
    const lines = [
      "Octopus Digital gallery visit" + (company ? " for " + company : ""),
      new Date().toLocaleDateString("en-GB", { dateStyle: "long" }),
      "",
      "Products of interest:",
    ];
    for (const id of products) {
      const { name, line } = GALLERY.products.find((product) => product.id === id);
      lines.push(`- ${name}: ${line}. ${CONFIG.pages[id] || ""}`);
    }
    if (!products.length) {
      lines.push("- none selected yet");
    }
    if (gasTopics.length) {
      const chosen = ENQUIRY.GAS_TOPICS.filter(([id]) => gasTopics.includes(id));
      lines.push("", "From the gas field:", ...chosen.map(([, name]) => "- " + name));
    }
    if (visitor.name || visitor.email || visitor.phone) {
      lines.push("", "Contact:");
      if (visitor.name) {
        lines.push("- Name: " + visitor.name);
      }
      lines.push("- Email: " + (visitor.email || ""), "- Phone: " + (visitor.phone || ""));
    }
    if (VISIT.notes.trim()) {
      lines.push("", "Notes:", VISIT.notes.trim());
    }
    lines.push("", "Book a meeting: " + CONFIG.booking, "Email: " + CONFIG.email);
    return lines.join("\n");
  };

  const printSummary = () => {
    const lines = summary().split("\n").slice(1);
    document
      .querySelector("#print")
      .replaceChildren(
        element("h1", {}, "Octopus Digital gallery visit"),
        ...lines.map((line) => (line ? paragraph(line) : element("br"))),
      );
    window.print();
  };
  const emailSummary = () => {
    const subject = encodeURIComponent("Octopus Digital gallery visit");
    location.href = `mailto:?subject=${subject}&body=${encodeURIComponent(summary())}`;
  };
  const startFresh = () => {
    if (confirm("Clear the list, contact details, notes and passport on this computer?")) {
      VISIT.startFresh();
      report();
    }
  };

  /** Rooms with the most time first: [name, "2 min 10 s"]. */
  const timeSpent = () =>
    Object.entries(VISIT.secondsIn)
      .filter(([, seconds]) => seconds > 2)
      .sort((a, b) => b[1] - a[1])
      .map(([id, seconds]) => [world.rooms[id].name, `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`]);

  const report = () => {
    const preview = element("pre", { class: "sum" }, summary());
    const update = () => (preview.textContent = summary());
    const company = element("input", {
      type: "text",
      id: "mt-c",
      value: ENQUIRY.visitor.company || "",
      placeholder: "Company name",
    });
    company.oninput = () => {
      ENQUIRY.setDetail("company", company.value.trim());
      update();
    };
    const notes = element("textarea", {
      id: "mt-n",
      rows: 4,
      placeholder: "What matters to you? Which plant, which problem?",
    });
    notes.value = VISIT.notes;
    notes.oninput = () => {
      VISIT.setNotes(notes.value);
      update();
    };
    const products = GALLERY.products.map(({ id, name }) =>
      choiceTile(
        name,
        id,
        () => ENQUIRY.products.includes(id),
        () => {
          ENQUIRY.toggleProduct(id);
          update();
        },
      ),
    );
    const times = timeSpent();
    panel.show(
      { icon: "history", title: "Visit report", subtitle: "For the presenter" },
      heading("Company"),
      element("label", { for: "mt-c", class: "sr" }, "Company name"),
      company,
      heading("What interests you?"),
      element("div", { class: "tiles small" }, products),
      heading("Notes"),
      element("label", { for: "mt-n", class: "sr" }, "Notes"),
      notes,
      heading("Summary"),
      preview,
      row(
        button("Book a meeting", () => UI.openLink(CONFIG.booking), "primary"),
        button("Print or save as PDF", printSummary),
        button("Copy", () => copyText(summary())),
        button("Email", emailSummary),
      ),
      times.length > 0 && heading("Time spent"),
      times.map(([name, time]) => element("div", { class: "r" }, element("span", {}, name), element("b", {}, time))),
      row(button("Passport and quiz", passport), button("Start fresh for the next visitor", startFresh)),
      note("Everything stays on this computer. Nothing is sent anywhere."),
    );
  };

  return { myList, passport, report };
};
