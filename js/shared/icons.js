/**
 * ICONS: line icons of 24 x 24 points. Every icon is a list of SVG paths, so it can be shown in HTML (iconSVG) and drawn
 * on a canvas (iconDraw).
 */
window.ICONS = {
  orbit: ["M12 3l8 4.5v9L12 21l-8-4.5v-9z", "M12 12l8-4.5M12 12v9M12 12L4 7.5"],
  top: ["M4 4h16v16H4z", "M4 10h16M10 4v16"],
  walk: ["M13 2.7a1.8 1.8 0 1 0 .01 0", "M10 21l2-6 3 3v3M9 11l3-3 3 2 3 1M12 8l-1 5"],
  zoomIn: ["M10.5 4.5a6 6 0 1 0 .01 0", "M15 15l5 5M8 10.5h5M10.5 8v5"],
  zoomOut: ["M10.5 4.5a6 6 0 1 0 .01 0", "M15 15l5 5M8 10.5h5"],
  reset: ["M4 12a8 8 0 1 0 2.5-5.8", "M4 4v4h4"],
  tour: ["M6 21V4M6 5h11l-2.5 3.5L17 12H6"],
  rooms: ["M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z", "M12 7.6a2.4 2.4 0 1 0 .01 0"],
  full: ["M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"],
  omniconnect: ["M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6 9.6 4.2 4.2 0 0 0 7 18z"],
  omnioee: ["M4 17a8 8 0 1 1 16 0", "M12 17l4-5M4 17h2M18 17h2M12 9v1.5"],
  ems: ["M13 3L5 14h6l-1 7 8-11h-6z"],
  apx: ["M3 12h4l2.5-6 4 12 2.5-6H21"],
  digitallog: ["M8 5H6v15h12V5h-2M9 3.5h6v3H9z", "M9 13l2 2 4-4"],
  fintechfuel: ["M5 20V5h8v15M4 20h10M7.5 8.5h3", "M13 11h1.5a2 2 0 0 1 2 2v3a1.6 1.6 0 0 0 3.2 0V9l-3-3"],
  omnichat: ["M4 5h16v11h-8l-4 4v-4H4z", "M8 9h8M8 12h5"],
  omnidocs: ["M7 3h7l4 4v14H7z", "M14 3v4h4M10 12h5M10 15.5h5"],
  hall: ["M4 11l8-7 8 7v9H4z", "M10 20v-6h4v6"],
  history: ["M12 4a8 8 0 1 0 .01 0", "M12 8v4l3 2"],
  factory: ["M4 20V9l5 4V9l5 4V5h3l1.5 15z"],
  office: ["M4 8h16v11H4z", "M9 8V5h6v3M4 13h16"],
  leaders: ["M12 4a4 4 0 1 0 .01 0", "M5 20a7 7 0 0 1 14 0"],
};

/* more icons, and second names for the rooms of the gallery */
Object.assign(ICONS, {
  more: ["M6 10.6a1.4 1.4 0 1 0 .01 0M12 10.6a1.4 1.4 0 1 0 .01 0M18 10.6a1.4 1.4 0 1 0 .01 0"],
  send: ["M4 12l16-8-5 16-3.5-6.5z", "M11.5 13.5L20 4"],
  stories: ["M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z"],
  diglog: ICONS.digitallog,
  fuel: ICONS.fintechfuel,
  twin: ICONS.apx,
  library: ICONS.omnidocs,
  sites: ICONS.rooms,
  search: ["M10.5 4.5a6 6 0 1 0 .01 0", "M15 15l5 5"],
  gear: ["M4 7.5h8M18 7.5h2M4 16.5h3M13 16.5h7", "M15 5a2.5 2.5 0 1 0 .01 0M10 14a2.5 2.5 0 1 0 .01 0"],
  bolt: ICONS.ems,
  heart: ["M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"],
  play: ["M4 5h16v14H4z", "M10 9l5 3-5 3z"],
  mute: ["M4 9.5v5h3.5L12 19V5L7.5 9.5z", "M16 9.5l5 5M21 9.5l-5 5"],
  sound: ["M4 9.5v5h3.5L12 19V5L7.5 9.5z", "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"],
  moon: ["M19 14.5A8 8 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5z"],
  roi: ["M4 20h16", "M6 16l4-5 3 3 5-8", "M14.5 6H18v3.5"],
  camera: ["M4 8h3.5L9 5.5h6L16.5 8H20v11H4z", "M12 10a3.2 3.2 0 1 0 .01 0"],
  warn: ["M12 4l9 16H3z", "M12 10v4.5M12 17v.4"],
});

/** An icon as SVG text for innerHTML. */
window.iconSVG = (name) => {
  const paths = ICONS[name].map((path) => `<path d="${path}"/>`).join("");
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
};

/** Draws an icon on a canvas. */
window.iconDraw = (ctx, name, x, y, size, color) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = ctx.lineJoin = "round";
  ICONS[name].forEach((path) => ctx.stroke(new Path2D(path)));
  ctx.restore();
};
