/** HISTORY: the years from Avanceon to Octopus Digital along the walls, and how control technology changed. */
ROOM_BUILDERS.history = (kit) => {
  const { scene, paints, add, box, roundedBox, cylinder, sphere, block, clickArea, animations } = kit;
  const { drawnTexture, picture, words, shining, facing } = kit;
  const { COLORS, font, fittingFont, wrappedText } = DRAW;
  const { write, EXPANDED } = BOARD_PARTS;

  const ERA_COLORS = {
    avanceon: { board: COLORS.navy, year: "#fff", floorLine: "#5aa9dc" },
    birth: { board: "#f2b51d", year: COLORS.ink, floorLine: "#ffc24b" },
    octopus: { board: COLORS.blue, year: "#fff", floorLine: "#35c4ff" },
  };

  /* ---------- a board for every milestone ---------- */

  const drawMilestone =
    ({ year, era, title, text }) =>
    (ctx, width, height) => {
      const colors = ERA_COLORS[era];
      ctx.fillStyle = "#f4f8fa";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = colors.board;
      ctx.fillRect(0, 0, width, 250);
      ctx.fillStyle = colors.year;
      fittingFont(ctx, year, width - 70, year.length > 4 ? 142 : 176, 900, "expanded");
      ctx.fillText(year, 34, 190);
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(52, 700);
      const y = wrappedText(ctx, title, 36, 322, width - 72, 57);
      ctx.font = font(37, 450);
      ctx.fillStyle = "#26405a";
      wrappedText(ctx, text, 36, y + 8, width - 72, 46);
    };

  const hangMilestone = (milestone, x, z, angle) => {
    const { inFront, footprint } = facing(angle);
    const at = (distance) => {
      const [frontX, frontZ] = inFront(x, z, distance);
      return [frontX, 2.25, frontZ];
    };
    box(2.6, 3.22, 0.08, paints.dark, ...at(0.05)).rotation.y = angle;
    picture(2.48, 3.1, drawnTexture(640, 800, drawMilestone(milestone)), ...at(0.1), angle);
    const { year } = milestone;
    const open = () => PANELS.history(GALLERY.timeline.indexOf(milestone));
    const [sizeX, sizeZ] = footprint(2.6, 0.8);
    clickArea("history", "Read about " + (year === "Today" ? "today" : year), open, ...at(0.3), sizeX, 3.4, sizeZ);
  };
  const milestonesOf = (era) => GALLERY.timeline.filter((milestone) => milestone.era === era);
  milestonesOf("avanceon").forEach((milestone, i) => hangMilestone(milestone, -12.1 - i * 2.98, -8.84, 0));
  milestonesOf("birth").forEach((milestone, i) => hangMilestone(milestone, -37.84, -6.3 + i * 4.2, Math.PI / 2));
  milestonesOf("octopus").forEach((milestone, i) => hangMilestone(milestone, -36.1 + i * 2.98, 8.84, Math.PI));

  /* ---------- a line of light links the milestones ---------- */

  box(27.6, 0.06, 0.06, shining(ERA_COLORS.avanceon.floorLine), -24, 0.42, -8.8);
  box(0.06, 0.06, 17.6, shining(ERA_COLORS.birth.floorLine), -37.8, 0.42, 0);
  box(12.2, 0.06, 0.06, shining(ERA_COLORS.octopus.floorLine), -31.7, 0.42, 8.8);
  const title = (text, color, x, z, angle) => picture(10, 0.62, words(text, 92, color, 1600, 100), x, 4.4, z, angle);
  title("The Avanceon years", "#bfe0f5", -24, -8.82, 0);
  title("How Octopus was born", "#ffd985", -37.82, 0, Math.PI / 2);
  title("The Octopus years", "#a5e4ff", -31.5, 8.82, Math.PI);

  /* ---------- mural: from Avanceon to Octopus Digital ---------- */

  const STEPS = [
    ["2008", "After Market Support", "Avanceon's service business: maintaining automation systems for clients"],
    ["2017", "Avanceon Digital", "A separate company is formed to build a digital business"],
    ["2019", "Octopus Digital", "New name; the service business moves in from Avanceon"],
    ["2021", "Listed company", "Its own shareholders and stock symbol, with Avanceon as parent"],
  ];
  const STEP_COLORS = [COLORS.navy, "#f2b51d", COLORS.blue, COLORS.blue];
  const mural = drawnTexture(2016, 576, (ctx, width, height) => {
    ctx.fillStyle = "#06314a";
    ctx.fillRect(0, 0, width, height);
    write(ctx, "From Avanceon to Octopus Digital", 50, 86, 60, 800, "#fff", EXPANDED);
    STEPS.forEach(([year, name, text], i) => {
      const x = 50 + i * 495;
      ctx.fillStyle = STEP_COLORS[i];
      ctx.fillRect(x, 140, 430, 380);
      if (i < STEPS.length - 1) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(x + 444, 310);
        ctx.lineTo(x + 478, 330);
        ctx.lineTo(x + 444, 350);
        ctx.fill();
      }
      write(ctx, year, x + 28, 226, 72, 900, i === 1 ? COLORS.ink : "#fff", EXPANDED);
      ctx.font = font(37, 700);
      const y = wrappedText(ctx, name, x + 28, 288, 380, 42);
      ctx.font = font(30, 450);
      wrappedText(ctx, text, x + 28, y + 6, 376, 39);
    });
  });
  picture(12.6, 3.6, mural, -17.6, 2.3, 8.82, Math.PI);
  const yearOfBirth = GALLERY.timeline.findIndex(({ era }) => era === "birth");
  const openBirth = () => PANELS.history(yearOfBirth);
  clickArea("history", "How Octopus was born", openBirth, -17.6, 2.3, 8.5, 12.4, 3.4, 0.8);

  /* ---------- four plinths: how control changed ---------- */

  const plinth = (x, name, build) => {
    roundedBox(1.1, 0.9, 1.1, 0.025, paints.plinth, x, 0.45, 0);
    block(x - 0.55, x + 0.55, -0.55, 0.55);
    const model = new THREE.Group();
    model.position.set(x, 0.9, 0);
    scene.add(model);
    build(model);
    for (const side of [1, -1]) {
      const texture = words(name, 62, COLORS.ink, 512, 128);
      picture(1.05, 0.26, texture, x, 0.68, side * 0.556, side > 0 ? 0 : Math.PI);
    }
  };

  plinth(-17, "Relays", (model) => {
    box(0.8, 0.6, 0.08, paints.darkSteel, 0, 0.35, -0.1, model);
    for (let i = 0; i < 8; i++) {
      const [x, y] = [-0.29 + (i % 4) * 0.19, 0.23 + Math.floor(i / 4) * 0.25];
      box(0.13, 0.18, 0.12, i % 3 ? paints.black : paints.red, x, y, 0, model);
    }
  });
  plinth(-22, "PLC rack", (model) => {
    box(0.9, 0.44, 0.2, paints.darkSteel, 0, 0.28, 0, model);
    for (let card = 0; card < 6; card++) {
      box(0.12, 0.4, 0.05, card === 0 ? paints.blue : paints.steel, -0.36 + card * 0.145, 0.28, 0.12, model);
      for (let light = 0; light < 3; light++) {
        box(0.02, 0.02, 0.01, paints.glow, -0.38 + card * 0.145, 0.42 - light * 0.05, 0.15, model);
      }
    }
  });
  plinth(-27, "IoT gateway", (model) => {
    box(0.4, 0.32, 0.12, paints.dark, 0, 0.24, 0, model);
    for (const x of [-0.14, 0.14]) {
      cylinder(0.012, 0.012, 0.36, paints.black, x, 0.57, 0, model, 8);
    }
    for (let light = 0; light < 4; light++) {
      box(0.02, 0.02, 0.01, paints.glow, -0.12 + light * 0.08, 0.34, 0.065, model);
    }
  });
  plinth(-32, "Data and AI", (model) => {
    const core = add(new THREE.IcosahedronGeometry(0.27, 1), paints.blue, 0, 0.42, 0, model);
    core.userData.separate = true;
    const satellites = Array.from({ length: 9 }, () => {
      const satellite = sphere(0.028, paints.glow, 0, 0, 0, model);
      satellite.userData.separate = true;
      return satellite;
    });
    animations.push((time) => {
      core.rotation.y = time * 0.4;
      satellites.forEach((satellite, i) => {
        const angle = time * 0.5 + i * 0.7;
        const y = 0.42 + Math.sin(angle * 1.7 + i) * 0.2;
        satellite.position.set(Math.cos(angle) * 0.42, y, Math.sin(angle) * 0.42);
      });
    });
  });
};
