/** HALL: the core with eight arms, and a stand for every product. */
ROOM_BUILDERS.hall = (kit) => {
  const { scene, paints, add, box, roundedBox, cylinder, sphere, tube, block, clickArea, animations } = kit;
  const { drawnTexture, picture, pumpModel, pulses, videoSign } = kit;
  const { COLORS } = DRAW;
  const { write } = BOARD_PARTS;

  /** The stands; the first of every pair is at the west wall. side: 1 looks east, -1 west. */
  const STAND_ROWS = [-10.8, -6.2, 6.2, 10.8];
  const stands = GALLERY.products.map((product, i) => {
    const isWest = i % 2 === 0;
    return { product, x: isWest ? -9.8 : 9.8, z: STAND_ROWS[Math.floor(i / 2)], side: isWest ? 1 : -1 };
  });

  /* ---------- the core and its arms ---------- */

  const core = new THREE.Group();
  core.position.set(0, 4.35, 0);
  scene.add(core);
  const body = add(new THREE.IcosahedronGeometry(1.25, 1), paints.blue, 0, 0.15, 0, core);
  body.scale.set(1, 1.18, 1);
  body.userData.separate = true;
  const wires = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.32, 1)),
    new THREE.LineBasicMaterial({ color: "#9be2ff" }),
  );
  wires.scale.copy(body.scale);
  wires.position.y = 0.15;
  core.add(wires);
  cylinder(2.1, 2.3, 0.35, paints.plinth, 0, 0.175, 0, scene, 48);
  cylinder(1.7, 1.7, 0.02, paints.blue, 0, 0.36, 0, scene, 48);
  cylinder(0.09, 0.09, 2.9, paints.steel, 0, 1.7, 0);
  block(-2.1, 2.1, -2.1, 2.1);
  animations.push((time) => (body.rotation.y = wires.rotation.y = time * 0.12));

  const armPaint = GFX.paint("#24688f");
  const arms = stands.map(({ z, side }) => {
    const angle = Math.atan2(z, -side * 8);
    const outwards = (distance, y) => [Math.cos(angle) * distance, y, Math.sin(angle) * distance];
    const points = [
      outwards(0.9, 3.75),
      outwards(1.9, 3),
      outwards(3.4, 4.6),
      [-side * 7, 6.35, z * 0.86],
      [-side * 9.35, 6, z],
      [-side * 9.7, 4.55, z],
    ];
    return tube(points, 0.095, armPaint, 80);
  });
  pulses(arms, { perCable: 4, size: 0.135, speed: 0.09, roomId: "hall" });

  /* ---------- a small model for every product ---------- */

  const MODELS = {
    omniconnect(parent) {
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
        const material = i % 2 ? paints.blue : paints.steel;
        box(0.13, 0.13, 0.13, material, cosine * 0.34, 0.35, sine * 0.34, parent);
        const link = cylinder(0.012, 0.012, 0.34, paints.darkSteel, cosine * 0.17, 0.35, sine * 0.17, parent, 8);
        link.rotation.set(0, -angle, Math.PI / 2);
      }
      sphere(0.15, paints.deepBlue, 0, 0.35, 0, parent);
    },
    omnioee(parent) {
      [paints.blue, paints.deepBlue, paints.steel].forEach((material, i) => {
        const gauge = new THREE.TorusGeometry(0.36 - i * 0.1, 0.036, 10, 48, Math.PI * (1.8 - i * 0.22));
        add(gauge, material, 0, 0.42, 0, parent).rotation.z = Math.PI / 2;
      });
    },
    ems(parent) {
      box(0.42, 0.56, 0.14, paints.steel, 0, 0.36, 0, parent);
      box(0.32, 0.2, 0.02, paints.black, 0, 0.48, 0.075, parent);
      const flash = new THREE.Shape(
        [
          [0.03, 0.14],
          [-0.08, -0.02],
          [-0.01, -0.02],
          [-0.03, -0.14],
          [0.08, 0.03],
          [0.01, 0.03],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
      );
      const geometry = new THREE.ExtrudeGeometry(flash, { depth: 0.03, bevelEnabled: false });
      add(geometry, paints.yellow, 0, 0.23, 0.07, parent);
    },
    apx(parent) {
      pumpModel(parent, 0.42);
    },
    digitallog(parent) {
      const tablet = new THREE.Group();
      tablet.rotation.x = -0.35;
      tablet.position.y = 0.36;
      parent.add(tablet);
      box(0.44, 0.6, 0.03, paints.black, 0, 0, 0, tablet);
      const screen = drawnTexture(256, 348, (ctx, width, height) => {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = COLORS.navy;
        ctx.fillRect(0, 0, width, 46);
        write(ctx, "Pump round", 14, 31, 22, 700, "#fff");
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i < 4 ? COLORS.green : COLORS.border;
          ctx.fillRect(16, 70 + i * 52, 30, 30);
          ctx.fillStyle = COLORS.border;
          ctx.fillRect(62, 78 + i * 52, 150, 12);
        }
      });
      picture(0.39, 0.53, screen, 0, 0, 0.017, 0, tablet);
    },
    fintechfuel(parent) {
      box(0.34, 0.62, 0.24, paints.blue, 0, 0.37, 0, parent);
      box(0.26, 0.16, 0.02, paints.black, 0, 0.54, 0.125, parent);
      box(0.42, 0.06, 0.3, paints.darkSteel, 0, 0.04, 0, parent);
      const hose = [
        [0.17, 0.5, 0],
        [0.32, 0.44, 0],
        [0.3, 0.16, 0],
        [0.2, 0.24, 0.06],
      ];
      tube(hose, 0.016, paints.black, 24, parent);
    },
    omnichat(parent) {
      const bubble = (width, height, material, x, y, z, tailSide) => {
        box(width, height, 0.09, material, x, y, z, parent);
        const tail = new THREE.ConeGeometry(0.06, 0.12, 4);
        add(tail, material, x + tailSide * width * 0.3, y - height / 2 - 0.04, z, parent).rotation.x = Math.PI;
      };
      bubble(0.42, 0.22, paints.blue, -0.06, 0.5, 0, -1);
      bubble(0.36, 0.18, paints.steel, 0.1, 0.22, 0.05, 1);
      for (let i = -1; i < 2; i++) {
        sphere(0.024, paints.lamp, -0.06 + i * 0.09, 0.5, 0.05, parent);
      }
    },
    omnidocs(parent) {
      for (let i = 0; i < 5; i++) {
        const material = i === 4 ? paints.blue : paints.plinth;
        const page = box(0.38, 0.5, 0.012, material, -0.08 + i * 0.04, 0.34, -0.12 + i * 0.06, parent);
        page.rotation.y = 0.25;
      }
    },
  };

  /* ---------- stands ---------- */

  for (const { product, x, z, side } of stands) {
    const angle = (side * Math.PI) / 2;
    box(0.12, 2.5, 3.9, paints.dark, x + side * 0.02, 3, z);
    const board = drawnTexture(1024, 640, PRODUCT_BOARDS.draw(product));
    board.userData.shinesItself = true;
    picture(3.75, 2.344, board, x + side * 0.1, 3, z, angle);

    const plinthX = x + side * 1.35;
    roundedBox(0.7, 0.95, 0.7, 0.02, paints.plinth, plinthX, 0.475, z);
    block(plinthX - 0.35, plinthX + 0.35, z - 0.35, z + 0.35);
    const model = new THREE.Group();
    model.position.set(plinthX, 0.95, z);
    model.rotation.y = angle;
    scene.add(model);
    MODELS[product.id](model);
    animations.push((time) => (model.rotation.y = angle + Math.sin(time * 0.5 + z) * 0.5));
    const open = () => PANELS.product(product.id);
    const area = clickArea("hall", "Try " + product.name, open, x + side * 0.9, 2.2, z, 2.2, 4, 3.9);
    area.userData.product = product.id;
  }

  for (const z of [-9.5, 9.5]) {
    for (const x of [-4.6, 4.6]) {
      box(0.6, 0.12, 2.4, paints.wood, x, 0.46, z);
      box(0.5, 0.4, 0.1, paints.dark, x, 0.2, z - 1);
      box(0.5, 0.4, 0.1, paints.dark, x, 0.2, z + 1);
      block(x - 0.3, x + 0.3, z - 1.2, z + 1.2);
    }
  }
  for (const { product, x, z, side } of stands) {
    videoSign("hall", product.id, x, 1.32, z + 1.45, (side * Math.PI) / 2, 1.5);
  }
};
