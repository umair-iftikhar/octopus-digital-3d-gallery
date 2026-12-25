/** WELLS: three fenced well sites with a wellhead, a control panel, a solar station and an inhibitor pump. */
FIELD_PARTS.wells = (kit) => {
  const { paints, box, cylinder, cylinderAlongX, sphere, pipe, block, clickArea } = kit;
  const { scene, flat, fence, handwheel, floatingLabel, board, walkingPerson } = kit;
  const TREE_COLOR = GFX.paint("#2f6f9f");

  /** Wellhead with its valves, called a Christmas tree. Returns the height of the outlet. */
  const wellhead = (x, z) => {
    cylinder(1.5, 1.5, 0.12, paints.concrete, x, 0.08, z);
    cylinder(0.34, 0.38, 0.5, TREE_COLOR, x, 0.35, z);
    cylinder(0.42, 0.42, 0.09, paints.steel, x, 0.62, z);
    let y = 0.68;
    for (let valve = 0; valve < 3; valve++) {
      cylinder(0.2, 0.2, 0.12, TREE_COLOR, x, y + 0.06, z);
      box(0.46, 0.44, 0.44, TREE_COLOR, x, y + 0.34, z);
      cylinder(0.05, 0.05, 0.34, paints.steel, x + 0.38, y + 0.34, z).rotation.z = Math.PI / 2;
      handwheel(x + 0.58, y + 0.34, z, "x");
      cylinder(0.32, 0.32, 0.07, paints.steel, x, y + 0.6, z);
      y += 0.64;
    }
    const outletHeight = y + 0.25;
    box(0.5, 0.5, 0.5, TREE_COLOR, x, outletHeight, z);
    for (const side of [-1, 1]) {
      cylinderAlongX(0.12, 0.7, TREE_COLOR, x + side * 0.55, outletHeight, z);
      box(0.36, 0.36, 0.36, TREE_COLOR, x + side * 0.95, outletHeight, z);
      handwheel(x + side * 0.95, outletHeight, z + 0.34, "z");
    }
    cylinder(0.16, 0.16, 0.4, TREE_COLOR, x, y + 0.7, z);
    cylinder(0.12, 0.12, 0.06, paints.steel, x, y + 0.93, z);
    sphere(0.1, paints.white, x, y + 1.12, z);
    block(x - 1.1, x + 1.1, z - 0.6, z + 0.6);
    return outletHeight;
  };

  const controlPanel = (x, z) => {
    box(1.1, 1.5, 0.6, paints.white, x, 0.95, z);
    box(0.9, 0.5, 0.04, paints.black, x, 1.35, z + 0.32);
    for (let gauge = 0; gauge < 3; gauge++) {
      cylinder(0.1, 0.1, 0.04, paints.white, x - 0.28 + gauge * 0.28, 1.35, z + 0.35).rotation.x = Math.PI / 2;
    }
    block(x - 0.6, x + 0.6, z - 0.4, z + 0.4);
  };

  /** Mast with a solar panel, the measuring unit and an antenna. */
  const solarStation = (x, z) => {
    cylinder(0.07, 0.07, 3.6, paints.darkSteel, x, 1.8, z, scene, 8);
    box(1.5, 0.05, 1, paints.solarPanel, x, 3.5, z).rotation.x = 0.6;
    box(0.6, 0.8, 0.35, paints.grey, x, 1.3, z + 0.2);
    cylinder(0.02, 0.02, 1.4, paints.darkSteel, x, 4.2, z, scene, 6);
    sphere(0.05, GFX.glow("#35c4ff"), x, 4.92, z);
    block(x - 0.3, x + 0.3, z - 0.3, z + 0.4);
  };

  const inhibitorPump = (x, z) => {
    cylinder(0.5, 0.5, 1.1, paints.yellow, x, 0.75, z);
    box(1.5, 0.18, 1.2, paints.darkSteel, x + 0.2, 0.14, z);
    box(0.4, 0.4, 0.5, paints.blue, x + 0.9, 0.45, z);
    block(x - 0.6, x + 1.1, z - 0.7, z + 0.6);
  };

  FIELD_PARTS.WELL_SITES.forEach(({ x, z, well }, i) => {
    flat(x - 7, x + 7, z - 6, z + 7, paints.grey);
    fence(x - 7.5, x + 7.5, z - 6.5, z + 7.5, { x, halfWidth: 2.4 });
    const y = wellhead(x - 2, z - 1);
    const flowline = [
      [x - 0.9, y, z - 1],
      [x + 0.6, y, z - 1],
      [x + 0.6, 0.5, z - 1],
      [x + 3.2, 0.5, z - 1],
      [x + 3.2, 0.5, z - 5],
      [x + 3.2, 0.5, -13 - i * 0.45],
    ];
    pipe(flowline, 0.1, paints.steel);
    controlPanel(x - 5, z - 3.4);
    solarStation(x + 5.2, z - 4);
    inhibitorPump(x - 5, z + 1.4);

    const { id } = GAS.wells[well];
    const readings = () => GAS.well(GAS.wells[well]);
    floatingLabel(x - 2, 4.6, z - 1, () => {
      const { pressure, temperature, isLow } = readings();
      return [id, `${pressure.toLocaleString()} psig, ${temperature} °F`, isLow];
    });
    const summary = () => `${id}: ${readings().pressure.toLocaleString()} psig, ${readings().flow} MMscfd`;
    clickArea("wells", summary, () => PANELS.station("wells", well), x - 2, 1.8, z - 1, 2.4, 3.4, 1.4);
    const doRound = () => PANELS.checklist("well");
    clickArea("wells", "Do the round at " + id, doRound, x - 5, 1, z - 3.2, 1.6, 2, 1.2);
  });

  board("wells", -64, -8.6, 0, 6);
  walkingPerson(-67, -15, { tablet: true, helmet: "#ffffff", shirt: "#c0632a", skin: 0 }, [
    { at: [-68, -15.4], wait: 3 },
    { at: [-70.2, -18.6], wait: 5, face: Math.PI },
    { at: [-73.6, -20.2], wait: 5, face: -2.6 },
    { at: [-68.4, -16], wait: 1 },
  ]);
  walkingPerson(-43, -21, { tablet: true, helmet: "#f2b51d", shirt: "#2f5f8a", skin: 2 }, [
    { at: [-44, -21], wait: 3 },
    { at: [-47, -24.6], wait: 6, face: -2.8 },
    { at: [-50, -23], wait: 4, face: Math.PI },
    { at: [-45, -20.6], wait: 2 },
  ]);
  board("round", -40, -8.6, 0);
};

/** Where the well sites are, and the number of the well (in GAS.wells) that stands there. */
FIELD_PARTS.WELL_SITES = [
  { x: -70, z: -20, well: 6 },
  { x: -46, z: -26, well: 1 },
  { x: -34, z: -20, well: 3 },
];
