/**
 * The checklists of the gas field. They follow the kind of rounds used in the industry, written again for this demo.
 */
(() => {
  /** A reading with limits. `value` is what the slider shows first. */
  const reading = (question, unit, low, high, value) => ({ question, unit, low, high, value });
  /** Something that is fine or not; `problem` is the text of the button for "not fine". */
  const check = (question, problem) => ({ question, problem });

  GAS.lists = {
    well: {
      title: "Wellhead round",
      often: "Every day",
      who: "Well operator",
      items: [
        reading("Wellhead pressure", "psig", 1500, 2600, 2180),
        reading("Wellhead temperature", "°F", 110, 150, 133),
        reading("Safety valve hydraulic pressure", "psig", 2500, 4000, 3200),
        reading("Solar battery", "V", 24, 29, 26.4),
        check("Valves, flanges and glands", "Leak seen"),
        check("Control panel", "Fault light on"),
      ],
    },
    cp: {
      title: "Pipe-to-soil potential",
      often: "Every month",
      who: "Corrosion technician",
      items: [
        reading("Potential at the test post", "mV", -1200, -850, -960),
        check("Test post and cable", "Damaged"),
        check("Rectifier", "Switched off"),
      ],
    },
    ci: {
      title: "Corrosion inhibitor injection",
      often: "Every day",
      who: "Corrosion technician",
      items: [
        reading("Tank level", "%", 20, 95, 64),
        reading("Injected in 24 hours", "litres", 18, 30, 24),
        check("Injection pump", "Not pumping"),
      ],
    },
    patrol: {
      title: "Pipeline patrol",
      often: "Every week",
      who: "Patrol team",
      items: [
        check("Building or planting on the route", "Seen"),
        check("Digging near the pipe", "Seen"),
        check("Pipe covered by soil", "Pipe exposed"),
        check("Smell or sound of gas", "Leak suspected"),
        check("Route markers", "Missing or broken"),
        check("Plants above the pipe", "Dead or discoloured"),
      ],
    },
    pig: {
      title: "Pig receiver, before start-up",
      often: "Before each run",
      who: "Process operator",
      items: [
        check("Work permits", "Still open"),
        check("Relief valves in service", "Isolated"),
        check("Emergency shutdown valve on auto", "Not on auto"),
        check("Quick-opening door and seal", "Worn seal"),
        reading("Receiver pressure", "psig", 0, 5, 0),
      ],
    },
    amine: {
      title: "Amine unit log sheet",
      often: "Every 4 hours",
      who: "Process operator",
      items: [
        reading("Lean amine flow", "gpm", 190, 260, 226),
        reading("Absorber differential pressure", "psi", 1, 6, 3.1),
        reading("Absorber level", "%", 25, 75, 52),
        reading("Surge drum level", "%", 30, 70, 48),
        check("Filter condition", "Change needed"),
      ],
    },
    comp: {
      title: "Compressor log sheet",
      often: "Every 2 hours",
      who: "Compressor operator",
      items: [
        reading("Suction pressure", "psig", 280, 360, 322),
        reading("Discharge pressure", "psig", 900, 1150, 1040),
        reading("Lube oil temperature", "°F", 140, 185, 162),
        reading("Frame vibration", "mm/s", 0, 7, 2.8),
        check("Unusual noise", "Heard"),
      ],
    },
    pm: {
      title: "Gas engine, 1,000 hour service",
      often: "By running hours",
      who: "Mechanical technician",
      items: [
        check("Oil and filters", "Not changed"),
        check("Spark plugs", "Replace"),
        check("Valve clearance", "Out of limits"),
        reading("Coolant level", "%", 70, 100, 92),
        check("Safety shutdown test", "Failed"),
      ],
    },
    hse: {
      title: "Fire and safety round",
      often: "Every shift",
      who: "HSE officer",
      items: [
        check("Fire extinguishers", "Low pressure"),
        check("Fire water pump on auto", "Not on auto"),
        reading("H₂S detector test gas", "ppm", 9, 11, 10),
        check("Emergency shower", "No water"),
        check("Work permits at the job site", "Missing"),
      ],
    },
    stack: {
      title: "Stack and fuel gas log",
      often: "Every day",
      who: "Environment officer",
      items: [
        reading("Fuel gas used", "Nm³/h", 400, 1500, 980),
        reading("Stack temperature", "°C", 120, 260, 184),
        reading("Oxygen in flue gas", "%", 2, 6, 3.4),
        check("Smoke", "Visible"),
      ],
    },
    driller: {
      title: "Driller's daily checklist",
      often: "Every tour",
      who: "Driller",
      items: [
        check("Crown and floor saver", "Not tested"),
        check("Drawworks brake", "Weak"),
        reading("Standpipe pressure", "psi", 2000, 3200, 2680),
        check("Handrails and gates on the floor", "Open or loose"),
        check("Pipe handling tools", "Damaged"),
      ],
    },
    bop: {
      title: "BOP function test",
      often: "Every week",
      who: "Tool pusher",
      items: [
        reading("Accumulator pressure", "psi", 2800, 3100, 3000),
        reading("Manifold pressure", "psi", 1400, 1600, 1500),
        reading("Annular pressure", "psi", 700, 1200, 900),
        reading("Pipe ram closing time", "s", 0, 30, 14),
        check("Remote panel", "Not working"),
      ],
    },
    drops: {
      title: "Dropped object survey",
      often: "Every week",
      who: "Rig HSE",
      items: [
        check("Monkey board tools secured", "Loose tool"),
        check("Derrick lights and brackets", "Loose"),
        check("Crown block guards", "Missing pin"),
      ],
    },
  };

  /* ---- the stations. z = place, s = status, p = products, w = wall text, d = what happens here, r = result, l = checklists ---- */
})();
