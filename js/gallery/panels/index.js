/**
 * Puts all panels of the gallery together. The 3D world and the menu open them as PANELS.product("omnioee") and so on.
 */
window.createGalleryPanels = (app) => {
  const { panel, world } = app;
  const { element, button } = UI;

  /* ---------- helpers for all panels ---------- */

  const SIMULATION_NOTE =
    "Simulated plant. One second here is one factory minute. In a real plant, dashboards refresh in near real time.";

  /** Button that stops or starts the filling line; its text follows the line. */
  const lineButton = () => {
    const node = button("", () => PLANT.toggleLine(), "primary");
    panel.every(200, () => {
      node.textContent = PLANT.running ? "Stop the filling line" : "Start the filling line";
      node.classList.toggle("danger", PLANT.running);
    });
    return node;
  };

  const { videoOf, openVideo, videos } = createVideos(app);
  /** Button for the video of a product, or null when there is none. */
  const videoButton = (id) => {
    const video = videoOf(id);
    return video ? button("Video", () => openVideo(video), "", "play") : null;
  };

  const productLinks = (id) =>
    element(
      "div",
      { class: "row links" },
      ENQUIRY.likeProduct(id),
      (SHOTS[id] || []).length > 0 && button("Real screens", () => PANELS.screenshots(id)),
      CONFIG.apps[id] && button("Open the live app", () => window.open(CONFIG.apps[id], "_blank", "noopener")),
      videoButton(id),
    );

  const productOfMachine = (id) => {
    if (id === "P-101") {
      return "apx";
    }
    return ["CH-01", "AC-01", "BL-01"].includes(id) ? "ems" : "omnioee";
  };

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* a page opened as a file may not use the clipboard; the old way still works */
      const box = element("textarea");
      box.value = text;
      document.body.append(box);
      box.select();
      document.execCommand("copy");
      box.remove();
    }
    UI.toast("Summary copied");
  };

  const helpers = { SIMULATION_NOTE, lineButton, openVideo, videoButton, productLinks, productOfMachine, copyText };

  ENQUIRY.showCountOn(document.querySelector("#b-desk"));
  ENQUIRY.onChange(() => world.redraw(world.welcomeTexture));

  return {
    ...createProductPanels(app, helpers),
    ...createExhibitPanels(app, helpers),
    ...createRoundPanels(app),
    ...createStoryPanels(app, helpers),
    ...createVisitPanels(app, helpers),
    ...createMenuPanels(app),
    videos,
    playVideo: openVideo,
    videoOf,
    productOfMachine,
  };
};
