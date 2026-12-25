/** LEADERSHIP: portraits of the Chairman and the CEO, vision, mission and the board of directors. */
ROOM_BUILDERS.leadership = (kit) => {
  const { world, paints, box, block, clickArea, drawnTexture, picture, plant, videoSign } = kit;
  const { COLORS, font, wrappedText } = DRAW;
  const { write, EXPANDED } = BOARD_PARTS;

  const statement = (title, text) =>
    drawnTexture(1280, 800, (ctx, width, height) => {
      ctx.fillStyle = COLORS.navy;
      ctx.fillRect(0, 0, width, height);
      write(ctx, title, 70, 170, 110, 900, "#fff", EXPANDED);
      ctx.font = font(58, 500);
      wrappedText(ctx, text, 72, 276, width - 150, 76);
      write(ctx, GALLERY.visionNote, 72, height - 50, 28, 500, "#bcd3f2");
    });
  box(5.4, 3.45, 0.1, paints.dark, -9.78, 2.35, -21).rotation.y = Math.PI / 2;
  picture(5.2, 3.25, statement("Vision", GALLERY.vision), -9.7, 2.35, -21, Math.PI / 2);
  picture(5.2, 3.25, statement("Mission", GALLERY.mission), 6.9, 2.35, -14.25, Math.PI);

  const board = drawnTexture(1280, 800, (ctx, width, height) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    write(ctx, "Board of directors", 60, 116, 76, 900, COLORS.navy, EXPANDED);
    GALLERY.board.forEach(([name, role], i) => {
      write(ctx, name, 62, 196 + i * 68, 38, 700, COLORS.ink);
      write(ctx, role, 680, 196 + i * 68, 34, 450, "#3c5570");
    });
    write(ctx, GALLERY.boardNote, 62, height - 34, 27, 500, COLORS.grey);
  });
  picture(5.2, 3.25, board, -6, 2.35, -14.25, Math.PI);

  /* ---------- portraits ---------- */

  /** The photo, or the initials as long as there is none. */
  const drawPortrait = (id) => (ctx, width, height) => {
    const photo = world.photoImages[id];
    if (photo) {
      const scale = Math.max(width / photo.width, height / photo.height);
      const [w, h] = [photo.width * scale, photo.height * scale];
      ctx.drawImage(photo, (width - w) / 2, (height - h) * 0.3, w, h);
      return;
    }
    const blue = ctx.createLinearGradient(0, 0, width, height);
    blue.addColorStop(0, "#064a70");
    blue.addColorStop(1, "#0a78bd");
    ctx.fillStyle = blue;
    ctx.fillRect(0, 0, width, height);
    const names = GALLERY.leaders[id].name.split(" ");
    const initials = names[0][0] + names[names.length - 1][0];
    write(ctx, initials, width / 2, height / 2 + 90, 300, 800, "#fff", { ...EXPANDED, align: "center" });
    write(ctx, "Press E to add a photo", width / 2, height - 70, 38, 500, "#fff", { align: "center" });
  };

  const portrait = (id, x) => {
    const { name, role, role2 } = GALLERY.leaders[id];
    box(2.7, 3.3, 0.1, paints.darkWood, x, 2.6, -27.8);
    world.portraits[id] = drawnTexture(768, 960, drawPortrait(id));
    picture(2.4, 3, world.portraits[id], x, 2.6, -27.73);
    const label = drawnTexture(1200, 240, (ctx, width) => {
      write(ctx, name, width / 2, 70, 70, 800, COLORS.ink, { align: "center" });
      write(ctx, role, width / 2, 138, 46, 500, COLORS.ink, { align: "center" });
      write(ctx, role2, width / 2, 196, 46, 500, COLORS.ink, { align: "center" });
    });
    picture(3.6, 0.72, label, x, 0.5, -27.82);
    clickArea("leaders", "About " + name, () => PANELS.leader(id), x, 2.2, -27.4, 2.8, 4, 1);
  };
  portrait("wain", -3.2);
  portrait("karamat", 3.2);

  plant(-9, -27, 1.3);
  plant(9, -27, 1.3);
  box(3, 0.14, 0.7, paints.wood, 0, 0.45, -21);
  box(0.1, 0.4, 0.6, paints.dark, -1.2, 0.2, -21);
  box(0.1, 0.4, 0.6, paints.dark, 1.2, 0.2, -21);
  block(-1.5, 1.5, -21.35, -20.65);
  videoSign("leaders", "about", 0, 2.6, -27.8, 0, 2);
};
