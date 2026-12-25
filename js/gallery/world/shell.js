/** SHELL: floors, ceilings, lamps, walls and door signs of the hall, history, leadership, office and factory. */
ROOM_BUILDERS.shell = (kit) => {
  const { rooms, paints, box, picture, drawnTexture, floor, ceiling, overhead, lamp, wall, roomSign } = kit;
  const { paint } = GFX;
  const { COLORS } = DRAW;
  const { write, EXPANDED } = BOARD_PARTS;

  floor(rooms.hall.bounds, "#b9b7b0", "tile");
  floor(rooms.history.bounds, "#4a565e", "carpet");
  floor(rooms.leaders.bounds, "#b58a5b", "oak");
  floor(rooms.office.bounds, "#7a5436", "oak");
  floor(rooms.factory.bounds, "#8f9290", "concrete");
  ceiling(rooms.hall.bounds, 7, paint("#e6e5e0", "tile"));
  ceiling(rooms.history.bounds, 5, paint("#59646b"));
  ceiling(rooms.leaders.bounds, 5, paint("#e4e0d6"));
  ceiling(rooms.office.bounds, 3.6, paint("#e4e0d6", "tile"));
  ceiling(rooms.factory.bounds, 8, paint("#7b8387", "metal"));

  /* ---------- lamps ---------- */

  for (const z of [-10, -5, 5, 10]) {
    for (const x of [-6, 6]) {
      lamp(x, 7, z, 0.25, 3.6);
    }
  }
  for (let x = -34; x <= -14; x += 5) {
    lamp(x, 5, -6.4, 3, 0.12);
    lamp(x, 5, 6.4, 3, 0.12);
  }
  for (const x of [-6, 0, 6]) {
    lamp(x, 5, -21, 0.2, 8);
  }
  lamp(17, 3.6, -20, 4, 0.2);
  lamp(17, 3.6, -23, 4, 0.2);
  for (let x = 15; x <= 40; x += 6.2) {
    for (const z of [-8, 0, 8]) {
      lamp(x, 7.3, z, 2.6, 0.35);
      overhead(box(2.9, 0.12, 0.6, paints.darkSteel, x, 7.36, z));
    }
  }
  for (let x = 13; x < 44; x += 6.2) {
    overhead(box(0.25, 0.5, 28, paints.darkSteel, x, 7.7, 0));
  }

  /* ---------- walls ---------- */

  const { white, navy, paleGreen, officeWall, factoryWall, dark, deepBlue } = paints;
  const door = { from: -2, to: 2, top: 3.4 };
  const officeOpenings = [
    { from: 11, to: 13.4, top: 2.7 },
    { from: 15, to: 23, bottom: 0.9, top: 3.1 },
    { from: 37.2, to: 39.8, top: 2.8 },
  ];
  wall("z", -10, -14, 14, 7, navy, white, [door]);
  wall("z", 10, -14, 14, 8, white, factoryWall, [door]);
  wall("x", -14, -10, 10, 7, paleGreen, white, [door]);
  wall("x", -14, 10, 44, 8, officeWall, factoryWall, officeOpenings);
  wall("x", 14, -10, 10, 8, white, paleGreen, [door]);
  wall("x", 14, 10, 44, 8, factoryWall, white);
  wall("z", 44, -14, 14, 8, dark, white);
  wall("x", -9, -38, -10, 5, navy, navy);
  wall("x", 9, -38, -10, 5, navy, navy);
  wall("z", -38, -9, 9, 5, navy, deepBlue);
  wall("z", -10, -28, -14, 5, officeWall, paleGreen, [{ from: -17.4, to: -15, top: 2.7 }]);
  wall("x", -28, -10, 10, 5, white, paleGreen);
  wall("z", 10, -28, -14, 5, paleGreen, officeWall, [{ from: -21.4, to: -19, top: 2.7 }]);
  wall("x", -26, 10, 24, 3.6, white, officeWall);
  wall("z", 24, -26, -14, 4.6, officeWall, dark);
  box(8, 2.2, 0.04, paints.glass, 19, 2, -14);
  for (const x of [15, 19, 23]) {
    box(0.08, 2.2, 0.2, dark, x, 2, -14);
  }

  /* ---------- signs above the doors ---------- */

  const [EAST, WEST, SOUTH, NORTH] = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];
  roomSign("history", -9.8, 3.85, 0, EAST, COLORS.navy);
  roomSign("factory", 9.8, 3.85, 0, WEST, COLORS.navy);
  roomSign("hall", -10.2, 3.85, 0, WEST, "#fff");
  roomSign("hall", 10.2, 3.85, 0, EAST, COLORS.ink);
  roomSign("hall", 0, 3.85, -14.2, NORTH, COLORS.navy);
  roomSign("office", 12.2, 3.1, -13.8, SOUTH, COLORS.ink);
  roomSign("leaders", 0, 3.85, -13.8, SOUTH, COLORS.navy);
  roomSign("office", 9.8, 3.1, -20.2, WEST, COLORS.navy);
  roomSign("factory", 12.2, 3.1, -14.2, NORTH, COLORS.ink);
  roomSign("leaders", 10.2, 3.1, -20.2, EAST, COLORS.ink);

  /* ---------- large words in the hall ---------- */

  const slogan = (lines, x) => {
    const texture = drawnTexture(1400, 350, (ctx, width) =>
      lines.forEach((line, i) =>
        write(ctx, line, width / 2, 140 + i * 136, 116, 800, COLORS.navy, { ...EXPANDED, align: "center" }),
      ),
    );
    picture(7, 1.75, texture, x, 3.9, -13.82);
  };
  slogan(["We manage", "your data,"], -6.1);
  slogan(["so you can manage", "your business."], 6.1);

  const FIGURES = [
    ["1,500", "projects on 5 continents"],
    ["200+", "government and blue-chip customers"],
    ["15+", "industrial segments"],
  ];
  const introduction = drawnTexture(2048, 683, (ctx, width) => {
    const centred = { align: "center" };
    write(ctx, "Octopus Digital", width / 2, 230, 190, 900, COLORS.navy, { ...EXPANDED, ...centred });
    const spinOff = "A strategic spin-off of Avanceon, built for industrial data and AI";
    write(ctx, spinOff, width / 2, 322, 54, 500, COLORS.ink, centred);
    FIGURES.forEach(([figure, label], i) => {
      const x = (width * (i * 2 + 1)) / 6;
      write(ctx, figure, x, 510, 104, 800, COLORS.blue, centred);
      write(ctx, label, x, 566, 36, 500, COLORS.ink, centred);
    });
    const source = "Avanceon group figures from the Octopus Digital company profile";
    write(ctx, source, width / 2, 650, 28, 500, COLORS.grey, centred);
  });
  picture(10.2, 3.4, introduction, 0, 5.25, 13.82, Math.PI);
};
