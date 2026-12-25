/**
 * CHECKLIST PANELS: the rounds that a visitor can fill in, as the crew does on a tablet.
 */
window.createChecklistPanels = ({ panel }) => {
  const { element, paragraph, note, heading, row, button, range, stat, option } = UI;

  /**
   * Opens a checklist. A reading out of range needs a remark before the round can be saved.
   * @param {string} id name in GAS.lists
   */
  const checklist = (id) => {
    const list = GAS.lists[id];
    const station = Object.values(GAS.stations).find((station2) => (station2.lists || []).includes(id));
    const answers = list.items.map((item) => (item.question && item.unit ? item.value : null));
    const remarks = {};
    const message = element("p", { class: "msg", role: "status" });
    const isBad = (index) => {
      const item = list.items[index];
      return item.unit ? answers[index] < item.low || answers[index] > item.high : answers[index] === false;
    };
    const rows = list.items.map((item, index) => {
      const box = element("div", { class: "ci" });
      const remarkBox = element("div");
      const update = () => {
        box.classList.toggle("bad", answers[index] !== null && isBad(index));
        remarkBox.replaceChildren(
          ...(answers[index] !== null && isBad(index)
            ? [
                element(
                  "div",
                  { class: "chips" },
                  ["Photo added", "Told the supervisor", "Needs repair"].map((remark) => {
                    const choice = button(remark, () => {
                      remarks[index] = remark;
                      update();
                    });
                    choice.setAttribute("aria-pressed", String(remarks[index] === remark));
                    return choice;
                  }),
                ),
              ]
            : []),
        );
      };
      if (item.unit) {
        const span = item.high - item.low || 10;
        const dec = span <= 10 && !Number.isInteger(item.value) ? 0.1 : span > 400 ? 10 : 1;
        box.append(
          range(
            item.question,
            +Math.max(item.low >= 0 ? 0 : -1000000000, item.low - span * 0.5).toFixed(1),
            +(item.high + span * 0.5).toFixed(1),
            dec,
            item.value,
            (value) => value + " " + item.unit,
            (value) => {
              answers[index] = value;
              update();
            },
          ),
          note("Normal: " + item.low + " to " + item.high + " " + item.unit),
        );
      } else {
        const choices = [
          button("Fine", () => {
            answers[index] = true;
            draw();
          }),
          button(item.problem, () => {
            answers[index] = false;
            draw();
          }),
        ];
        const draw = () => {
          choices[0].setAttribute("aria-pressed", String(answers[index] === true));
          choices[1].setAttribute("aria-pressed", String(answers[index] === false));
          update();
        };
        box.append(element("b", {}, item.question), element("div", { class: "yn" }, choices));
      }
      box.append(remarkBox);
      return box;
    });
    panel.show(
      { icon: "digitallog", title: list.title, subtitle: list.often + ", " + list.who },
      rows,
      message,
      row(
        button("Mark the rest as fine", () => {
          list.items.forEach((item, index) => {
            if (!item.unit && answers[index] === null) {
              rows[index].querySelector(".yn button").click();
            }
          });
        }),
        button(
          "Save the round",
          () => {
            const firstMissing = list.items.findIndex((item, index) => answers[index] === null);
            if (firstMissing >= 0) {
              message.textContent = "Answer first: " + list.items[firstMissing].question;
              rows[firstMissing].scrollIntoView({ block: "center", behavior: "smooth" });
              return;
            }
            const problems = list.items.map((item, index) => index).filter(isBad);
            const withoutRemark = problems.find((i) => !remarks[i]);
            if (withoutRemark != null) {
              message.textContent = "Add a remark for: " + list.items[withoutRemark].question;
              rows[withoutRemark].scrollIntoView({ block: "center", behavior: "smooth" });
              return;
            }
            panel.show(
              { icon: "digitallog", title: "Saved", subtitle: list.title + ", " + GAS.clock() },
              element(
                "div",
                { class: "stats" },
                stat(list.items.length, "points checked"),
                stat(problems.length, "out of range", problems.length ? "bad" : ""),
              ),
              problems.length
                ? [
                    heading("Sent to the supervisor"),
                    problems.map((problem) =>
                      element(
                        "div",
                        { class: "r" },
                        element("span", {}, list.items[problem].question),
                        element(
                          "b",
                          {},
                          (list.items[problem].unit
                            ? answers[problem] + " " + list.items[problem].unit
                            : list.items[problem].problem) +
                            ", " +
                            remarks[problem].toLowerCase(),
                        ),
                      ),
                    ),
                  ]
                : paragraph("Everything is within limits. The entry has your name, the time and the position."),
              paragraph("The same entry goes to OmniConnect, so it stands beside the readings from the instruments."),
              row(
                button("Walk on", () => panel.close(), "primary"),
                station
                  ? button("Back to " + station.title.toLowerCase(), () =>
                      PANELS.station(Object.keys(GAS.stations).find((k) => GAS.stations[k] === station)),
                    )
                  : null,
                button("All checklists", () => checklists()),
              ),
            );
          },
          "primary big",
        ),
      ),
    );
  };

  /** All checklists to choose from. */
  const checklists = () =>
    panel.show(
      { icon: "digitallog", title: "Checklists", subtitle: "Fill one in, as the crew does" },
      element(
        "div",
        { class: "opts" },
        Object.entries(GAS.lists).map(([id, list]) =>
          option(list.title, list.often + ", " + list.who, "digitallog", () => checklist(id)),
        ),
      ),
      note("These follow the kind of checklists used in gas fields, written again for this demo."),
    );
  return { checklist, checklists };
};
