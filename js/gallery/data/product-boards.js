/**
 * PRODUCT_BOARDS: the boards of the eight stands in the main hall. draw(product) gives a function that draws the board
 * of a product: a title bar, and below it a picture of what the product does.
 */
window.PRODUCT_BOARDS = (() => {
  const { COLORS, font, bars, wrappedText } = DRAW;
  const { EXPANDED, write, curve, line } = BOARD_PARTS;
  const ART_HEIGHT = 380;

  /** Every function draws on an area of `width` x ART_HEIGHT points. */
  const ART = {
    omniconnect(ctx, width) {
      const middle = ART_HEIGHT / 2;
      const source = (words, i, isLeft) => {
        const y = 60 + i * 66;
        const x = isLeft ? 30 : width - 210;
        const [cableStart, cableEnd] = isLeft ? [210, 390] : [width - 210, width - 390];
        const bend = isLeft ? 300 : width - 300;
        ctx.strokeStyle = "#7fb7da";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cableStart, y);
        ctx.bezierCurveTo(bend, y, bend, middle, cableEnd, middle);
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.fillRect(x, y - 23, 180, 46);
        write(ctx, words, x + 16, y + 1, 23, 600, COLORS.ink);
      };
      ctx.textBaseline = "middle";
      ["PLC", "SCADA", "Sensors", "Databases", "Digital Log"].forEach((words, i) => source(words, i, true));
      ["Dashboards", "Alarms", "Power BI", "APIs", "OmniChat"].forEach((words, i) => source(words, i, false));
      ctx.fillStyle = COLORS.blue;
      ctx.fillRect(380, middle - 86, width - 760, 172);
      write(ctx, "OmniConnect", width / 2, middle - 18, 34, 800, "#fff", { align: "center" });
      write(ctx, "context and KPIs", width / 2, middle + 24, 22, 500, "#fff", { align: "center" });
    },

    omnioee(ctx, width) {
      const { availability, performance, quality, oee } = PLANT.lineResult();
      const y = ART_HEIGHT / 2 - 26;
      [
        ["Availability", availability, COLORS.blue],
        ["Performance", performance, COLORS.blue],
        ["Quality", quality, COLORS.blue],
        ["OEE", oee, COLORS.navy],
      ].forEach(([name, share, color], i) => {
        const x = (width * (i * 2 + 1)) / 8;
        const ring = (ringColor, part) => {
          ctx.strokeStyle = ringColor;
          ctx.beginPath();
          ctx.arc(x, y, 84, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part);
          ctx.stroke();
        };
        ctx.lineWidth = 24;
        ring("#cfe0ea", 1);
        ring(color, share);
        write(ctx, Math.round(share * 100) + "%", x, y + 13, 38, 800, COLORS.ink, { align: "center" });
        write(ctx, name, x, ART_HEIGHT / 2 + 112, 25, 600, COLORS.ink, { align: "center" });
      });
    },

    ems(ctx, width) {
      bars(ctx, 60, 34, width - 100, PLANT.feeders(), "kW", 130, 62, 230);
    },

    apx(ctx, width) {
      const BEST_FLOW = 0.66;
      const [left, top, chartWidth, chartHeight] = [70, 30, width - 140, ART_HEIGHT - 100];
      const pointFor = (best) => (flow) => {
        const efficiency = Math.max(0, (1 - ((flow - BEST_FLOW) / BEST_FLOW) ** 2) * best);
        return [left + chartWidth * flow, top + chartHeight * (1 - efficiency)];
      };
      ctx.strokeStyle = "#c3d3de";
      ctx.lineWidth = 2;
      ctx.strokeRect(left, top, chartWidth, chartHeight);
      line(ctx, curve(pointFor(0.9), 0, 1, 50), COLORS.grey, 7, [16, 11]);
      line(ctx, curve(pointFor(0.72), 0, 1, 50), COLORS.blue, 7);
      const labelX = left + chartWidth * BEST_FLOW;
      write(ctx, "Expected", labelX - 60, top + chartHeight * 0.1 - 12, 26, 600, COLORS.grey);
      write(ctx, "Actual", labelX - 40, top + chartHeight * 0.28 + 44, 26, 600, COLORS.blue);
      write(ctx, "Pump efficiency against flow", left, ART_HEIGHT - 24, 26, 600, COLORS.ink);
    },

    digitallog(ctx, width) {
      const TICK = [
        [75, 34],
        [83, 42],
        [96, 25],
      ];
      [
        ["Suction pressure", "2.1 bar", true],
        ["Bearing noise", "Normal", true],
        ["Coupling guard", "In place", true],
        ["Seal leak", "Reported", false],
      ].forEach(([check, answer, isFine], i) => {
        const y = 22 + i * 82;
        ctx.fillStyle = "#fff";
        ctx.fillRect(50, y, width - 100, 68);
        ctx.fillStyle = isFine ? COLORS.green : COLORS.red;
        ctx.fillRect(68, y + 17, 34, 34);
        const stroke = (points) =>
          line(
            ctx,
            points.map(([x, pointY]) => [x, y + pointY]),
            "#fff",
            5,
          );
        if (isFine) {
          stroke(TICK);
        } else {
          stroke([
            [85, 23],
            [85, 37],
          ]);
          stroke([
            [85, 42],
            [85, 46],
          ]);
        }
        write(ctx, check, 126, y + 44, 28, 600, COLORS.ink);
        write(ctx, answer, width - 74, y + 44, 28, 500, COLORS.ink, { align: "right" });
      });
    },

    fintechfuel(ctx, width) {
      [
        ["Diesel", 0.62, "4.1 days"],
        ["Petrol", 0.38, "2.3 days"],
        ["High octane", 0.81, "9.6 days"],
      ].forEach(([fuel, level, days], i) => {
        const x = 80 + (i * (width - 120)) / 3;
        ctx.fillStyle = "#fff";
        ctx.fillRect(x, 24, 200, 230);
        ctx.fillStyle = level < 0.4 ? COLORS.amber : COLORS.blue;
        ctx.fillRect(x, 24 + 230 * (1 - level), 200, 230 * level);
        ctx.strokeStyle = COLORS.ink;
        ctx.lineWidth = 4;
        ctx.strokeRect(x, 24, 200, 230);
        write(ctx, fuel, x, 296, 28, 700, COLORS.ink);
        write(ctx, days + " of cover", x, 330, 24, 500, COLORS.ink);
      });
    },

    omnichat(ctx, width) {
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(width - 640, 24, 580, 76);
      write(ctx, "Why did we lose production today?", width - 612, 72, 28, 600, "#fff");
      ctx.fillStyle = "#fff";
      ctx.fillRect(60, 126, 660, 216);
      write(ctx, "Three stops cost 34 minutes.", 86, 170, 27, 500, COLORS.ink);
      const stops = [
        ["Capper jam", 14],
        ["Cleaning overrun", 11],
        ["Label change", 9],
      ];
      bars(ctx, 86, 190, 600, stops, "min", 16, 46, 200);
    },

    omnidocs(ctx, width) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(60, 20, 380, ART_HEIGHT - 40);
      for (let i = 0; i < 11; i++) {
        const isAnswer = i > 3 && i < 7;
        ctx.fillStyle = isAnswer ? "#ffd873" : COLORS.border;
        ctx.fillRect(90, 50 + i * 26, i % 4 === 3 ? 200 : 320, 14);
      }
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(30, 700);
      const answer = "Close the suction valve and lock it out before opening the pump.";
      wrappedText(ctx, answer, 490, 80, width - 540, 42);
      write(ctx, "Source: maintenance SOP, section 3", 490, 262, 26, 600, COLORS.blue);
    },
  };

  const draw =
    ({ id, name, line: explanation }) =>
    (ctx, width, height) => {
      ctx.fillStyle = "#eaf3f8";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(0, 0, width, 170);
      write(ctx, name, 40, 84, 72, 800, "#fff", EXPANDED);
      write(ctx, explanation, 42, 138, 33, 500, "#fff");
      iconDraw(ctx, id, width - 150, 30, 110, "#fff");
      ctx.save();
      ctx.translate(0, 200);
      ART[id](ctx, width);
      ctx.restore();
    };

  return { draw };
})();
