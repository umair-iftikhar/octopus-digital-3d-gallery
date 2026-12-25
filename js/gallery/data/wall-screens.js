/**
 * WALL_SCREENS: screens in the 3D rooms that depend on more than the plant: the chat in the office, the welcome board and
 * the screen at the meeting table. Each is a function (ctx, width, height).
 */
window.WALL_SCREENS = (() => {
  const { COLORS, font, wrappedText, fittingFont, bars, qrCode } = DRAW;
  const { EXPANDED, write, dot } = BOARD_PARTS;

  /** Shows the question of a tour, or else goes through the first example questions. */
  const chat = (ctx, width, height) => {
    const SECONDS_PER_QUESTION = 11;
    const asked = window.APP && APP.tours.stage.asked;
    const now = performance.now() / 1000;
    const example = OMNICHAT.questions[Math.floor(now / SECONDS_PER_QUESTION) % 4];
    const question = asked ? asked.question : example;
    const seconds = asked ? now - asked.startedAt / 1000 - 0.6 : now % SECONDS_PER_QUESTION;

    ctx.fillStyle = "#eaf3f8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 76);
    write(ctx, (asked && asked.name) || "OmniChat", 32, 53, 40, 800, "#fff", EXPANDED);
    ctx.font = font(38, 600);
    const questionWidth = ctx.measureText(question).width;
    const typedQuestion = question.slice(0, Math.max(0, Math.floor(seconds * 22)));
    ctx.fillStyle = COLORS.blue;
    ctx.fillRect(width - questionWidth - 90, 104, questionWidth + 56, 74);
    write(ctx, typedQuestion, width - questionWidth - 62, 154, 38, 600, "#fff");
    if (seconds <= 2.4) {
      return;
    }
    const { text, rows, unit } = OMNICHAT.answer(question);
    ctx.fillStyle = "#fff";
    ctx.fillRect(34, 206, width - 190, 360);
    ctx.fillStyle = COLORS.ink;
    ctx.font = font(33, 500);
    const typedAnswer = text.slice(0, Math.floor((seconds - 2.4) * 90));
    const y = wrappedText(ctx, typedAnswer, 62, 256, width - 260, 42);
    if (seconds > 4.6 && rows) {
      const largest = Math.max(...rows.map(([, value]) => value));
      bars(ctx, 62, y - 14, width - 300, rows.slice(0, 4), unit, largest * 1.05, 46, 230);
    }
  };

  /** Greets the company by name as soon as the visitor has typed it. */
  const welcome = (ctx, width, height) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 16);
    write(ctx, "Welcome", 60, 120, 44, 600, COLORS.grey);
    ctx.fillStyle = COLORS.navy;
    const title = ENQUIRY.visitor.company || "to the gallery";
    fittingFont(ctx, title, width - 120, 108, 900, "expanded");
    ctx.fillText(title, 60, 230);
    ctx.fillStyle = COLORS.ink;
    ctx.font = font(40, 500);
    const invitation = "Walk through a plant that runs on data. Stop a machine, lose some fuel, ask why.";
    wrappedText(ctx, invitation, 60, 320, 560, 54);
    qrCode(ctx, CONFIG.booking, width - 330, height - 400, 270);
    write(ctx, "Scan to book a meeting", width - 352, height - 84, 30, 600, COLORS.ink);
  };

  const nextStep = (ctx, width, height) => {
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, height);
    write(ctx, "Your next step", 60, 130, 78, 900, "#fff", EXPANDED);
    ["Choose what you like", "Send it to Umair", "Book a meeting"].forEach((step, i) => {
      const y = 226 + i * 92;
      dot(ctx, 90, y, 30, COLORS.cyan);
      write(ctx, i + 1, 90, y + 14, 38, 800, "#fff", { align: "center" });
      write(ctx, step, 144, y + 14, 38, 500, "#fff");
    });
    write(ctx, CONFIG.email, 60, height - 60, 32, 500, "#bcd9ee");
    qrCode(ctx, CONFIG.booking, width - 400, 170, 320);
    write(ctx, "Scan to book a meeting", width - 420, 545, 32, 600, "#fff");
  };

  return { chat, welcome, nextStep };
})();
