/**
 * SITES: where the doors of the Sites room lead: to a room of the gallery, or to a page of its own (the gas field).
 */
window.SITES = [
  {
    id: "gas",
    name: "Gas field",
    icon: "fuel",
    action: "Gas field: choose a tour",
    text: "Wells, pipeline, plant, rig, city network, head office",
  },
  {
    id: "plant",
    name: "Bottling plant",
    icon: "factory",
    room: "factory",
    action: "Go to the bottling plant",
    text: "Filling line, energy, one platform",
    about: "A filling line with live OEE, energy and one place for all plant data.",
  },
  {
    id: "fuel",
    name: "Fuel stations",
    icon: "fuel",
    room: "fuel",
    action: "Go to the fuel station",
    text: "Tanks, sales, prices",
    about: "A forecourt with tanks, pumps and prices, seen from one control room.",
  },
];
