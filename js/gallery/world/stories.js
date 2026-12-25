/** STORIES: published customer stories on the walls, and the meeting table where a visitor sends the list. */
ROOM_BUILDERS.stories = (kit) => {
  const { world, rooms, paints, add, box, block, clickArea, drawnTexture, picture, facing } = kit;
  const { floor, ceiling, lamp, wall, roomSign, plant, standingPerson } = kit;
  const { COLORS, font, fittingFont, wrappedText } = DRAW;
  const [EAST, WEST, SOUTH, NORTH] = [Math.PI / 2, -Math.PI / 2, 0, Math.PI];

  floor(rooms.stories.bounds, "#a98257", "oak");
  ceiling(rooms.stories.bounds, 5, GFX.paint("#e6e5e0", "tile"));
  for (const x of [-5, 0, 5]) {
    lamp(x, 5, 21, 0.2, 9);
  }
  const sideDoor = { from: 19, to: 22.2, top: 3.2 };
  wall("z", -10, 14, 32, 6, paints.white, paints.paleGreen, [sideDoor]);
  wall("z", 10, 14, 36, 5.5, paints.paleGreen, paints.white, [sideDoor]);
  wall("x", 28, -10, 10, 5, paints.paleGreen, paints.white, [{ from: 5.2, to: 8.4, top: 3.2 }]);
  roomSign("sites", 6.8, 3.65, 27.8, NORTH, COLORS.navy);
  roomSign("stories", 6.8, 3.65, 28.2, SOUTH, COLORS.navy);
  roomSign("stories", 0, 3.85, 13.8, NORTH, COLORS.navy);
  roomSign("hall", 0, 3.85, 14.2, SOUTH, COLORS.navy);
  roomSign("diglog", -9.8, 3.65, 20.6, EAST, COLORS.navy);
  roomSign("fuel", 9.8, 3.65, 20.6, WEST, COLORS.navy);
  roomSign("stories", -10.2, 3.65, 20.6, WEST, COLORS.navy);
  roomSign("stories", 10.2, 3.65, 20.6, EAST, COLORS.navy);

  /* ---------- customer stories ---------- */

  const drawStory =
    ({ product, figure, result, customer, text }) =>
    (ctx, width, height) => {
      const lineWidth = width - 60;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(0, 0, width, 240);
      iconDraw(ctx, product, width - 104, 26, 74, "#8fd0f5");
      ctx.fillStyle = "#fff";
      fittingFont(ctx, figure, lineWidth, 100, 900, "expanded");
      ctx.fillText(figure, 32, 150);
      ctx.font = font(30, 600);
      wrappedText(ctx, result, 32, 196, lineWidth, 34, 2);
      ctx.fillStyle = COLORS.ink;
      ctx.font = font(38, 750);
      const y = wrappedText(ctx, customer, 32, 306, lineWidth, 44);
      ctx.font = font(30, 450);
      ctx.fillStyle = "#26405a";
      wrappedText(ctx, text, 32, y + 8, lineWidth, 40);
    };

  /** Where the stories hang: [x, z, angle], in the order of GALLERY.stories. */
  const PLACES = [
    [-9.84, 16.4, EAST],
    [-9.84, 23.8, EAST],
    [-9.84, 26.5, EAST],
    [9.84, 16.4, WEST],
    [9.84, 23.8, WEST],
    [9.84, 26.5, WEST],
    [-8, 27.84, NORTH],
    [-5.3, 27.84, NORTH],
    [-5.6, 14.16, SOUTH],
    [5.6, 14.16, SOUTH],
  ];
  GALLERY.stories.slice(0, PLACES.length).forEach((story, i) => {
    const [x, z, angle] = PLACES[i];
    const { inFront, footprint } = facing(angle);
    const at = (distance) => {
      const [frontX, frontZ] = inFront(x, z, distance);
      return [frontX, 2.1, frontZ];
    };
    box(2.5, 3, 0.08, paints.dark, ...at(0.05)).rotation.y = angle;
    picture(2.38, 2.88, drawnTexture(640, 775, drawStory(story)), ...at(0.1), angle);
    const [sizeX, sizeZ] = footprint(2.5, 0.8);
    const area = clickArea("stories", "Read this story", () => PANELS.customerStory(i), ...at(0.3), sizeX, 3, sizeZ);
    area.userData.product = story.product;
  });

  /* ---------- meeting table ---------- */

  box(6.2, 3.2, 0.1, paints.black, 0, 2.4, 27.8);
  world.meetingTexture = drawnTexture(1280, 640, WALL_SCREENS.nextStep);
  picture(6, 3, world.meetingTexture, 0, 2.4, 27.73, Math.PI);
  clickArea("stories", "Choose products and send", () => PANELS.myList(), 0, 2.2, 27.3, 6, 3.2, 1);
  box(4.4, 0.09, 1.6, paints.wood, 0, 0.76, 24);
  for (const x of [-1.7, 1.7]) {
    box(0.12, 0.72, 1.2, paints.dark, x, 0.36, 24);
  }
  block(-2.3, 2.3, 23.1, 24.9);
  clickArea("stories", "My list", () => PANELS.myList(), 0, 1, 24, 4.4, 1.6, 2.4);
  for (const x of [-1.4, 0, 1.4]) {
    for (const side of [-1, 1]) {
      GFX.addChair(add, x, 24 + side * 1.25, side, paints.cloth, paints.darkSteel);
      const seatZ = 24 + side * 1.35;
      block(x - 0.27, x + 0.27, seatZ - 0.3, seatZ + 0.3);
    }
  }
  const guest = { sitting: true, skin: 1, shirt: "#e9eef2", longSleeves: true, angle: Math.PI };
  standingPerson("stories", -1.4, 25.25, guest);
  standingPerson("stories", 1.4, 22.75, {
    sitting: true,
    woman: true,
    hair: "bob",
    hairColor: "#3b2418",
    skin: 2,
    shirt: "#24324a",
    suit: true,
    longSleeves: true,
  });
  plant(-9.2, 14.9, 1.1);
  plant(9.2, 14.9, 1.1);
};
