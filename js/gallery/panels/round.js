/**
 * ROUND PANELS: the visitor does an operator's round: scan a QR code, log the reading, and see where the entry goes.
 */
window.createRoundPanels = ({ world, panel, goToRoom }) => {
  const { element, paragraph, note, row, button, range } = UI;

  /** The visitor's own round: { done: [ids], startedAt }, or null. */
  let ownRound = null;

  /* ---------- list of checkpoints at the top of the screen ---------- */

  const progressBox = document.querySelector("#round");
  const showProgress = () => {
    progressBox.hidden = !ownRound;
    if (ownRound) {
      const { done } = ownRound;
      progressBox.replaceChildren(
        element("b", {}, `Your round: ${done.length} of ${PLANT.rounds.length}`),
        ...PLANT.rounds.map(({ id, name }) =>
          element("span", { class: done.includes(id) ? "ok" : "" }, id + " " + name),
        ),
        button("End the round", endRound),
      );
    }
  };
  const endRound = () => {
    ownRound = null;
    world.roundsPaused = false;
    showProgress();
  };

  const startRound = () => {
    ownRound = { done: [], startedAt: performance.now() };
    world.roundsPaused = true;
    panel.close();
    if (world.room !== "diglog") {
      goToRoom("diglog");
    }
    showProgress();
    UI.toast("Walk to a QR code with a ring on the floor and press E.", 6000);
  };

  const showRoundComplete = (seconds) =>
    panel.show(
      {
        title: "Round complete",
        subtitle: `${PLANT.rounds.length} checks in ${Math.floor(seconds / 60)} min ${seconds % 60} s, no paper`,
      },
      panel.liveCanvas(1024, 576, DASHBOARDS.rounds),
      row(
        button("Walk on", () => panel.close(), "primary"),
        ENQUIRY.likeProduct("digitallog"),
      ),
    );

  /** After saving: the next checkpoint, the end of the round, or the way of a bad reading through the products. */
  const continueAfter = (id, isOutOfRange) => {
    if (ownRound) {
      if (!ownRound.done.includes(id)) {
        ownRound.done.push(id);
      }
      if (ownRound.done.length === PLANT.rounds.length) {
        const seconds = Math.round((performance.now() - ownRound.startedAt) / 1000);
        endRound();
        showRoundComplete(seconds);
        return;
      }
      showProgress();
    } else if (isOutOfRange) {
      followEntry(id);
      return;
    }
    panel.close();
    UI.toast(id + " saved");
  };

  /* ---------- log one reading ---------- */

  const checkpoint = (id) => {
    const { name, question, unit, low, high } = PLANT.checkpoint(id);
    const span = high - low;
    const middle = Math.round((low + high) / 2);
    let value = middle;
    let remark = "";
    const isOutOfRange = () => value < low || value > high;

    const save = button(
      "Save",
      () => {
        PLANT.logReading(id, value, "You", remark);
        continueAfter(id, isOutOfRange());
      },
      "primary big",
    );
    const remarkBox = element("div", { class: "why" });
    const remarkButton = (text) => {
      const node = button(text, () => {
        remark = text;
        update();
      });
      node.setAttribute("aria-pressed", String(remark === text));
      return node;
    };
    /** A reading out of range needs a remark before it can be saved. */
    const update = () => {
      const remarks = ["Leak", "Too hot", "Noise", "Needs repair"].map(remarkButton);
      remarkBox.replaceChildren(
        ...(isOutOfRange()
          ? [element("b", {}, "Out of range. What did you see?"), element("div", { class: "chips" }, remarks)]
          : []),
      );
      save.disabled = isOutOfRange() && !remark;
    };
    const lowest = Math.floor(low - span * 0.4);
    const highest = unit === "%" ? 100 : Math.ceil(high + span * 0.4);
    const slider = range(
      question,
      lowest,
      highest,
      span > 20 ? 1 : 0.1,
      middle,
      (reading) => reading + " " + unit,
      (reading) => {
        value = reading;
        remark = "";
        update();
      },
    );
    VISIT.markSeen("demo:digitallog");
    update();
    panel.show(
      { icon: "digitallog", title: id, subtitle: name },
      slider,
      note(`Normal: ${low} to ${high} ${unit}`),
      remarkBox,
      save,
    );
  };

  /** Shows a bad reading in the other products right after it was saved. */
  const followEntry = (id) => {
    const { value, unit } = PLANT.checkpoint(id);
    const report = PANELS.STORIES[0];
    const startedAt = performance.now();
    const drawCard = (ctx) => PANELS.readingsCard(ctx, (performance.now() - startedAt) / 1000);
    panel.show(
      { icon: "omniconnect", title: "Your entry is already travelling", subtitle: `${id}, ${value} ${unit}` },
      panel.liveCanvas(800, 500, drawCard, 90),
      paragraph(OMNICHAT.answer("What did the operators report today?").text),
      row(
        button("Follow it through the plant", () => PANELS.playStory(report, 1), "primary"),
        button("Walk on", () => panel.close()),
      ),
      note("The top picture is OmniConnect. The sentence below it is what OmniChat now answers."),
    );
  };

  return { startRound, checkpoint };
};
