/**
 * BOARD_PARTS: what many of the drawn boards have in common. All functions get the canvas context first.
 */
window.BOARD_PARTS = (() => {
  const { COLORS, font } = DRAW;
  const PALE_RED = "#FBE9E5";

  /**
   * Writes words in one go.
   * @param {{align?: string, stretch?: string, maxWidth?: number}} options stretch: "expanded" for figures and titles
   */
  const write = (ctx, words, x, y, size, weight, color, { align = "left", stretch = "", maxWidth } = {}) => {
    ctx.fillStyle = color;
    ctx.font = font(size, weight, stretch);
    ctx.textAlign = align;
    ctx.fillText(words, x, y, maxWidth);
    ctx.textAlign = "left";
  };

  const EXPANDED = { stretch: "expanded" };

  /** Pale box; red when something is wrong. edge: colour of a strip at the left side. */
  const tile = (ctx, x, y, width, height, { isBad = false, edge, color, edgeWidth = 7 } = {}) => {
    ctx.fillStyle = color || (isBad ? PALE_RED : COLORS.pale);
    ctx.fillRect(x, y, width, height);
    if (edge) {
      ctx.fillStyle = edge;
      ctx.fillRect(x, y, edgeWidth, height);
    }
  };

  const dot = (ctx, x, y, radius, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 7);
    ctx.fill();
  };

  /** Bar on a grey track. share: 0 to 1. */
  const progress = (ctx, x, y, width, height, share, color, track = COLORS.border) => {
    ctx.fillStyle = track;
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width * share, height);
  };

  /** Line through points, or along a function of 0 to 1. */
  const line = (ctx, points, color, lineWidth, dash = []) => {
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.stroke();
    ctx.setLineDash([]);
  };

  /** Points of a curve between two values of t. */
  const curve = (pointAt, from = 0, to = 1, steps = 30) =>
    Array.from({ length: steps + 1 }, (_, i) => pointAt(from + ((to - from) * i) / steps));

  /** Row of boxes with a large figure and a label under it: [label, figure, colour of the figure]. */
  const figures = (ctx, entries, { y, step, width, height, size, figureY, labelY, labelSize = 22, x: left = 28 }) =>
    entries.forEach(([label, figure, color = COLORS.ink], i) => {
      const x = left + i * step;
      tile(ctx, x, y, width, height);
      write(ctx, figure, x + 18, y + figureY, size, 850, color, EXPANDED);
      write(ctx, label, x + 20, y + labelY, labelSize, 600, COLORS.grey, { maxWidth: width - 27 });
    });

  /** A sign: words as large as they fit, in the middle of a coloured board. */
  const sign = (words, background) => (ctx, width, height) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#fff";
    DRAW.fittingFont(ctx, words, width - 60, 108, 780, "expanded");
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(words, width / 2, height / 2 + 4);
  };

  return { EXPANDED, PALE_RED, write, tile, dot, progress, line, curve, figures, sign };
})();
