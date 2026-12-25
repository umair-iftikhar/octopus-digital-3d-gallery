/**
 * DRAW: colours, fonts and small charts for all pictures that are drawn with 2D canvas commands: the boards and screens
 * in the 3D places and the charts in the panels.
 */
window.DRAW = (() => {
  const COLORS = {
    ink: "#0c2138",
    grey: "#5b6f82",
    lightGrey: "#8A96A0",
    border: "#d5dfe7",
    pale: "#f0f5f8",
    paper: "#ffffff",
    blue: "#0A78B8",
    navy: "#064A70",
    cyan: "#1690C9",
    amber: "#C08A2E",
    red: "#B5523F",
    green: "#2E8B6A",
  };

  /** Font for ctx.font. stretch: "" or "expanded" for headlines. */
  const font = (pixels, weight = 500, stretch = "") =>
    `${weight} ${stretch} ${pixels}px Archivo, "Segoe UI", Arial, sans-serif`;

  /** Time of day from minutes, for example 865 -> "14:25". */
  const clockTime = (minutes) => {
    const ofDay = ((minutes % 1440) + 1440) % 1440;
    const twoDigits = (number) => String(Math.floor(number)).padStart(2, "0");
    return twoDigits(ofDay / 60) + ":" + twoDigits(ofDay % 60);
  };

  /**
   * Writes a text in lines that fit the width.
   * @returns {number} y of the line after the text
   */
  const wrappedText = (ctx, text, x, y, width, lineHeight, maxLines = 99) => {
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
      const longer = line ? line + " " + word : word;
      if (line && ctx.measureText(longer).width > width) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    lines.push(line);
    const shown = lines.slice(0, maxLines);
    shown.forEach((words, i) => ctx.fillText(words, x, y + i * lineHeight));
    return y + shown.length * lineHeight;
  };

  /**
   * Sets the largest font with which a text fits the width.
   * @returns {number} its size
   */
  const fittingFont = (ctx, text, maxWidth, largest, weight, stretch) => {
    let size = largest;
    ctx.font = font(size, weight, stretch);
    while (ctx.measureText(text).width > maxWidth) {
      size -= 4;
      ctx.font = font(size, weight, stretch);
    }
    return size;
  };

  /** Title bar of a dashboard. */
  const dashboardHeader = (ctx, width, title, subtitle) => {
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, 64);
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff";
    ctx.font = font(30, 700);
    ctx.fillText(title, 28, 34);
    ctx.textAlign = "right";
    ctx.fillStyle = "#c9dcf3";
    ctx.font = font(20, 500);
    ctx.fillText(subtitle, width - 28, 34);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  };

  /** Line chart. The last value gets a dot. */
  const trend = (ctx, x, y, width, height, values, low, high, color) => {
    const pointX = (i) => x + (width * i) / (values.length - 1);
    const pointY = (value) => y + height - ((Math.max(low, Math.min(high, value)) - low) / (high - low)) * height;
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const share of [0, 0.5, 1]) {
      ctx.moveTo(x, y + height * share);
      ctx.lineTo(x + width, y + height * share);
    }
    ctx.stroke();

    ctx.beginPath();
    values.forEach((value, i) => ctx.lineTo(pointX(i), pointY(value)));
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pointX(values.length - 1), pointY(values[values.length - 1]), 7, 0, 7);
    ctx.fill();
  };

  /** Bar chart. rows: [name, number, colour?]; `max` is the number with a bar of full length. */
  const bars = (ctx, x, y, width, rows, unit, max, rowHeight = 44, labelWidth = 190) => {
    ctx.textBaseline = "middle";
    rows.forEach(([name, value, color], i) => {
      const rowY = y + i * rowHeight;
      const length = ((width - labelWidth - 100) * value) / max;
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(20, 500);
      ctx.fillText(name, x, rowY + rowHeight * 0.42);
      ctx.fillStyle = color || COLORS.blue;
      ctx.fillRect(x + labelWidth, rowY + 6, Math.max(3, length), rowHeight - 18);
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(20, 700);
      ctx.fillText(value + " " + unit, x + labelWidth + length + 12, rowY + rowHeight * 0.42);
    });
    ctx.textBaseline = "alphabetic";
  };

  /** QR code of a text on a white square. */
  const qrCode = (ctx, text, x, y, size, margin = 2) => {
    const code = qrcode(0, "M");
    code.addData(text);
    code.make();
    const count = code.getModuleCount();
    const cell = size / (count + margin * 2);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = COLORS.ink;
    for (let row = 0; row < count; row++) {
      for (let column = 0; column < count; column++) {
        if (code.isDark(row, column)) {
          ctx.fillRect(x + (column + margin) * cell, y + (row + margin) * cell, cell + 0.6, cell + 0.6);
        }
      }
    }
  };

  return { COLORS, font, clockTime, wrappedText, fittingFont, dashboardHeader, trend, bars, qrCode };
})();
