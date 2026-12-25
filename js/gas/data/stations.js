/**
 * The stations of the gas field: what is shown where, in words.
 */
(() => {
  GAS.PRODUCT_NAMES = {
    omniconnect: "OmniConnect",
    digitallog: "Digital Log",
    apx: "Asset Performance X",
    omnichat: "OmniChat",
    omnidocs: "OmniDocs",
    ai: "Machine learning",
    vision: "Camera AI",
    flow: "Workflow app",
  };
  GAS.PRODUCT_ICONS = {
    omniconnect: "omniconnect",
    digitallog: "digitallog",
    apx: "apx",
    omnichat: "omnichat",
    omnidocs: "omnidocs",
    ai: "apx",
    vision: "camera",
    flow: "tour",
  };

  /** What can be had today and what is still an idea: [words, style of the label]. */
  const STATUS = {
    run: ["Available today", "run"],
    pilot: ["Available today", "run"],
    roll: ["Available today", "run"],
    ready: ["Concept", "slow"],
  };
  GAS.statusPill = (status) => {
    const [words, style] = STATUS[status];
    return UI.element("span", { class: "pill " + style }, words);
  };

  /** Zones of the field: [id, name, icon] */
  GAS.places = [
    ["wells", "Gas wells", "fuel"],
    ["line", "Pipeline", "tour"],
    ["plant", "Processing plant", "factory"],
    ["rig", "Drilling rig", "twin"],
    ["city", "City network", "rooms"],
    ["office", "Head office", "office"],
  ];

  /** All stations in the order in which the full tour visits them. */
  GAS.STATION_ORDER = [
    "wells",
    "round",
    "corr",
    "patrol",
    "ctrl",
    "amine",
    "pumps",
    "membrane",
    "teg",
    "comp",
    "meter",
    "hse",
    "rig",
    "rigdl",
    "rigdoc",
    "cam",
    "net",
    "tbs",
    "wall",
    "chat",
    "fin",
    "moc",
  ];

  /**
   * zone: where it stands, status: see above, products: ids, text: the explanation (also spoken by the tour),
   * facts: what it looks like in practice, lists: ids of its checklists
   */
  GAS.stations = {
    wells: {
      zone: "wells",
      title: "Live wells",
      status: "run",
      products: ["omniconnect"],
      text: "Each wellhead sends pressure, temperature and flow. The reading travels through an edge device and a firewall to OmniConnect, so the whole field is on one screen.",
      facts: [
        "More than 100 wells of one producer on this set-up",
        "About ten readings for each well",
        "Wells behind an older control system join through a gateway",
      ],
    },
    round: {
      zone: "wells",
      title: "The operator's round",
      status: "roll",
      products: ["digitallog"],
      text: "The operator scans a code at the well and fills in the round on a tablet. It also works where there is no signal, and sends the entry later.",
      facts: [
        "More than 5,500 checklists across 8 fields in one roll-out",
        "Out-of-range readings need a remark",
        "Location and time are saved with each entry",
      ],
      lists: ["well", "ci"],
    },
    corr: {
      zone: "line",
      title: "Corrosion control",
      status: "run",
      products: ["digitallog"],
      text: "Teams record pipe-to-soil potential, corrosion probes and inhibitor injection in the field. The dashboard shows which posts need work and which visits are late.",
      facts: [
        "Works offline in remote areas",
        "Every reading has a map position",
        "Schedule against done, late and overdue",
      ],
      lists: ["cp", "ci"],
    },
    patrol: {
      zone: "line",
      title: "Pipeline patrol and pigging",
      status: "roll",
      products: ["digitallog"],
      text: "The patrol team reports digging, leaks or missing markers with a photo and a position. Pig launcher and receiver checks are done step by step before each run.",
      facts: [
        "Photo, voice note or video on each point",
        "The office sees the patrol the same day",
        "No start-up before the critical steps are ticked",
      ],
      lists: ["patrol", "pig"],
    },
    amine: {
      zone: "plant",
      title: "Foaming early warning",
      status: "run",
      products: ["ai", "omniconnect"],
      text: "Amine takes acid gas out of the raw gas. When it foams, the gas goes off specification. A model watches temperatures, levels and pressure drop, and warns before the foam carries over.",
      facts: [
        "Yellow and red alerts with a severity score",
        "Actual value beside the expected value",
        "Runs on the readings the plant already has",
      ],
      lists: ["amine"],
    },
    pumps: {
      zone: "plant",
      title: "Amine pumps and strainers",
      status: "run",
      products: ["apx"],
      text: "Each pump has a digital twin built from the maker's curve. It shows lost performance, unusual vibration and the day the suction strainer will need cleaning.",
      facts: [
        "Head, flow, efficiency and power against design",
        "A list of checks comes with each alert",
        "Strainers are cleaned on a planned date",
      ],
    },
    membrane: {
      zone: "plant",
      title: "Membrane life",
      status: "run",
      products: ["ai"],
      text: "CO₂ membranes get weaker with time and are expensive to replace. The model forecasts when each train will cross its limit, so the order can be placed in time.",
      facts: [
        "CO₂ removal and gas recovery for each train",
        "A predicted replacement date",
        "Trade-off between CO₂ removal and gas loss",
      ],
    },
    teg: {
      zone: "plant",
      title: "Dehydration and packaged skids",
      status: "run",
      products: ["omniconnect"],
      text: "Glycol dries the gas before sale. A skid like this can report by itself: glycol flow, reboiler temperature and filter condition go to a dashboard, wherever the skid is installed.",
      facts: [
        "Digital skids already report from the Gulf",
        "Dehydration unit dashboards proven in a pilot",
        "One small gateway for each skid",
      ],
    },
    comp: {
      zone: "plant",
      title: "Compressors and power",
      status: "roll",
      products: ["digitallog", "omniconnect"],
      text: "Operators log compressors and gas engines on a tablet. Services follow the running hours, from the first 250 hours to the big overhauls.",
      facts: [
        "Log sheets and service checklists in one place",
        "Availability and time between failures from live data",
        "History for each machine",
      ],
      lists: ["comp", "pm"],
    },
    meter: {
      zone: "plant",
      title: "Sales gas metering",
      status: "run",
      products: ["omniconnect"],
      text: "Flow is calculated live from differential pressure, line pressure, temperature and gas composition. It replaces a spreadsheet that someone had to fill by hand.",
      facts: [
        "The full calculation is traceable, step by step",
        "Daily, month-to-date and year-to-date sales by customer",
        "No new hardware was needed",
      ],
    },
    hse: {
      zone: "plant",
      title: "Safety, permits and emissions",
      status: "roll",
      products: ["digitallog"],
      text: "Fire equipment, gas detectors, lifting gear, vehicles and work permits all have their own check. Stack and fuel gas logs give the numbers for the emission report.",
      facts: [
        "Around 100 safety checklists at a single plant",
        "Open and overdue checks on one page",
        "Ready for an audit on any day",
      ],
      lists: ["hse", "stack"],
    },
    ctrl: {
      zone: "plant",
      title: "How the data leaves the plant",
      status: "run",
      products: ["omniconnect"],
      text: "The control system stays separate. Data goes one way: through a firewall to an OPC server, then to the edge device, then through a second firewall to the cloud. Nothing writes back to the plant.",
      facts: [
        "DCS, PLC, flow computers and RTUs",
        "OPC UA, OPC DA and Modbus",
        "Data waits on site if the internet is down",
      ],
    },
    rig: {
      zone: "rig",
      title: "Live rig data",
      status: "roll",
      products: ["omniconnect"],
      text: "Hook load, weight on bit, torque, standpipe pressure and pit volume come from the rig systems. Engines and drives join through small gateways. The rig and head office see the same screen.",
      facts: [
        "Monitoring, history and alarm dashboards",
        "Engine, VFD and drilling data together",
        "The same set-up moves with the rig",
      ],
    },
    rigdl: {
      zone: "rig",
      title: "Rig checklists",
      status: "roll",
      products: ["digitallog"],
      text: "Driller, tool pusher, mechanic and electrician each get their own checks. BOP tests, dropped object surveys and rig start-up are on the same tablet.",
      facts: [
        "About 90 checklists for one rig",
        "Inspection validity and reports on top",
        "Camp, kitchen and vehicle checks included",
      ],
      lists: ["driller", "bop", "drops"],
    },
    rigdoc: {
      zone: "rig",
      title: "Ask the rig manuals",
      status: "roll",
      products: ["omnidocs"],
      text: "Manuals, drawings and procedures fill many shelves. The crew asks a question in plain words, and OmniDocs answers with the page it came from.",
      facts: [
        "Folders by equipment and system",
        "Every answer shows its source",
        "Questions in more than one language",
      ],
    },
    cam: {
      zone: "rig",
      title: "Safety cameras with AI",
      status: "ready",
      products: ["vision", "omniconnect"],
      text: "The rig's own cameras look for missing helmets, vests and gloves, for a person who has fallen, and for someone inside a red zone. The video stays on the rig. Only the alert goes out.",
      facts: [
        "Works with the cameras already installed",
        "No face recognition",
        "Pictures of each event are kept on site",
      ],
    },
    net: {
      zone: "city",
      title: "Pressure at the end of the line",
      status: "run",
      products: ["omniconnect"],
      text: "Small battery sensors measure gas pressure in streets where nobody could see it before. They send a reading every hour, and more often when a limit is crossed.",
      facts: [
        "More than 400 sensors in 16 regions",
        "Web and mobile dashboards",
        "Encrypted connection for each device",
      ],
    },
    tbs: {
      zone: "city",
      title: "Town border station",
      status: "run",
      products: ["omniconnect"],
      text: "Pressure before and after the station, valve position, battery and cabinet door are watched from the office. An opened door or a sudden drop raises an alarm.",
      facts: ["Tamper and line-break alarms", "Flow by day and season", "Fewer visits just to read a gauge"],
    },
    wall: {
      zone: "office",
      title: "The whole company on one wall",
      status: "run",
      products: ["omniconnect"],
      text: "Wells, plant, rig and sales meet on one screen. Selected readings also go to the production database, with daily minimum, maximum and average, so nobody types them again.",
      facts: [
        "Automatic feed to the production system",
        "Hourly values where they are needed",
        "Works with third-party flow software",
      ],
    },
    chat: {
      zone: "office",
      title: "Ask the field",
      status: "ready",
      products: ["omnichat"],
      text: "Managers ask in plain words and get an answer from live data. The language model sees the question and the data structure, not the data rows.",
      facts: [
        "Text, table and chart answers",
        "English, Urdu and other languages",
        "Uses the data that is already connected",
      ],
    },
    fin: {
      zone: "office",
      title: "Field economics",
      status: "pilot",
      products: ["ai"],
      text: "A model brings production and cost data together and forecasts revenue, operating cost and profit for a field. It shows when a field gets close to its economic limit.",
      facts: ["Operating cost by category", "Forecast beside the actual figures", "Built as a pilot on one field"],
    },
    moc: {
      zone: "office",
      title: "Management of change",
      status: "ready",
      products: ["flow"],
      text: "A change to the plant needs a request, a review and an approval. The workflow keeps the comments, the documents and the signatures in one place, and shows who has to act next.",
      facts: ["Request, review, approve or send back", "Roles for each department", "A clear trail for every change"],
    },
  };
})();
