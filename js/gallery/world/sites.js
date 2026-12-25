/** SITES: one large picture, like a door, for each kind of site. */
ROOM_BUILDERS.sites = (kit) => {
  const { rooms, paints, box, clickArea, drawnTexture, redraw, picture } = kit;
  const { floor, ceiling, lamp, wall, roomSign, plant, standingPerson } = kit;
  const { COLORS } = DRAW;
  const { write, EXPANDED } = BOARD_PARTS;
  const WALL_Z = 39.84;

  floor(rooms.sites.bounds, "#b4b2ab", "tile");
  ceiling(rooms.sites.bounds, 5, GFX.paint("#e6e5e0", "tile"));
  for (const x of [-5, 0, 5]) {
    lamp(x, 5, 34, 0.2, 8);
  }
  wall("z", -10, 32, 40, 5, paints.white, paints.paleGreen);
  wall("z", 10, 36, 40, 5, paints.paleGreen, paints.white);
  wall("x", 40, -10, 10, 5, paints.white, paints.white);

  const door = (site, x, width, { stripHeight, nameSize, nameY, textSize }) => {
    const { id, name, text, action } = site;
    const height = 3.6;
    const y = height / 2 + 0.12;
    box(width + 0.5, height + 0.5, 0.16, paints.deepBlue, x, y + 0.05, WALL_Z - 0.08).rotation.y = Math.PI;
    const image = new Image();
    const pixelHeight = Math.round((1200 * height) / width);
    const texture = drawnTexture(1200, pixelHeight, (ctx, canvasWidth, canvasHeight) => {
      ctx.fillStyle = "#cfe0ea";
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      if (image.width) {
        const scale = Math.max(canvasWidth / image.width, canvasHeight / image.height);
        const [w, h] = [image.width * scale, image.height * scale];
        ctx.drawImage(image, (canvasWidth - w) / 2, (canvasHeight - h) / 2, w, h);
      }
      const stripTop = canvasHeight - stripHeight;
      ctx.fillStyle = "rgba(6,74,112,.96)";
      ctx.fillRect(0, stripTop, canvasWidth, stripHeight);
      write(ctx, name, 44, stripTop + nameY, nameSize, 880, "#fff", EXPANDED);
      write(ctx, text, 46, canvasHeight - 34, textSize, 600, "#fff", { maxWidth: canvasWidth - 90 });
    });
    image.onload = () => redraw(texture);
    image.src = SITE_PICS[id];
    const board = picture(width, height, texture, x, y + 0.05, WALL_Z - 0.18, Math.PI);
    board.material.userData.minLight = 0.93;
    box(width + 0.5, 0.05, 1, paints.steel, x, 0.03, WALL_Z - 0.6);
    clickArea("sites", action, () => PANELS.site(id), x, y, WALL_Z - 0.5, width, height, 1);
  };
  const [gas, plantSite, fuel] = ["gas", "plant", "fuel"].map((id) => SITES.find((site) => site.id === id));
  const LARGE = { stripHeight: 170, nameSize: 74, nameY: 84, textSize: 36 };
  const SMALL = { stripHeight: 230, nameSize: 88, nameY: 98, textSize: 44 };
  door(gas, 0, 7.4, LARGE);
  door(plantSite, 6.9, 4.7, SMALL);
  door(fuel, -6.9, 4.7, SMALL);
  roomSign("sites", 0, 4.5, 39.8, Math.PI, COLORS.navy, "Choose a site");

  plant(-9.2, 28.9, 1.1);
  plant(9.2, 28.9, 1.1);
  const engineer = { skin: 0, helmet: "#ffffff", shirt: "#d2691e", tablet: true, angle: 2.3 };
  standingPerson("sites", -9.1, 35.6, engineer);
};
