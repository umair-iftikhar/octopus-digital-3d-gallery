/**
 * DASHBOARDS: the screens of the gallery. Each is a function (ctx, width, height) that draws the plant as it is now, so
 * the same screen can hang on a wall of the 3D view and open in the panel.
 */
window.DASHBOARDS = (() => {
  const { COLORS, font, clockTime, dashboardHeader, trend, bars, wrappedText } = DRAW;

  const text = (ctx, words, x, y, size, weight, color, align = "left") => {
    ctx.fillStyle = color;
    ctx.font = font(size, weight);
    ctx.textAlign = align;
    ctx.fillText(words, x, y);
    ctx.textAlign = "left";
  };

  /** Very large figure with its unit and a line of explanation. */
  const mainFigure = (ctx, y, figure, unit, explanation) => {
    ctx.fillStyle = COLORS.ink;
    ctx.font = font(112, 800, "expanded");
    ctx.fillText(figure, 24, y);
    const { width } = ctx.measureText(figure);
    text(ctx, unit, 32 + width, y, 44, 700, COLORS.ink);
    text(ctx, explanation, 28, y + 34, 20, 500, COLORS.grey);
  };

  const status = (ctx, y, words, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(28, y - 15, 14, 14);
    text(ctx, words, 52, y, 22, 700, color);
  };

  const page = (ctx, width, height, title, subtitle) => {
    ctx.fillStyle = COLORS.paper;
    ctx.fillRect(0, 0, width, height);
    dashboardHeader(ctx, width, title, subtitle);
  };

  const oee = (ctx, width, height) => {
    const result = PLANT.lineResult();
    const middle = width * 0.47;
    page(ctx, width, height, "Filling line OEE", "Last 5 hours, " + clockTime(PLANT.clock));
    status(ctx, 101, PLANT.running ? "Running" : "Stopped", PLANT.running ? COLORS.green : COLORS.red);
    mainFigure(ctx, 218, (result.oee * 100).toFixed(1), "%", "OEE");

    [
      ["Availability", result.availability],
      ["Performance", result.performance],
      ["Quality", result.quality],
    ].forEach(([name, share], i) => {
      const y = 96 + i * 56;
      const fullLength = width - middle - 290;
      text(ctx, name, middle, y + 22, 22, 500, COLORS.ink);
      ctx.fillStyle = COLORS.border;
      ctx.fillRect(middle + 150, y + 6, fullLength, 20);
      ctx.fillStyle = COLORS.blue;
      ctx.fillRect(middle + 150, y + 6, fullLength * share, 20);
      text(ctx, (share * 100).toFixed(1) + "%", width - 124, y + 24, 22, 700, COLORS.ink);
    });

    text(ctx, "OEE trend", 28, 308, 22, 700, COLORS.ink);
    trend(ctx, 28, 330, width * 0.42, height - 366, PLANT.oeeHistory, 0.55, 0.95, COLORS.blue);
    text(ctx, "Where the time went", middle + 28, 308, 22, 700, COLORS.ink);
    const losses = PLANT.losses()
      .slice(0, 4)
      .map(([reason, minutes]) => [reason, minutes, reason === PLANT.lastStopReason ? COLORS.red : COLORS.blue]);
    const longest = Math.max(20, ...losses.map(([, minutes]) => minutes));
    bars(ctx, middle + 28, 322, width * 0.53 - 56, losses, "min", longest, Math.min(48, (height - 340) / 4));
  };

  const energy = (ctx, width, height) => {
    const middle = width * 0.46;
    page(ctx, width, height, "Plant energy", "Live load, " + clockTime(PLANT.clock));
    mainFigure(ctx, 196, String(PLANT.totalPower()), "kW", "Total electrical load");
    text(ctx, "Load trend", 28, 290, 22, 700, COLORS.ink);
    trend(ctx, 28, 312, width * 0.38, height - 350, PLANT.powerHistory, 240, 400, COLORS.blue);
    text(ctx, "Load by feeder", middle, 108, 22, 700, COLORS.ink);
    bars(ctx, middle, 126, width * 0.54 - 24, PLANT.feeders(), "kW", 130, Math.min(74, (height - 150) / 5));
  };

  const pump = (ctx, width, height) => {
    const { actual, expected, loss, actualPower, expectedPower } = PLANT.pump();
    const isBad = loss > 8;
    page(ctx, width, height, "Pump P-101, actual and expected", "Asset Performance X");
    mainFigure(ctx, 196, actual.toFixed(1), "%", `Actual efficiency (expected ${expected}%)`);
    status(ctx, 277, isBad ? "Below expected" : "Close to expected", isBad ? COLORS.red : COLORS.green);
    text(ctx, "Extra power used", 28, 330, 20, 500, COLORS.grey);
    text(ctx, (actualPower - expectedPower).toFixed(1) + " kW", 28, 386, 54, 800, COLORS.ink);

    /* efficiency against flow: an arch with its top at the best flow */
    const BEST_FLOW = 0.68;
    const x = width * 0.44;
    const y = 100;
    const chartWidth = width * 0.56 - 40;
    const chartHeight = height - 190;
    const pointY = (efficiency) => y + chartHeight - (chartHeight * Math.max(0, efficiency)) / 92;
    const curve = (best, color, dash) => {
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const flow = i / 40;
        ctx.lineTo(x + chartWidth * flow, pointY((1 - ((flow - BEST_FLOW) / BEST_FLOW) ** 2) * best));
      }
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.setLineDash([]);
    };
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, chartWidth, chartHeight);
    curve(expected, COLORS.grey, [12, 8]);
    curve(actual, COLORS.blue, []);
    ctx.fillStyle = isBad ? COLORS.red : COLORS.blue;
    ctx.beginPath();
    ctx.arc(x + chartWidth * BEST_FLOW, pointY(actual), 11, 0, 7);
    ctx.fill();
    text(ctx, "Efficiency against flow", x, y + chartHeight + 34, 20, 500, COLORS.grey);
    text(ctx, "Dashed: expected", x, y + chartHeight + 62, 20, 500, COLORS.grey);
    text(ctx, "Solid: actual", x + 190, y + chartHeight + 62, 20, 500, COLORS.blue);
  };

  const alarms = (ctx, width, height) => {
    ctx.fillStyle = COLORS.ink;
    ctx.fillRect(0, 0, width, height);
    text(ctx, "Alarms", 28, 56, 34, 700, "#fff");
    if (!PLANT.alarms.length) {
      ctx.fillStyle = "#a9bccd";
      ctx.font = font(26);
      const hint = "No alarms. Press the red stop button on the line to raise one.";
      wrappedText(ctx, hint, 28, 110, width - 56, 36);
    }
    ctx.textBaseline = "middle";
    PLANT.alarms.slice(0, 4).forEach((alarm, i) => {
      const y = 88 + i * 66;
      const time = alarm.cleared ? "Cleared " + clockTime(alarm.cleared) : clockTime(alarm.time);
      ctx.fillStyle = alarm.cleared ? "#1d3a57" : COLORS.red;
      ctx.fillRect(28, y, width - 56, 54);
      text(ctx, alarm.text, 44, y + 28, 24, 600, "#fff");
      text(ctx, time, width - 44, y + 28, 24, 600, "#fff", "right");
    });
    ctx.textBaseline = "alphabetic";
  };

  const rounds = (ctx, width, height) => {
    page(ctx, width, height, "Operator rounds today", "Digital Log, " + clockTime(PLANT.clock));
    [
      [PLANT.readingLog.length + 18, "entries today", COLORS.ink],
      [PLANT.rounds.filter(({ bad }) => bad).length, "out of range", COLORS.red],
      [PLANT.rounds.filter(PLANT.isOverdue).length, "overdue", COLORS.amber],
    ].forEach(([count, label, color], i) => {
      const x = 28 + i * width * 0.32;
      ctx.fillStyle = color;
      ctx.font = font(70, 800, "expanded");
      ctx.fillText(count, x, 148);
      text(ctx, label, x, 180, 22, 500, COLORS.grey);
    });
    const rowSpace = (height - 216) / 4;
    PLANT.rounds.forEach((round, i) => {
      const y = 206 + i * rowSpace;
      const rowHeight = rowSpace - 8;
      const isOverdue = PLANT.isOverdue(round);
      const details = [round.question, round.by, clockTime(round.time), isOverdue && "overdue"];
      ctx.fillStyle = COLORS.pale;
      ctx.fillRect(28, y, width - 56, rowHeight);
      ctx.fillStyle = round.bad ? COLORS.red : isOverdue ? COLORS.amber : COLORS.green;
      ctx.fillRect(28, y, 10, rowHeight);
      text(ctx, round.id + "  " + round.name, 54, y + rowHeight * 0.42, 26, 700, COLORS.ink);
      text(ctx, details.filter(Boolean).join(", "), 54, y + rowHeight * 0.8, 21, 500, COLORS.grey);
      const value = round.value + " " + round.unit;
      text(ctx, value, width - 48, y + rowHeight * 0.64, 38, 800, round.bad ? COLORS.red : COLORS.ink, "right");
    });
  };

  const fuel = (ctx, width, height) => {
    const { fuel: station } = PLANT;
    page(ctx, width, height, "Station 14, live stock", "Fintech Fuel, " + clockTime(PLANT.clock));
    station.tanks.forEach((tank, i) => {
      const x = 34 + (i * (width - 40)) / 3;
      const tankWidth = (width - 40) / 3 - 34;
      const tankHeight = height * 0.42;
      const level = tankHeight * (tank.litres / tank.capacity);
      const days = station.daysOfCover(tank);
      const bottom = 92 + tankHeight;
      ctx.fillStyle = "#edf3f7";
      ctx.fillRect(x, 92, tankWidth, tankHeight);
      ctx.fillStyle = days < 2 ? COLORS.red : COLORS.blue;
      ctx.fillRect(x, bottom - level, tankWidth, level);
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 92, tankWidth, tankHeight);
      text(ctx, tank.name, x, bottom + 38, 28, 700, COLORS.ink);
      text(ctx, Math.round(tank.litres).toLocaleString() + " litres", x, bottom + 68, 22, 500, COLORS.ink);
      text(ctx, days.toFixed(1) + " days of cover", x, bottom + 98, 22, 700, days < 2 ? COLORS.red : COLORS.grey);
    });
    const isMissing = station.isMissingFuel;
    const missing = Math.round(-station.compareWithBooks().difference).toLocaleString();
    const y = height - 78;
    ctx.fillStyle = isMissing ? COLORS.red : "#e7f3ee";
    ctx.fillRect(34, y, width - 68, 54);
    const message = isMissing ? missing + " litres missing against the books" : "Stock matches the books";
    text(ctx, message, 54, y + 35, 24, 700, isMissing ? "#fff" : COLORS.ink);
  };

  return { oee, energy, pump, alarms, rounds, fuel };
})();
