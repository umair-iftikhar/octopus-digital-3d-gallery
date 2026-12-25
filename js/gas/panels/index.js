/**
 * Puts all panels of the gas field together. The 3D world and the menu open them as PANELS.station("wells") and so on.
 */
window.createFieldPanels = (app) => {
  const { videoOf, openVideo, videos } = createVideos(app);
  const helpers = { likeButton: ENQUIRY.likeGasTopic, videoOf, openVideo };

  ENQUIRY.showCountOn(document.querySelector("#g-list"));
  const showGreeting = () => {
    const { name, company } = ENQUIRY.visitor;
    const greeting = company ? `Welcome, ${name ? name + ", " : ""}${company}` : "";
    document.querySelector("#i-hello").textContent = greeting;
  };
  ENQUIRY.onChange(showGreeting);
  showGreeting();

  return {
    videos,
    ...createStationPanels(app, helpers),
    ...createChecklistPanels(app),
    ...createMenuPanels(app, helpers),
    ...createStoryPanels(app, helpers),
  };
};
