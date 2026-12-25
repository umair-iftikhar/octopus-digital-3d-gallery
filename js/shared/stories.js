/**
 * STORIES: a story follows one event through every product it touches ("What if ...?").
 *
 * This file has the parts that both pages use: the pictures ("cards") that draw themselves while the voice speaks, and
 * the stage with the strip of steps at the top of the screen and the card at the side.
 */

/**
 * CARDS: pictures of 800 x 500 points. Every function returns a card: draw(ctx, seconds), where seconds is the time
 * since the step began, so parts can appear one after the other.
 * Data is given as a function where it can change while the card is shown.
 */
window.CARDS = (() => {
  const { COLORS, font } = DRAW;
  const WIDTH = 800;
  const HEIGHT = 500;

  const text = (ctx, words, x, y, size, weight, color, align = "left") => {
    ctx.font = font(size, weight);
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
    ctx.textAlign = "left";
  };

  const box = (ctx, color, x, y, width, height, radius = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fill();
  };

  /** White page with a title bar. */
  const header = (ctx, title, icon) => {
    box(ctx, "#fff", 0, 0, WIDTH, HEIGHT);
    box(ctx, COLORS.navy, 0, 0, WIDTH, 78);
    iconDraw(ctx, icon, 24, 19, 40, "#fff");
    text(ctx, title, 80, 51, 33, 750, "#fff");
  };

  /** Draws something that fades in; nothing while seconds is negative. */
  const fadeIn = (ctx, seconds, draw) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, seconds * 2.5));
    draw();
    ctx.restore();
  };

  /** The part of a text that is typed after some seconds. */
  const typed = (words, seconds, lettersPerSecond = 26) =>
    words.slice(0, Math.max(0, Math.floor(seconds * lettersPerSecond)));

  /**
   * Rows of readings.
   * @param {function(): Array} getRows rows are [small text, large text, value, is it bad?]
   */
  const table = (title, icon, getRows) => (ctx, seconds) => {
    header(ctx, title, icon);
    getRows().forEach(([source, name, value, isBad], i) =>
      fadeIn(ctx, seconds - 0.4 - i * 0.55, () => {
        const y = 96 + i * 78;
        box(ctx, isBad ? "#FBE9E5" : "#f0f5f8", 24, y, WIDTH - 48, 68);
        box(ctx, isBad ? COLORS.red : COLORS.blue, 24, y, 9, 68);
        text(ctx, source, 50, y + 28, 21, 600, COLORS.grey);
        text(ctx, name, 50, y + 57, 26, 650, COLORS.ink);
        text(ctx, value, WIDTH - 42, y + 46, 32, 800, isBad ? COLORS.red : COLORS.ink, "right");
      }),
    );
  };

  /** Like table(), with a colour per row: [name, detail, value, colour]. */
  const list = (title, icon, getRows) => (ctx, seconds) => {
    header(ctx, title, icon);
    getRows().forEach(([name, detail, value, color], i) =>
      fadeIn(ctx, seconds - 0.4 - i * 0.5, () => {
        const y = 96 + i * 78;
        box(ctx, "#f0f5f8", 24, y, WIDTH - 48, 68);
        box(ctx, color || COLORS.green, 24, y, 9, 68);
        text(ctx, name, 50, y + 30, 27, 700, COLORS.ink);
        text(ctx, detail, 50, y + 57, 22, 500, COLORS.grey);
        text(ctx, value, WIDTH - 42, y + 44, 30, 800, color || COLORS.ink, "right");
      }),
    );
  };

  /**
   * A form on the tablet that is filled in while one looks.
   * @param {function(): object} getEntry { id, name, question, value, bad, limits?, remarkLabel?, remark, done? } or
   *   instead of done: { by, time }
   */
  const form = (getEntry) => (ctx, seconds) => {
    const entry = getEntry();
    const field = (y, label, value, color, isActive) => {
      text(ctx, label, 36, y, 24, 500, COLORS.grey);
      ctx.strokeStyle = isActive ? COLORS.blue : COLORS.border;
      ctx.lineWidth = isActive ? 5 : 3;
      ctx.strokeRect(36, y + 14, 728, 66);
      text(ctx, value, 56, y + 59, 35, 700, color);
    };
    header(ctx, `Digital Log: ${entry.id} ${entry.name}`, "digitallog");
    field(
      120,
      entry.question,
      typed(entry.value, seconds - 0.6, 7),
      entry.bad ? COLORS.red : COLORS.ink,
      seconds < 2.2,
    );
    if (entry.limits) {
      fadeIn(ctx, seconds - 1.8, () => text(ctx, entry.limits, 36, 236, 25, 650, entry.bad ? COLORS.red : COLORS.grey));
    }
    if (seconds > 2.6) {
      field(286, entry.remarkLabel || "Remark", typed(entry.remark, seconds - 3, 20), COLORS.ink, seconds < 5);
    }
    fadeIn(ctx, seconds - 5.2, () => {
      box(ctx, COLORS.green, 36, 400, 728, 72);
      text(ctx, entry.done || `Saved by ${entry.by}, ${DRAW.clockTime(entry.time)}`, 60, 446, 29, 750, "#fff");
    });
  };

  /**
   * A message on a phone, and the answer to it.
   * @param {function(): {title: string, text: string, reply?: string}} getMessage
   */
  const phoneMessage = (getMessage) => (ctx, seconds) => {
    const { title, text: message, reply = "On my way" } = getMessage();
    box(ctx, "#dfe9ef", 0, 0, WIDTH, HEIGHT);
    box(ctx, COLORS.ink, 215, 18, 370, 560, 40);
    box(ctx, "#fff", 231, 34, 338, 560, 28);
    text(ctx, "Message from OmniConnect", 400, 82, 21, 600, COLORS.grey, "center");
    fadeIn(ctx, seconds - 0.8, () => {
      box(ctx, "#E1F0FA", 249, 108, 302, 214, 18);
      ctx.fillStyle = COLORS.red;
      ctx.font = font(26, 800);
      const y = DRAW.wrappedText(ctx, title, 269, 148, 264, 30, 2);
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(24, 500);
      DRAW.wrappedText(ctx, message, 269, y + 8, 264, 32, 4);
    });
    fadeIn(ctx, seconds - 3, () => {
      box(ctx, COLORS.navy, 300, 346, 251, 66, 18);
      text(ctx, reply, 322, 388, 25, 650, "#fff");
    });
  };

  const questionBubble = (ctx, question, x, seconds) => {
    box(ctx, COLORS.blue, x, 96, 776 - x, 62);
    text(ctx, typed(question, seconds - 0.3, 30), x + 20, 136, 27, 650, "#fff");
  };

  /**
   * OmniDocs: a question, the answer, and the section it comes from.
   * @param {function(): object} getAnswer { question, answer, source, sections, foundLine }
   */
  const documentAnswer = (getAnswer) => (ctx, seconds) => {
    const { question, answer, source, sections, foundLine } = getAnswer();
    header(ctx, "OmniDocs", "omnidocs");
    questionBubble(ctx, question, 150, seconds);
    sections.forEach((section, i) => {
      const isFound = i === foundLine && seconds > 2;
      const y = 290 + i * 66;
      box(ctx, isFound ? "#ffe08a" : "#f0f5f8", 24, y, WIDTH - 48, 58);
      text(ctx, section, 44, y + 38, 25, isFound ? 750 : 500, COLORS.ink);
    });
    if (seconds > 2.4) {
      box(ctx, "#f7fafc", 24, 170, WIDTH - 48, 106);
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(26, 600);
      DRAW.wrappedText(ctx, typed(answer, seconds - 2.4, 48), 44, 206, WIDTH - 96, 34, 2);
    }
    if (seconds > 5) {
      text(ctx, "Source: " + source, 44, 268, 22, 700, COLORS.blue);
    }
  };

  /** A question and its answer in OmniChat; for screens on which the wall in the 3D view is too small to read. */
  const chat = (question, answer) => (ctx, seconds) => {
    header(ctx, "OmniChat", "omnichat");
    questionBubble(ctx, question, 60, seconds);
    if (seconds > 2.2) {
      box(ctx, "#f0f5f8", 24, 180, WIDTH - 48, 300);
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(31, 550);
      DRAW.wrappedText(ctx, typed(answer, seconds - 2.2, 70), 48, 226, WIDTH - 100, 42, 6);
    }
  };

  /**
   * Two large figures side by side and what they mean.
   * @param {function(): object} getData { title, icon, values: [[figure, label, is it bad?], ...], text }
   */
  const compare = (getData) => (ctx, seconds) => {
    const { title, icon, values, text: meaning } = getData();
    header(ctx, title, icon);
    values.forEach(([figure, label, isBad], i) =>
      fadeIn(ctx, seconds - 0.4 - i * 0.9, () => {
        const x = 24 + i * 388;
        box(ctx, isBad ? "#FBE9E5" : "#f0f5f8", x, 100, 364, 240);
        ctx.fillStyle = isBad ? COLORS.red : COLORS.ink;
        ctx.font = font(78, 850, "expanded");
        ctx.fillText(figure, x + 24, 212);
        ctx.fillStyle = COLORS.grey;
        ctx.font = font(26, 600);
        DRAW.wrappedText(ctx, label, x + 24, 262, 320, 34);
      }),
    );
    fadeIn(ctx, seconds - 2.4, () => {
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(29, 650);
      DRAW.wrappedText(ctx, meaning, 28, 396, WIDTH - 56, 40, 2);
    });
  };

  return { table, list, form, phoneMessage, documentAnswer, chat, compare };
})();

/**
 * The stage of a story: the strip of steps, the card, and the question that the chat wall in the 3D view shows.
 */
window.StoryStage = class StoryStage {
  /** @param {function(string): string} answerTo gives the answer of OmniChat to a question */
  constructor(answerTo) {
    this.answerTo = answerTo;
    this.strip = document.querySelector("#chain");
    this.canvas = document.querySelector("#wcard");
    this.ctx = this.canvas.getContext("2d");
    this.card = null;
    /** What somebody asks on the chat wall now: { question, startedAt, name }, or null. */
    this.asked = null;
  }

  /** Shows a step. Without a story only the card is used. */
  show(step, stepNumber, story) {
    const isSmallScreen = innerWidth < 901;
    this.card = step.card || null;
    if (step.question && isSmallScreen) {
      this.card = CARDS.chat(step.question, this.answerTo(step.question));
    }
    this.canvas.hidden = !this.card;
    this.canvas.setAttribute("aria-label", step.title);
    this.asked = step.question ? { question: step.question, startedAt: performance.now(), name: step.name } : null;

    this.strip.hidden = !story;
    if (story) {
      this.strip.replaceChildren(
        ...story.steps.map(({ icon, name }, i) => {
          const state = i < stepNumber ? "done" : i === stepNumber ? "on" : "";
          const item = UI.element("li", { class: state, "aria-current": i === stepNumber ? "step" : "false" });
          item.innerHTML = `<i>${iconSVG(icon)}</i>`;
          item.append(UI.element("span", {}, name));
          return item;
        }),
      );
    }
  }

  draw(seconds) {
    if (this.card) {
      this.card(this.ctx, seconds);
    }
  }

  clear() {
    this.card = null;
    this.asked = null;
    this.canvas.hidden = true;
    this.strip.hidden = true;
  }
};
