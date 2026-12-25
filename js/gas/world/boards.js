/**
 * FIELD_BOARDS: what stands on the boards of the gas field. One function per station; each draws the readings of this
 * moment on 1024 x 576 points.
 */
window.FIELD_BOARDS = (() => {
  const { COLORS, dashboardHeader, trend, bars, wrappedText, font } = DRAW;
  const { EXPANDED, write, tile, dot, progress, line, curve, figures } = BOARD_PARTS;

  /** Beyond this strength a problem is visible on the boards; the same limit raises the alarm. */
  const isTrouble = (strength) => strength > 0.35;
  const salesGas = () => GAS.totalFlow() * 0.93;
  const BROWN_TEXT = "#7a5412";
  const PALE_AMBER = "#FBF1DF";

  /** Position in a grid of tiles. */
  const inGrid = (i, columns, stepX, stepY, left, top) => [
    left + (i % columns) * stepX,
    top + Math.floor(i / columns) * stepY,
  ];

  /* ---------- wells and pipeline ---------- */

  const wells = (ctx, width, height) => {
    dashboardHeader(ctx, width, "Wells now", "OmniConnect, " + GAS.clock());
    GAS.wells.forEach((well, i) => {
      const { pressure, temperature, flow, isLow } = GAS.well(well);
      const [x, y] = inGrid(i, 4, 248, 138, 24, 84);
      tile(ctx, x, y, 236, 126, { isBad: isLow, edge: isLow ? COLORS.red : COLORS.green });
      write(ctx, well.id, x + 22, y + 31, 22, 700, COLORS.grey);
      write(ctx, pressure.toLocaleString(), x + 20, y + 78, 42, 800, isLow ? COLORS.red : COLORS.ink, EXPANDED);
      write(ctx, `psig   ${temperature} °F   ${flow}`, x + 22, y + 110, 20, 500, COLORS.grey);
    });
    write(ctx, `Field total ${GAS.totalFlow().toFixed(1)} MMscfd`, 24, height - 24, 26, 700, COLORS.ink);
    const explanation = "last figure on each tile: flow in MMscfd";
    write(ctx, explanation, width - 24, height - 24, 20, 500, COLORS.grey, { align: "right" });
  };

  const round = (ctx, width) => {
    const isLow = isTrouble(GAS.low);
    dashboardHeader(ctx, width, "Rounds today", "Digital Log, " + GAS.clock());
    figures(
      ctx,
      [
        ["Done", 148, COLORS.green],
        ["In progress", 11, COLORS.blue],
        ["Overdue", isLow ? 4 : 3, COLORS.amber],
        ["Out of range", isLow ? 1 : 0, COLORS.red],
      ],
      { y: 88, step: 248, width: 232, height: 128, size: 64, figureY: 70, labelY: 108, labelSize: 23 },
    );
    const { red, green, amber } = COLORS;
    [
      ["Wellhead round, W-02", "Operator 1", "Within limits", green],
      ["Inhibitor injection, W-04", "Technician 2", "Within limits", green],
      ["Wellhead round, W-07", "Operator 3", isLow ? "Pressure low" : "Within limits", isLow ? red : green],
      ["Solar and battery, W-11", "Operator 1", "Due in 2 hours", amber],
    ].forEach(([task, by, result, color], i) => {
      const y = 236 + i * 80;
      const isBad = color === red;
      tile(ctx, 28, y, width - 56, 70, { isBad, edge: color, edgeWidth: 9 });
      write(ctx, task, 56, y + 31, 27, 700, COLORS.ink);
      write(ctx, by, 56, y + 58, 21, 500, COLORS.grey);
      write(ctx, result, width - 46, y + 43, 26, 700, isBad ? red : COLORS.ink, { align: "right" });
    });
  };

  const corr = (ctx, width) => {
    const LIMIT = -850;
    const ZERO_LINE = 330;
    const POTENTIALS = [-1010, -985, -960, -940, -905, -820, -880, -930, -965, -990, -1005, -1020];
    const barHeight = (potential) => (-potential - 700) * 0.62;
    dashboardHeader(ctx, width, "Corrosion control", "Digital Log, " + GAS.clock());
    write(ctx, "Pipe-to-soil potential along the line, mV. Limit: -850", 28, 108, 24, 700, COLORS.ink);
    const limitY = ZERO_LINE - barHeight(LIMIT);
    line(
      ctx,
      [
        [28, limitY],
        [width - 28, limitY],
      ],
      COLORS.red,
      3,
      [10, 7],
    );
    POTENTIALS.forEach((potential, i) => {
      const x = 40 + i * 80;
      ctx.fillStyle = potential > LIMIT ? COLORS.red : COLORS.blue;
      ctx.fillRect(x, ZERO_LINE - barHeight(potential), 52, barHeight(potential));
      write(ctx, "TP" + (i + 1), x + 8, ZERO_LINE + 24, 18, 600, COLORS.grey);
    });
    figures(
      ctx,
      [
        ["Test posts protected", "11 / 12", COLORS.green],
        ["Inhibitor visits on time", "96%", COLORS.green],
        ["Late or overdue", "2", COLORS.amber],
      ],
      { y: 390, step: 330, width: 312, height: 150, size: 60, figureY: 78, labelY: 122, labelSize: 24 },
    );
  };

  const patrol = (ctx, width) => {
    dashboardHeader(ctx, width, "Pipeline patrol", "Digital Log, " + GAS.clock());
    /* map: ground, a river bed, the pipe, reported points and the patrol itself */
    ctx.fillStyle = "#e9e2cf";
    ctx.fillRect(28, 88, width - 56, 300);
    ctx.strokeStyle = "#c9bd9b";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(28, 330);
    ctx.bezierCurveTo(300, 250, 600, 380, width - 28, 270);
    ctx.stroke();
    const route = curve((t) => [70 + t * 880, 300 - Math.sin(t * 4.2) * 90 - t * 60], 0, 1, 20);
    line(ctx, route, COLORS.amber, 8);
    const DIGGING = 11;
    for (const point of [3, 7, DIGGING, 15, 18]) {
      dot(ctx, ...route[point], 15, point === DIGGING ? COLORS.red : COLORS.green);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    dot(ctx, ...route[Math.floor(GAS.time / 3) % 21], 11, COLORS.blue);
    const [x, y] = route[DIGGING];
    ctx.fillStyle = "#fff";
    ctx.fillRect(x + 22, y - 84, 290, 62);
    write(ctx, "Digging near the pipe", x + 36, y - 58, 23, 750, COLORS.red);
    write(ctx, "photo and position saved", x + 36, y - 34, 19, 500, COLORS.grey);
    figures(
      ctx,
      [
        ["Kilometres this week", "42"],
        ["Points reported", "1"],
        ["Route markers to repair", "3"],
      ],
      { y: 406, step: 330, width: 312, height: 140, size: 58, figureY: 70, labelY: 114, labelSize: 23 },
    );
  };

  /* ---------- processing plant ---------- */

  const ctrl = (ctx, width, height) => {
    dashboardHeader(ctx, width, "The path of the data", "one way, out of the plant");
    const { ink, navy, grey } = COLORS;
    [
      ["Control system", "DCS, PLC, RTU"],
      ["Firewall", ""],
      ["OPC server", "reads only"],
      ["Edge device", "keeps data if offline"],
      ["Firewall", ""],
      ["OmniConnect", "cloud"],
    ].forEach(([name, explanation], i, steps) => {
      const [x, y] = inGrid(i, 3, 332, 230, 24, 100);
      const isFirewall = name === "Firewall";
      const isLast = i === steps.length - 1;
      tile(ctx, x, y, 290, 160, { color: isFirewall ? PALE_AMBER : isLast ? navy : COLORS.pale });
      const color = isLast ? "#fff" : isFirewall ? BROWN_TEXT : ink;
      write(ctx, `${i + 1}. ${name}`, x + 18, y + 66, 30, 780, color, { maxWidth: 256 });
      write(ctx, explanation, x + 18, y + 108, 24, 500, isLast ? "#cfe4f1" : grey, { maxWidth: 256 });
      if (i % 3 < 2) {
        const shift = (GAS.time % 2) * 8; /* the arrow moves with every reading */
        ctx.fillStyle = COLORS.blue;
        ctx.beginPath();
        ctx.moveTo(x + 296 + shift, y + 62);
        ctx.lineTo(x + 320 + shift, y + 80);
        ctx.lineTo(x + 296 + shift, y + 98);
        ctx.fill();
      }
    });
    write(ctx, "Nothing writes back to the control system.", 28, height - 22, 27, 700, ink);
  };

  const amine = (ctx, width) => {
    const risk = GAS.foamRisk;
    const [level, color] =
      risk >= 75 ? ["High", COLORS.red] : risk > 33 ? ["Medium", COLORS.amber] : ["Low", COLORS.green];
    dashboardHeader(ctx, width, "Absorber B, foaming", "near real time, " + GAS.clock());
    write(ctx, Math.round(risk), 26, 206, 120, 850, color, EXPANDED);
    write(ctx, level, 30, 250, 34, 750, color);
    write(ctx, "severity, 0 to 100", 30, 284, 22, 500, COLORS.grey);
    write(ctx, "Severity, last 90 minutes", 380, 108, 23, 700, COLORS.ink);
    trend(ctx, 380, 124, width - 410, 164, GAS.history.foamRisk, 0, 100, color);

    write(ctx, "Actual and expected", 28, 334, 23, 700, COLORS.ink);
    [
      ["Pressure drop, psi", 2.6 + risk * 0.05, 3, 9],
      ["Bottom temperature, °F", 168 - risk * 0.16, 167, 200],
      ["Absorber level, %", 52 + risk * 0.2, 52, 100],
      ["CO₂ removal, %", 95 - risk * 0.12, 95, 100],
    ].forEach(([name, actual, expected, fullScale], i) => {
      const y = 352 + i * 52;
      const isFarOff = Math.abs(actual - expected) / expected > 0.12;
      write(ctx, name, 28, y + 30, 22, 500, COLORS.ink);
      const share = Math.min(1, actual / fullScale);
      progress(ctx, 330, y + 8, 480, 30, share, isFarOff ? COLORS.red : COLORS.blue, "#dfe7ed");
      ctx.fillStyle = COLORS.ink;
      ctx.fillRect(330 + (480 * expected) / fullScale - 2, y + 2, 5, 42);
      write(ctx, `${actual.toFixed(1)}  (${expected})`, 826, y + 31, 24, 750, COLORS.ink);
    });
  };

  const pumps = (ctx, width) => {
    dashboardHeader(ctx, width, "Amine pumps", "Asset Performance X");
    ["A", "B", "C"].forEach((name, i) => {
      const wear = i ? 0.08 : GAS.wear;
      const isBad = isTrouble(wear);
      const daysToCleaning = [Math.max(4, Math.round(62 - wear * 58)), 148, 96][i];
      const isSoon = daysToCleaning < 20;
      const x = 24 + i * 332;
      tile(ctx, x, 88, 312, 456, { isBad });
      write(ctx, "Pump " + name, x + 20, 130, 30, 780, COLORS.ink);
      write(ctx, pumpEfficiency(wear) + "%", x + 18, 206, 66, 850, isBad ? COLORS.red : COLORS.ink, EXPANDED);
      write(ctx, "efficiency, design 78%", x + 20, 238, 21, 500, COLORS.grey);
      write(ctx, `Vibration ${(2.1 + wear * 5).toFixed(1)} mm/s`, x + 20, 292, 23, 700, COLORS.ink);
      write(ctx, `Extra power ${(wear * 21).toFixed(1)} kW`, x + 20, 330, 23, 700, COLORS.ink);
      const dirt = Math.min(1, 1 - daysToCleaning / 200);
      progress(ctx, x + 20, 372, 272, 24, dirt, isSoon ? COLORS.red : COLORS.blue, "#dfe7ed");
      write(ctx, "Strainer, clean in", x + 20, 434, 21, 500, COLORS.grey);
      write(ctx, daysToCleaning + " days", x + 20, 480, 40, 800, isSoon ? COLORS.red : COLORS.ink);
    });
  };
  const pumpEfficiency = (wear) => (78 - wear * 20).toFixed(1);

  const membrane = (ctx, width) => {
    const [left, bottom, chartWidth, chartHeight] = [70, 390, 880, 250];
    const top = bottom - chartHeight;
    const TODAY = 0.55;
    const pointX = (t) => left + chartWidth * t;
    const pointY = (removal) => bottom - ((removal - 40) / 50) * chartHeight;
    dashboardHeader(ctx, width, "Membrane trains", "forecast");
    write(ctx, "CO₂ removal, %", 28, 108, 24, 700, COLORS.ink);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, chartWidth, chartHeight);
    const replaceAt = curve((t) => [pointX(t), pointY(55)], 0, 1, 1);
    line(ctx, replaceAt, COLORS.red, 3, [10, 7]);
    write(ctx, "replace at 55", left + 12, pointY(55) + 24, 20, 650, COLORS.red);
    [
      [80, 0.5, COLORS.blue],
      [82, 0.28, COLORS.green],
      [79, 0.72, COLORS.amber],
      [83, 0.2, COLORS.navy],
    ].forEach(([start, ageing, color]) => {
      const pointAt = (t) => [pointX(t), pointY(start - ageing * 30 * t ** 1.7)];
      line(ctx, curve(pointAt, 0, TODAY, 20), color, 5);
      line(ctx, curve(pointAt, TODAY, 1, 20), color, 5, [9, 7]);
    });
    line(
      ctx,
      [
        [pointX(TODAY), top],
        [pointX(TODAY), bottom],
      ],
      COLORS.ink,
      2,
    );
    write(ctx, "today", pointX(TODAY) + 8, top + 24, 20, 500, COLORS.grey);
    [
      ["Train 1", "14 months"],
      ["Train 2", "over 2 years"],
      ["Train 3", "5 months", true],
      ["Train 4", "over 2 years"],
    ].forEach(([train, timeLeft, isSoon], i) => {
      const x = 28 + i * 246;
      tile(ctx, x, 424, 234, 122, { color: isSoon && PALE_AMBER });
      write(ctx, train, x + 16, 458, 22, 650, COLORS.grey);
      write(ctx, timeLeft, x + 16, 502, 32, 800, isSoon ? BROWN_TEXT : COLORS.ink);
      write(ctx, "until replacement", x + 16, 530, 19, 500, COLORS.grey);
    });
  };

  const teg = (ctx, width) => {
    const swing = Math.sin(GAS.time / 6);
    dashboardHeader(ctx, width, "Dehydration skid", "OmniConnect, " + GAS.clock());
    [
      ["Glycol flow", (8.4 + swing * 0.1).toFixed(1), "gpm"],
      ["Reboiler", Math.round(388 + swing * 1.5), "°F"],
      ["Filter pressure drop", (7.2 + swing * 0.2).toFixed(1), "psi"],
      ["Dry gas", salesGas().toFixed(1), "MMscfd"],
    ].forEach(([name, value, unit], i) => {
      const [x, y] = inGrid(i, 2, 494, 226, 28, 92);
      tile(ctx, x, y, 474, 206);
      write(ctx, name, x + 24, y + 46, 26, 650, COLORS.grey);
      write(ctx, value, x + 20, y + 140, 88, 850, COLORS.ink, EXPANDED);
      write(ctx, unit, x + 24, y + 182, 26, 600, COLORS.grey);
    });
  };

  const comp = (ctx, width) => {
    dashboardHeader(ctx, width, "Compressors and engines", "running hours");
    [
      ["Compressor 1", 7420, 8000],
      ["Compressor 2", 3110, 4000],
      ["Gas engine 1", 960, 1000],
      ["Gas engine 2", 240, 1000],
    ].forEach(([name, hours, serviceAt], i) => {
      const y = 92 + i * 114;
      const share = hours / serviceAt;
      tile(ctx, 28, y, width - 56, 102);
      write(ctx, name, 50, y + 42, 28, 750, COLORS.ink);
      write(ctx, serviceAt.toLocaleString("en-US") + " hour service", 50, y + 76, 22, 500, COLORS.grey);
      progress(ctx, 360, y + 36, 400, 28, share, share > 0.9 ? COLORS.amber : COLORS.blue);
      write(ctx, (serviceAt - hours).toLocaleString() + " h left", 790, y + 60, 28, 800, COLORS.ink);
    });
  };

  const meter = (ctx, width) => {
    const flow = salesGas();
    dashboardHeader(ctx, width, "Sales gas", "live calculation, " + GAS.clock());
    write(ctx, flow.toFixed(1), 26, 214, 130, 850, COLORS.ink, EXPANDED);
    write(ctx, "MMscfd now", 34, 262, 30, 650, COLORS.grey);
    write(ctx, "By customer, today", 520, 116, 24, 700, COLORS.ink);
    const customers = [
      ["Fertiliser 1", 41],
      ["Fertiliser 2", 34],
      ["Power", 25],
      ["City network", 18],
    ];
    bars(ctx, 520, 130, 490, customers, "MMscf", 45, 58, 150);
    [
      ["Run 1 of 3, flow", (flow / 3).toFixed(1) + " MMscfd"],
      ["Differential", (167 * (flow / 117.3) ** 2).toFixed(0) + " inH₂O"],
      ["Line pressure", "900 psia"],
      ["Temperature", "101 °F"],
    ].forEach(([name, value], i) => {
      const x = 28 + i * 246;
      tile(ctx, x, 400, 234, 140);
      write(ctx, name, x + 16, 440, 21, 600, COLORS.grey);
      write(ctx, value, x + 16, 494, 31, 800, COLORS.ink);
    });
  };

  const hse = (ctx, width) => {
    dashboardHeader(ctx, width, "Safety today", "Digital Log, " + GAS.clock());
    figures(
      ctx,
      [
        ["Open work permits", 14, COLORS.blue],
        ["Checks done", 62, COLORS.green],
        ["Overdue", 2, COLORS.amber],
        ["Actions open", 5, COLORS.ink],
      ],
      { y: 88, step: 248, width: 232, height: 136, size: 68, figureY: 74, labelY: 114 },
    );
    [
      ["Fire extinguishers and monitors"],
      ["H₂S and gas detectors"],
      ["Cranes, slings and harnesses", "2 overdue"],
      ["Vehicles, bowsers and ambulance"],
      ["Stack and fuel gas log"],
    ].forEach(([name, problem], i) => {
      const y = 246 + i * 62;
      tile(ctx, 28, y, width - 56, 54);
      dot(ctx, 58, y + 27, 11, problem ? COLORS.amber : COLORS.green);
      write(ctx, name, 88, y + 36, 26, 650, COLORS.ink);
      write(ctx, problem || "complete", width - 48, y + 35, 22, 500, COLORS.grey, { align: "right" });
    });
  };

  /* ---------- drilling rig ---------- */

  const rig = (ctx, width) => {
    const readings = GAS.rig();
    dashboardHeader(ctx, width, "Rig now", "OmniConnect, " + GAS.clock());
    [
      ["Depth", readings.depth.toLocaleString(), "m"],
      ["Hook load", readings.hookLoad, "klb"],
      ["Weight on bit", readings.weightOnBit, "klb"],
      ["Rotary speed", readings.rotarySpeed, "rpm"],
      ["Torque", readings.torque, "kft-lb"],
      ["Standpipe", readings.pumpPressure.toLocaleString(), "psi"],
      ["Pump rate", readings.pumpStrokes, "spm"],
      ["Pit volume", readings.pitVolume.toLocaleString(), "bbl"],
    ].forEach(([name, value, unit], i) => {
      const [x, y] = inGrid(i, 4, 248, 148, 24, 84);
      tile(ctx, x, y, 236, 136);
      write(ctx, name, x + 16, y + 34, 22, 650, COLORS.grey);
      write(ctx, value, x + 14, y + 88, 48, 850, COLORS.ink, EXPANDED);
      write(ctx, unit, x + 16, y + 118, 20, 500, COLORS.grey);
    });
    write(ctx, "Engines and drives", 28, 412, 23, 700, COLORS.ink);
    ["Engine 1", "Engine 2", "Engine 3", "Engine 4", "Drawworks", "Mud pump 1", "Mud pump 2", "Top drive"].forEach(
      (name, i) => {
        const [x, y] = inGrid(i, 4, 248, 62, 24, 428);
        tile(ctx, x, y, 236, 54);
        dot(ctx, x + 24, y + 27, 9, name === "Mud pump 2" ? COLORS.amber : COLORS.green);
        write(ctx, name, x + 44, y + 35, 22, 650, COLORS.ink);
      },
    );
  };

  const rigdl = (ctx, width) => {
    dashboardHeader(ctx, width, "Rig checklists", "Digital Log, " + GAS.clock());
    [
      ["Driller", 6, 6],
      ["Tool pusher", 4, 5],
      ["Electrician", 9, 9],
      ["Mechanic", 11, 12],
      ["HSE", 7, 8],
      ["Camp and vehicles", 12, 12],
    ].forEach(([who, done, all], i) => {
      const y = 92 + i * 76;
      tile(ctx, 28, y, width - 56, 66);
      write(ctx, who, 50, y + 42, 27, 700, COLORS.ink);
      progress(ctx, 330, y + 22, 430, 22, done / all, done < all ? COLORS.amber : COLORS.green);
      write(ctx, `${done} of ${all}`, 800, y + 42, 27, 800, COLORS.ink);
    });
  };

  /** A worker in a camera picture, in the frame that the camera software draws. */
  const workerInFrame = (ctx, x, y, hasHelmet) => {
    const color = hasHelmet ? "#39d28a" : "#ff3b2d";
    ctx.fillStyle = "#c8322b";
    ctx.fillRect(x - 20, y + 42, 40, 64);
    ctx.fillStyle = "#24384c";
    ctx.fillRect(x - 18, y + 106, 14, 56);
    ctx.fillRect(x + 4, y + 106, 14, 56);
    dot(ctx, x, y + 22, 16, "#b98563");
    ctx.fillStyle = hasHelmet ? "#fff" : "#1b1512"; /* helmet or hair */
    ctx.beginPath();
    ctx.arc(x, y + 18, 18, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.strokeRect(x - 34, y - 8, 68, 176);
    ctx.fillStyle = color;
    ctx.fillRect(x - 36, y - 36, hasHelmet ? 110 : 132, 30);
    const label = hasHelmet ? "Helmet, vest" : "No helmet";
    write(ctx, label, x - 30, y - 14, 19, 750, "#0d1319", { maxWidth: hasHelmet ? 100 : 124 });
  };

  const cam = (ctx, width) => {
    const isHelmetMissing = !!GAS.helmet;
    dashboardHeader(ctx, width, "Safety cameras", "processed on the rig");
    [
      { name: "Camera 1, rig floor", workers: [150, 310] },
      { name: "Camera 4, yard", workers: [130, 300] },
    ].forEach(({ name, workers }, i) => {
      const x = 24 + i * 494;
      const y = 84;
      ctx.fillStyle = "#5b6770";
      ctx.fillRect(x, y, 482, 330);
      ctx.fillStyle = "#7c8890";
      ctx.fillRect(x, y + 230, 482, 100);
      ctx.fillStyle = "#D9A520";
      ctx.fillRect(x + 30, y + 40, 18, 220);
      ctx.fillRect(x + 400, y + 20, 18, 240);
      write(ctx, name, x + 14, y + 318, 20, 650, "#fff");
      workers.forEach((workerX, j) => {
        const isWithoutHelmet = isHelmetMissing && i === 0 && j === 0;
        workerInFrame(ctx, x + workerX, y + 120, !isWithoutHelmet);
      });
    });
    const message = isHelmetMissing ? "Alert: no helmet on the rig floor. HSE has been told." : "No open alerts";
    ctx.fillStyle = isHelmetMissing ? COLORS.red : COLORS.green;
    ctx.fillRect(24, 430, width - 48, 60);
    write(ctx, message, 48, 470, 29, 750, "#fff");
    const remark = "Helmet, vest, gloves, fall and red zone. No faces are recognised.";
    write(ctx, remark, 28, 534, 22, 500, COLORS.grey);
  };

  /** Laptop beside the rig manuals. */
  const rigdoc = (ctx, width, height) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 44);
    write(ctx, "OmniDocs", 14, 31, 26, 750, "#fff");
    ctx.fillStyle = COLORS.blue;
    ctx.fillRect(120, 58, 190, 34);
    write(ctx, "Mud pump liner change?", 130, 80, 15, 650, "#fff");
    ctx.fillStyle = "#eef4f8";
    ctx.fillRect(12, 104, 270, 84);
    write(ctx, "Isolate, bleed off, then", 24, 130, 15, 550, COLORS.ink);
    write(ctx, "remove the liner clamp.", 24, 150, 15, 550, COLORS.ink);
    write(ctx, "Source: pump manual, page 42", 24, 176, 14, 700, COLORS.blue);
  };

  /* ---------- city ---------- */

  const net = (ctx, width, height) => {
    const LIMIT = 20;
    dashboardHeader(ctx, width, "Pressure by region", "OmniConnect, " + GAS.clock());
    GAS.regions.forEach((region, i) => {
      const pressure = GAS.region(i);
      const isBad = pressure < LIMIT;
      const [x, y] = inGrid(i, 4, 248, 114, 24, 84);
      tile(ctx, x, y, 236, 104, { isBad, edge: isBad ? COLORS.red : COLORS.green });
      write(ctx, region, x + 22, y + 34, 22, 650, COLORS.grey);
      write(ctx, pressure.toFixed(1), x + 20, y + 84, 44, 850, isBad ? COLORS.red : COLORS.ink, EXPANDED);
      write(ctx, "psig", x + 150, y + 82, 20, 500, COLORS.grey);
    });
    const rule = "Limit 20 psig. A sensor reports every hour, and at once when it crosses a limit.";
    write(ctx, rule, 26, height - 20, 22, 500, COLORS.grey);
  };

  const tbs = (ctx, width) => {
    const isLow = isTrouble(GAS.city);
    dashboardHeader(ctx, width, "Town border station", "OmniConnect, " + GAS.clock());
    [
      ["Pressure before", "412 psig"],
      ["Pressure after", isLow ? "96 psig" : "148 psig", isLow],
      ["Valve open", isLow ? "38 %" : "61 %", isLow],
      ["Flow", "17.8 MMscfd"],
      ["Battery", "26.1 V"],
      ["Cabinet door", "Closed"],
    ].forEach(([name, value, isBad], i) => {
      const [x, y] = inGrid(i, 3, 330, 160, 28, 92);
      tile(ctx, x, y, 312, 146, { isBad });
      write(ctx, name, x + 20, y + 42, 24, 650, COLORS.grey);
      write(ctx, value, x + 20, y + 102, 40, 820, isBad ? COLORS.red : COLORS.ink);
    });
    ctx.fillStyle = isLow ? COLORS.red : COLORS.green;
    ctx.fillRect(28, 430, width - 56, 70);
    const message = isLow ? "Alarm: pressure after the station is low" : "No tamper, no line break";
    write(ctx, message, 54, 475, 29, 750, "#fff");
  };

  /* ---------- head office ---------- */

  const wall = (ctx, width, height) => {
    const PALE_BLUE = "#bcd6e6";
    const LIGHT_RED = "#ff7a66";
    const PLACES = { wells: [90, 170], pad: [220, 130], rig: [130, 310], hub: [300, 250] };
    const { wells: wellsAt, pad, rig: rigAt, hub } = PLACES;
    const plantAt = [560, 230];
    const cityAt = [820, 190];
    ctx.fillStyle = "#0c2a3e";
    ctx.fillRect(0, 0, width, height);
    write(ctx, "The field now", 26, 52, 36, 820, "#fff", EXPANDED);

    line(ctx, [wellsAt, hub, plantAt, cityAt], "#2f7fae", 5);
    line(ctx, [rigAt, hub], "#2f7fae", 5);
    line(ctx, [pad, hub], "#2f7fae", 5);
    const place = ([x, y], name, value, isBad) => {
      dot(ctx, x, y, 11, isBad ? LIGHT_RED : "#35c4ff");
      write(ctx, name, x - 10, y + 42, 22, 750, "#fff");
      write(ctx, value, x - 10, y + 68, 20, 500, PALE_BLUE);
    };
    place(wellsAt, "Wells", "12 on line", isTrouble(GAS.low));
    place(pad, "", "");
    place(rigAt, "Rig", GAS.rig().depth.toLocaleString() + " m", GAS.helmet);
    place(plantAt, "Plant", "severity " + Math.round(GAS.foamRisk), GAS.foamRisk > 33);
    place(cityAt, "City", GAS.region(11) + " psig min", isTrouble(GAS.city));

    [
      ["Production", GAS.totalFlow().toFixed(1), "MMscfd"],
      ["Sales", salesGas().toFixed(1), "MMscfd"],
      ["Alarms", GAS.alarms.length, "open", GAS.alarms.length > 0],
      ["Checks", "96%", "on time"],
    ].forEach(([name, value, unit, isBad], i) => {
      const x = 26 + i * 248;
      tile(ctx, x, 400, 234, 150, { color: "#123c56" });
      write(ctx, name, x + 18, 436, 22, 650, PALE_BLUE);
      write(ctx, value, x + 16, 498, 56, 850, isBad ? LIGHT_RED : "#fff", EXPANDED);
      write(ctx, unit, x + 18, 530, 20, 500, PALE_BLUE);
    });
  };

  /** Shows the question of a tour, or else goes through the example questions. */
  const chat = (ctx, width, height) => {
    const asked = window.APP && APP.tours.stage.asked;
    const question = asked ? asked.question : GAS.questions[Math.floor(GAS.time / 12) % 4];
    const seconds = asked ? (performance.now() - asked.startedAt) / 1000 - 0.6 : GAS.time % 12;
    ctx.fillStyle = "#eaf3f8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 70);
    write(ctx, "OmniChat", 28, 48, 36, 820, "#fff", EXPANDED);

    ctx.font = font(32, 650);
    const questionWidth = ctx.measureText(question).width;
    const typedQuestion = seconds > 0 ? question.slice(0, Math.floor(seconds * 24)) : "";
    ctx.fillStyle = COLORS.blue;
    ctx.fillRect(width - questionWidth - 76, 92, questionWidth + 50, 64);
    write(ctx, typedQuestion, width - questionWidth - 52, 135, 32, 650, "#fff");
    if (seconds <= 2) {
      return;
    }
    const { text, rows, unit } = GAS.answer(question);
    ctx.fillStyle = "#fff";
    ctx.fillRect(26, 176, width - 140, 370);
    ctx.fillStyle = COLORS.ink;
    ctx.font = font(30, 550);
    const typedAnswer = text.slice(0, Math.floor((seconds - 2) * 80));
    const y = wrappedText(ctx, typedAnswer, 50, 222, width - 200, 40);
    if (seconds > 4 && rows) {
      const largest = Math.max(...rows.map(([, value]) => value));
      bars(ctx, 50, y - 8, width - 220, rows.slice(0, 3), unit, largest * 1.05, 48, 200);
    }
  };

  const fin = (ctx, width) => {
    const [left, bottom, chartWidth, chartHeight] = [60, 400, 900, 280];
    const top = bottom - chartHeight;
    const pointFor = (share) => (t) => [left + chartWidth * t, bottom - chartHeight * share(t)];
    dashboardHeader(ctx, width, "Field economics", "forecast, example figures");
    ctx.strokeStyle = COLORS.border;
    ctx.strokeRect(left, top, chartWidth, chartHeight);
    line(ctx, curve(pointFor((t) => 0.86 - 0.5 * t + 0.03 * Math.sin(t * 14))), COLORS.blue, 6);
    line(ctx, curve(pointFor((t) => 0.3 + 0.12 * t + 0.015 * Math.sin(t * 20))), COLORS.red, 6);
    ctx.fillStyle = "rgba(10,120,184,.08)";
    ctx.fillRect(left + chartWidth * 0.6, top, chartWidth * 0.4, chartHeight);
    write(ctx, "forecast", left + chartWidth * 0.62, top + 26, 20, 500, COLORS.grey);
    write(ctx, "Revenue", left + 20, bottom - chartHeight * 0.9, 23, 700, COLORS.blue);
    write(ctx, "Operating cost", left + 20, bottom - chartHeight * 0.34, 23, 700, COLORS.red);
    [
      ["Economic limit", "about 6 years"],
      ["Largest cost", "Compression"],
      ["Next review", "Quarter 2"],
    ].forEach(([name, value], i) => {
      const x = 28 + i * 330;
      tile(ctx, x, 430, 312, 112);
      write(ctx, name, x + 18, 466, 22, 600, COLORS.grey);
      write(ctx, value, x + 18, 512, 32, 800, COLORS.ink);
    });
  };

  const moc = (ctx, width, height) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    dashboardHeader(ctx, width, "Management of change", "requests");
    [
      ["MOC-118", "Replace relief valve on inlet separator", "Waiting for process review", COLORS.amber],
      ["MOC-117", "New sample point after membrane", "Approved", COLORS.green],
      ["MOC-116", "Change of glycol pump model", "Sent back with comments", COLORS.red],
      ["MOC-115", "Extra light at metering skid", "Closed", COLORS.green],
    ].forEach(([number, title, state, color], i) => {
      const y = 92 + i * 114;
      tile(ctx, 28, y, width - 56, 102, { edge: color, edgeWidth: 9 });
      write(ctx, number, 56, y + 36, 22, 700, COLORS.grey);
      write(ctx, title, 180, y + 38, 28, 700, COLORS.ink);
      write(ctx, state, 180, y + 78, 24, 700, color);
    });
  };

  /** What stands on the screens of the desks in the office. */
  const deskScreen = (ctx, width, height) => {
    ctx.fillStyle = "#eef4f8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 34);
    ctx.fillRect(0, 34, 70, height);
    write(ctx, "OmniConnect", 14, 24, 20, 800, "#fff", EXPANDED);
    ["126.0", "96%", "117.2", "0"].forEach((value, i) => {
      ctx.fillStyle = "#fff";
      ctx.fillRect(84 + i * 106, 46, 98, 58);
      write(ctx, value, 94 + i * 106, 84, 24, 800, COLORS.blue);
    });
    ctx.fillStyle = "#fff";
    ctx.fillRect(84, 114, 268, 168);
    ctx.fillRect(362, 114, 140, 168);
    const wave = (i) => [96 + i * 6.1, 212 - Math.sin(i * 0.34) * 24 - i * 0.9 + Math.sin(i * 1.7) * 7];
    line(ctx, curve(wave, 0, 40, 40), COLORS.blue, 4);
    [88, 70, 96, 44, 80].forEach((length, i) => {
      ctx.fillStyle = i === 3 ? COLORS.amber : COLORS.green;
      ctx.fillRect(374, 130 + i * 29, 16 + length, 16);
    });
  };

  return {
    ...{ wells, round, corr, patrol },
    ...{ ctrl, amine, pumps, membrane, teg, comp, meter, hse },
    ...{ rig, rigdl, cam, rigdoc },
    ...{ net, tbs },
    ...{ wall, chat, fin, moc, deskScreen },
    ...{ pumpEfficiency, salesGas, isTrouble },
  };
})();
