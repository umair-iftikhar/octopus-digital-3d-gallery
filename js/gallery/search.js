/**
 * SEARCH: finds rooms, products, machines, stories, people and settings by any part of their name.
 */
window.createSearch = ({ world, goToRoom, goToProduct, playTour, showWalking }) => {
  const { element } = UI;
  const box = document.querySelector("#find");
  const input = box.querySelector("#find-q");
  const list = box.querySelector("#find-l");
  const MAX_RESULTS = 9;

  /** Everything that can be found: { title, subtitle, icon, open }. */
  const entries = () => [
    ...Object.entries(world.rooms).map(([id, { name }]) => ({
      title: name,
      subtitle: "Room",
      icon: id,
      open: () => goToRoom(id),
    })),
    ...GALLERY.products.map(({ id, name, line }) => ({
      title: name,
      subtitle: line,
      icon: id,
      open: () => goToProduct(id),
    })),
    ...GALLERY.products.map(({ id, name }) => ({
      title: name + " real screens",
      subtitle: "Screenshots",
      icon: id,
      open: () => PANELS.screenshots(id),
    })),
    ...PLANT.machines.map(({ id, name }) => ({
      title: id + " " + name,
      subtitle: "Machine",
      icon: "factory",
      open: () => PANELS.machine(id),
    })),
    ...PLANT.rounds.map(({ id, name }) => ({
      title: id + " " + name,
      subtitle: "Checkpoint",
      icon: "digitallog",
      open: () => PANELS.checkpoint(id),
    })),
    ...GALLERY.stories.map(({ customer, figure }, i) => ({
      title: `${customer}, ${figure}`,
      subtitle: "Customer story",
      icon: "stories",
      open: () => PANELS.customerStory(i),
    })),
    ...GALLERY.timeline.map(({ year, title }, i) => ({
      title: `${year}: ${title}`,
      subtitle: "History",
      icon: "history",
      open: () => PANELS.history(i),
    })),
    ...Object.entries(GALLERY.leaders).map(([id, { name, role }]) => ({
      title: name,
      subtitle: role,
      icon: "leaders",
      open: () => PANELS.leader(id),
    })),
    ...PANELS.STORIES.map((story) => ({
      title: story.name,
      subtitle: "Scenario",
      icon: "warn",
      open: () => PANELS.playStory(story),
    })),
    ...GALLERY_TOURS.map(({ name, stops }) => ({
      title: "Tour for: " + name,
      subtitle: "Guided tour",
      icon: "tour",
      open: () => playTour(stops),
    })),
    { title: "What-if on the pump twin", subtitle: "Asset Performance X", icon: "apx", open: PANELS.twinWhatIf },
    { title: "My list", subtitle: "What you like, and how to send it", icon: "heart", open: PANELS.myList },
    { title: "Visit report and summary", subtitle: "For the presenter", icon: "stories", open: PANELS.report },
    { title: "Passport and quiz", subtitle: "Your visit", icon: "stories", open: PANELS.passport },
    { title: "Settings", subtitle: "Sound, quality, text size", icon: "gear", open: PANELS.settings },
  ];

  let results = [];
  let selected = 0;

  const update = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    results = entries()
      .filter(({ title, subtitle }) => {
        const text = `${title} ${subtitle}`.toLowerCase();
        return words.every((word) => text.includes(word));
      })
      .slice(0, MAX_RESULTS);
    selected = Math.min(selected, Math.max(0, results.length - 1));
    const buttons = results.map(({ title, subtitle, icon }, i) => {
      const node = element("button", {
        type: "button",
        role: "option",
        "aria-selected": String(i === selected),
        onclick: () => openResult(i),
      });
      node.innerHTML = iconSVG(icon);
      node.append(element("span", {}, title, element("small", {}, subtitle)));
      return node;
    });
    list.replaceChildren(...(buttons.length ? buttons : [UI.paragraph("Nothing found")]));
  };

  const openResult = (number) => {
    close();
    if (results[number]) {
      showWalking();
      results[number].open();
    }
  };

  const open = () => {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    box.hidden = false;
    input.value = "";
    selected = 0;
    update();
    setTimeout(() => input.focus(), 30);
  };
  const close = () => (box.hidden = true);

  input.addEventListener("input", () => {
    selected = 0;
    update();
  });
  input.addEventListener("keydown", (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      selected = (selected + step + results.length) % Math.max(1, results.length);
      update();
      event.preventDefault();
    } else if (event.key === "Enter") {
      openResult(selected);
      event.preventDefault();
    }
  });
  box.addEventListener("click", ({ target }) => {
    if (target === box) {
      close();
    }
  });

  return { open };
};
