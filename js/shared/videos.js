/**
 * VIDEOS: the videos of js/config.js, for the panels of both pages.
 */
window.createVideos = ({ panel, releaseMouse }) => {
  /** The first video of a product or a topic. */
  const videoOf = (subject) => CONFIG.videoList.find(({ id, topic }) => id === subject || topic === subject);

  /** Opens a video at once; if the browser holds the new tab back, a link does it. */
  const openVideo = ({ url, title, length }) => {
    releaseMouse();
    if (!UI.openLink(url)) {
      const link = UI.element("a", { href: url, target: "_blank", rel: "noopener", class: "abtn" }, "Open the video");
      panel.show({ icon: "play", title: "Video", subtitle: length }, UI.paragraph(title), UI.row(link));
    }
  };

  /** Panel with all videos. */
  const videos = () =>
    panel.show(
      { icon: "play", title: "Videos", subtitle: "Open on YouTube, internet needed" },
      UI.element(
        "div",
        { class: "opts" },
        CONFIG.videoList.map((video) =>
          UI.option(video.title, video.length, video.id || "play", () => openVideo(video)),
        ),
      ),
    );

  return { videoOf, openVideo, videos };
};
