/** OFFICE: the manager at his desk, with OmniChat on the wall. */
ROOM_BUILDERS.office = (kit) => {
  const { world, scene, paints, box, roundedBox, cylinder, block, clickArea, animations } = kit;
  const { add, drawnTexture, picture, floorArea, person, plant, videoSign } = kit;
  const { COLORS } = DRAW;
  const [X, Z] = [17, -21.5];

  /* ---------- desk ---------- */

  box(3.2, 0.08, 1.3, paints.wood, X, 0.76, Z);
  box(0.08, 0.74, 1.2, paints.darkWood, X - 1.5, 0.37, Z);
  box(0.08, 0.74, 1.2, paints.darkWood, X + 1.5, 0.37, Z);
  box(3, 0.5, 0.05, paints.darkWood, X, 0.48, Z + 0.55);
  block(X - 1.6, X + 1.6, Z - 0.9, Z + 0.65);
  block(X - 0.4, X + 0.4, Z - 1.7, Z - 0.8);
  const laptop = new THREE.Group();
  laptop.position.set(X, 0.8, Z - 0.05);
  scene.add(laptop);
  box(0.5, 0.02, 0.34, paints.darkSteel, 0, 0.01, 0, laptop);
  box(0.5, 0.34, 0.02, paints.darkSteel, 0, 0.17, 0.2, laptop).rotation.x = 0.25;
  const laptopScreen = drawnTexture(460, 300, (ctx, width, height) => {
    ctx.fillStyle = "#eaf3f8";
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(200, 30, 230, 50);
    ctx.fillStyle = "#fff";
    ctx.fillRect(30, 110, 280, 130);
  });
  picture(0.46, 0.3, laptopScreen, 0, 0.18, 0.183, Math.PI, laptop);
  cylinder(0.045, 0.04, 0.1, paints.plinth, X + 0.9, 0.85, Z);
  box(0.3, 0.03, 0.4, paints.blue, X - 0.95, 0.82, Z);
  box(0.28, 0.03, 0.38, paints.plinth, X - 0.93, 0.85, Z);

  /* ---------- the manager ---------- */

  const chair = new THREE.Group();
  chair.position.set(X, 0, Z - 1.05);
  scene.add(chair);
  roundedBox(0.56, 0.1, 0.54, 0.04, paints.cloth, 0, 0.5, 0, chair);
  roundedBox(0.54, 0.82, 0.09, 0.04, paints.cloth, 0, 0.98, -0.29, chair).rotation.x = -0.08;
  cylinder(0.04, 0.04, 0.4, paints.darkSteel, 0, 0.28, 0, chair, 10);
  cylinder(0.3, 0.32, 0.05, paints.darkSteel, 0, 0.05, 0, chair, 20);
  const manager = person("office", X, Z - 1, {
    sitting: true,
    typing: true,
    seatHeight: 0.53,
    skin: 0,
    shirt: "#39424f",
    pants: "#39424f",
    longSleeves: true,
    suit: true,
  });
  animations.push((time, delta) => {
    if (world.isRoomVisible("office")) {
      manager.animate(time, delta);
    }
  });

  /* ---------- wall screen with a conversation that plays by itself ---------- */

  box(6.2, 2.5, 0.1, paints.black, X, 2.15, -25.78);
  world.chatTexture = drawnTexture(1536, 592, WALL_SCREENS.chat);
  picture(6, 2.3125, world.chatTexture, X, 2.15, -25.7);
  const openChat = () => PANELS.product("omnichat");
  clickArea("office", "Sit with the manager and use OmniChat", openChat, X, 1.2, Z - 0.4, 3.4, 2.2, 2.4);
  clickArea("office", "Use OmniChat", openChat, X, 2.2, -25.4, 6.2, 2.6, 0.8);
  const openDocuments = () => PANELS.product("omnidocs");
  const binders = "Search the SOP binders with OmniDocs";
  clickArea("office", binders, openDocuments, 23.3, 1.2, -20, 1.2, 2.4, 3.7).userData.product = "omnidocs";

  plant(23.1, -25.1, 1.1);
  plant(10.9, -25.2, 1.1);
  for (const x of [16, 18]) {
    GFX.addChair(add, x, Z + 1.9, 1, paints.cloth, paints.darkSteel);
    block(x - 0.32, x + 0.32, Z + 1.6, Z + 2.3);
  }
  floorArea(6, 4.6, X, Z + 0.3, GFX.paint("#3c5264", "carpet"), 0.008);
  videoSign("office", "omnichat", 21.55, 2.15, -25.8, 0);
};
