/**
 * GAS: the simulated gas field. One real second is one minute in the field.
 *
 * All readings are invented. There are no client names, tags or real readings in this project.
 */
window.GAS = (() => {
  const HISTORY_LENGTH = 90;
  const FIRST_MINUTE = 8 * 60;
  /** The well and the city region in which something goes wrong. */
  const TROUBLED_WELL = 6;
  const TROUBLED_REGION = 11;

  const gas = {
    /** Minutes since the start. */
    time: 0,
    /* the problems a visitor can cause, each from 0 (normal) to 1 (strong); see change() */
    low: 0,
    foam: 0,
    helmet: 0,
    city: 0,
    wear: 0.1,
    /** Risk of foaming that the model calculates, 0 to 100. */
    foamRisk: 6,
    history: {
      foamRisk: Array(HISTORY_LENGTH).fill(6),
      flow: Array(HISTORY_LENGTH).fill(127),
      hookLoad: Array(HISTORY_LENGTH).fill(212),
    },
    /** Open alarms, newest first: { id, text, time }. */
    alarms: [],
    /** Called after every change. */
    listeners: [],
  };

  /** A reading that swings a little around its normal value. */
  const swinging = (normal, slowness, share = 0.012) => normal * (1 + Math.sin(gas.time / slowness) * share);

  /* ---------- wells ---------- */

  gas.wells = [
    [2140, 132, 11.2],
    [2310, 136, 12.6],
    [1960, 128, 9.4],
    [2230, 134, 12.1],
    [1880, 126, 8.8],
    [2060, 131, 10.4],
    [2180, 133, 11.7],
    [1790, 122, 7.9],
    [2360, 138, 13],
    [2010, 129, 9.9],
    [2120, 132, 11],
    [1930, 127, 9.1],
  ].map(([pressure, temperature, flow], index) => ({
    id: "W-" + String(index + 1).padStart(2, "0"),
    index,
    pressure,
    temperature,
    flow,
  }));

  /** The readings of a well now: psig, °F, MMscfd. */
  gas.well = ({ index, pressure, temperature, flow }) => {
    const trouble = index === TROUBLED_WELL ? gas.low : 0;
    return {
      pressure: Math.round(swinging(pressure, 7 + index, 0.006) * (1 - trouble * 0.42)),
      temperature: Math.round(swinging(temperature, 11 + index, 0.008)),
      flow: +(swinging(flow, 9 + index, 0.02) * (1 - trouble * 0.6)).toFixed(1),
      isLow: trouble > 0.35,
    };
  };

  gas.totalFlow = () => gas.wells.reduce((sum, well) => sum + gas.well(well).flow, 0);

  /**
   * Gas flow through an orifice plate: short form of the AGA 3 method for an 8 inch line with a 4 inch plate.
   * @param {number} pressureDrop inches of water
   * @param {number} pressure psia
   * @param {number} temperature °F
   * @returns {number} MMscfd
   */
  gas.gasFlow = (pressureDrop, pressure, temperature) => {
    const RATIO = 0.5; /* plate diameter / line diameter */
    const GRAVITY = 0.65;
    const COMPRESSIBILITY = 0.9;
    const approach = 1 / Math.sqrt(1 - RATIO ** 4);
    const expansion = 1 - ((0.41 + 0.35 * RATIO ** 4) * pressureDrop) / (27.707 * pressure * 1.3);
    const root = Math.sqrt((pressure * 0.998 * pressureDrop) / (GRAVITY * COMPRESSIBILITY * (temperature + 459.67)));
    return (7709.61 * 0.6 * approach * expansion * 16 * root * 24) / 1000000;
  };

  /* ---------- rig and city ---------- */

  /** The readings of the drilling rig now. */
  gas.rig = () => {
    const swing = (slowness) => Math.sin(gas.time / slowness);
    return {
      depth: 2846 + Math.floor(gas.time / 12),
      hookLoad: Math.round(212 + swing(5) * 4),
      weightOnBit: Math.round(18 + swing(7) * 3),
      rotarySpeed: Math.round(118 + swing(9) * 4),
      torque: +(14.2 + swing(6) * 0.8).toFixed(1),
      pumpPressure: Math.round(2680 + swing(8) * 45),
      pumpStrokes: Math.round(96 + swing(11) * 3),
      pitVolume: Math.round(1240 + swing(40) * 8),
    };
  };

  /** Regions of the city network: [name, normal pressure in psig]. */
  const REGIONS = [
    ["North", 34],
    ["Hills", 31],
    ["Canal", 38],
    ["Old city", 27],
    ["Airport", 36],
    ["West", 33],
    ["East", 35],
    ["River", 30],
    ["South", 32],
    ["Mills", 37],
    ["Campus", 34],
    ["Market", 26],
    ["Ring road", 33],
    ["Lake", 31],
    ["Station", 35],
    ["Valley", 29],
  ];
  gas.regions = REGIONS.map(([name]) => name);
  /** Pressure in a region now, psig. */
  gas.region = (index) => {
    const trouble = index === TROUBLED_REGION ? gas.city * 0.62 : 0;
    return +(swinging(REGIONS[index][1], 8 + index, 0.02) * (1 - trouble)).toFixed(1);
  };

  /* ---------- problems and alarms ---------- */

  const ALARMS = {
    low: "W-07: wellhead pressure low",
    foam: "Absorber B: foaming risk",
    helmet: "Rig floor: no helmet",
    city: "Market: pressure under limit",
    wear: "Amine pump A below expected",
  };

  const tellListeners = () => gas.listeners.forEach((listener) => listener());

  /**
   * Causes a problem or takes it away.
   * @param {"low"|"foam"|"helmet"|"city"|"wear"} problem
   * @param {number} strength 0 to 1
   */
  gas.change = (problem, strength) => {
    gas[problem] = strength;
    const isAlarm = strength > (problem === "foam" ? 0.33 : 0.35);
    const isKnown = gas.alarms.some((alarm) => alarm.id === problem);
    if (!isAlarm) {
      gas.alarms = gas.alarms.filter((alarm) => alarm.id !== problem);
    } else if (!isKnown) {
      gas.alarms.unshift({ id: problem, text: ALARMS[problem], time: gas.time });
    }
    tellListeners();
  };

  gas.backToNormal = () => {
    ["low", "foam", "helmet", "city"].forEach((problem) => gas.change(problem, 0));
    gas.change("wear", 0.1);
  };

  /* ---------- time ---------- */

  /** Time of day in the field, for example "14:05". */
  gas.clock = () => DRAW.clockTime(FIRST_MINUTE + gas.time);

  /** One minute passes. */
  const tick = () => {
    gas.time++;
    const riskNow = gas.foamRisk + (6 + gas.foam * 78 - gas.foamRisk) * 0.24 + (Math.random() - 0.5) * 2;
    gas.foamRisk = Math.max(1, Math.min(99, riskNow));
    const { history } = gas;
    history.foamRisk.push(gas.foamRisk);
    history.flow.push(gas.totalFlow());
    history.hookLoad.push(gas.rig().hookLoad);
    Object.values(history).forEach((values) => values.splice(0, values.length - HISTORY_LENGTH));
    tellListeners();
  };

  /* fill the charts with the last hour, then let time run */
  for (let i = HISTORY_LENGTH - 60; i < HISTORY_LENGTH; i++) {
    gas.history.flow[i] = gas.totalFlow();
    gas.time++;
  }
  setInterval(() => {
    if (!document.hidden) {
      tick();
    }
  }, 1000);

  return gas;
})();
