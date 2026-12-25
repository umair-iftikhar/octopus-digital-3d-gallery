/** ROADSIDE: street lamps, road signs, windsock, muster point and the gate back to the gallery. */
FIELD_PARTS.roadside = (kit) => {
  const { paints, scene, add, box, cylinder, rod, block, clickArea, drawnTexture, picture, animations, sign } = kit;
  const { COLORS, font } = DRAW;

  /** side: 1 is south of the road, -1 north. */
  const streetLamp = (x, side) => {
    const z = side * 4.6;
    cylinder(0.07, 0.1, 6, paints.darkSteel, x, 3, z, scene, 8);
    rod([x, 6, z], [x, 6.2, z - side * 1.6], 0.05, paints.darkSteel);
    box(0.3, 0.1, 0.7, paints.white, x, 6.18, z - side * 1.7);
    block(x - 0.15, x + 0.15, z - 0.15, z + 0.15);
  };
  streetLamp(-88, -1);
  streetLamp(-66, 1);
  streetLamp(-44, -1);
  streetLamp(-22, 1);
  streetLamp(2, -1);
  streetLamp(29, 1);
  streetLamp(56, -1);
  streetLamp(61, 1);
  streetLamp(98, -1);

  const windsock = (x, z) => {
    cylinder(0.06, 0.08, 7, paints.darkSteel, x, 3.5, z, scene, 8);
    const sock = new THREE.Group();
    sock.position.set(x, 6.8, z);
    sock.userData.separate = true;
    scene.add(sock);
    for (let ring = 0; ring < 4; ring++) {
      const geometry = new THREE.CylinderGeometry(0.34 - ring * 0.05, 0.29 - ring * 0.05, 0.62, 12, 1, true);
      const material = GFX.paint(ring % 2 ? "#eef2f4" : "#c0632a");
      material.side = THREE.DoubleSide;
      add(geometry, material, 0.4 + ring * 0.6, 0, 0, sock).rotation.z = Math.PI / 2;
    }
    animations.push((time) => {
      sock.rotation.y = 0.5 + Math.sin(time * 0.6) * 0.25;
      sock.rotation.z = -0.16 + Math.sin(time * 2.3) * 0.05;
    });
  };
  windsock(3, -55);

  const drawMusterPoint = (ctx) => {
    ctx.fillStyle = "#1d7a4c";
    ctx.fillRect(0, 0, 400, 400);
    BOARD_PARTS.dot(ctx, 200, 140, 34, "#fff");
    ctx.fillRect(150, 184, 100, 86);
    for (const x of [60, 340]) {
      for (const y of [60, 250]) {
        BOARD_PARTS.dot(ctx, x, y, 22, "#fff");
      }
    }
    ctx.font = font(46, 850, "expanded");
    ctx.textAlign = "center";
    ctx.fillText("Muster", 200, 322);
    ctx.fillText("point", 200, 370);
  };
  const musterPoint = (x, z) => {
    picture(1.5, 1.5, drawnTexture(400, 400, drawMusterPoint), x, 2.1, z);
    box(1.6, 1.6, 0.05, paints.darkSteel, x, 2.1, z - 0.04);
    cylinder(0.05, 0.05, 1.4, paints.darkSteel, x, 0.7, z - 0.05, scene, 8);
    block(x - 0.8, x + 0.8, z - 0.2, z + 0.1);
  };
  musterPoint(16.5, -8.6);

  const roadSign = (words, x, z, angle) => {
    for (const side of [-1.4, 1.4]) {
      box(0.08, 2.2, 0.08, paints.darkSteel, x + side, 1.1, z - Math.cos(angle) * 0.06);
    }
    sign(words, x, 2.2, z, angle);
    block(x - 1.6, x + 1.6, z - 0.12, z + 0.12);
  };
  roadSign("Wells", -48.6, -5.2, 0);
  roadSign("Drilling rig", -55, 5.2, Math.PI);
  roadSign("Processing plant", 32, -5.2, 0);
  roadSign("Head office", 17, 5.6, Math.PI);
  roadSign("City network", 80, -5.2, 0);

  const drawGate = (ctx, width, height) => {
    ctx.fillStyle = COLORS.navy;
    ctx.fillRect(0, 0, width, height);
    iconDraw(ctx, "hall", 70, 50, 140, "#f2b51d");
    ctx.fillStyle = "#fff";
    ctx.font = font(118, 850, "expanded");
    ctx.textBaseline = "middle";
    ctx.fillText("Octopus Digital gallery", 250, height / 2 + 6, width - 300);
  };
  const gateToGallery = (x) => {
    for (const z of [-4.4, 4.4]) {
      box(0.5, 5, 0.5, paints.deepBlue, x, 2.5, z);
      block(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
    }
    box(0.5, 1.3, 9.6, paints.deepBlue, x, 5, 0);
    picture(9, 1.2, drawnTexture(1800, 240, drawGate), x + 0.27, 5, 0, Math.PI / 2);
    clickArea("wells", "Go back to the gallery", () => APP.goToGallery(), x, 2.8, 0, 0.8, 5.6, 9.6);
  };
  gateToGallery(-79);
};
