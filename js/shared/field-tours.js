/**
 * FIELD_TOURS: the guided tours of the gas field. The gas field plays them; the gallery offers them at its Sites doors.
 * stations: names in GAS.stations, in the order of the tour.
 */
window.FIELD_TOURS = [
  {
    id: "quick",
    name: "The field in three minutes",
    about: "Ten stops, from the well to the head office",
    stations: ["wells", "round", "corr", "amine", "membrane", "meter", "rig", "cam", "net", "wall"],
  },
  { id: "all", name: "Everything", about: "All 22 stops", stations: "all" },
  {
    id: "prod",
    name: "Production",
    about: "Wells, metering, head office",
    stations: ["wells", "round", "ctrl", "meter", "wall", "chat"],
  },
  {
    id: "proc",
    name: "Process and reliability",
    about: "Amine, membranes, pumps, compressors",
    stations: ["amine", "pumps", "membrane", "teg", "comp"],
  },
  {
    id: "hse",
    name: "Safety and environment",
    about: "Permits, rounds, cameras, changes",
    stations: ["round", "patrol", "hse", "cam", "moc"],
  },
  { id: "drill", name: "Drilling", about: "One rig, four stops", stations: ["rig", "rigdl", "rigdoc", "cam"] },
  {
    id: "dist",
    name: "Gas distribution",
    about: "City network and border station",
    stations: ["net", "tbs", "meter", "chat"],
  },
  {
    id: "dl",
    name: "Digital Log only",
    about: "Every place where a checklist is used",
    stations: ["round", "corr", "patrol", "comp", "hse", "rigdl"],
  },
  {
    id: "oc",
    name: "OmniConnect only",
    about: "Every place where live data is used",
    stations: ["wells", "ctrl", "teg", "meter", "rig", "net", "tbs", "wall"],
  },
];
