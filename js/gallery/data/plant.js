/**
 * PLANT: the simulated factory of the gallery. One real second is one minute in the factory.
 *
 * Every dashboard, every demo and every answer of OmniChat reads from here, so they always agree with each other.
 */
window.PLANT = (() => {
  const { COLORS } = DRAW;
  const WINDOW_MINUTES = 300; /* the dashboards look back five hours */
  const HISTORY_LENGTH = 90;
  const BOTTLES_PER_MINUTE = 100; /* ideal speed */

  const plant = {
    /** Minutes since midnight. */
    clock: 14 * 60 + 20,
    /** Is the filling line running? */
    running: true,
    /** Wear of pump P-101, 0 to 1. */
    wear: 0.12,
    /** Leak in the compressed air, in extra kW. */
    leak: 0,
    /** True once an operator has logged the leak. */
    leakIsLogged: false,
    /** The last five hours, minute by minute: { running, made, good }. */
    minutes: [],
    /** Stops of the line: { reason, minutes, start, open }. */
    stops: [],
    lastStopReason: "",
    oeeHistory: [],
    powerHistory: [],
    /** Newest first: { id, text, time, cleared }. */
    alarms: [],
    /** Called after every change. */
    listeners: [],
  };

  const between = (low, high) => low + Math.random() * (high - low);
  const tellListeners = () => plant.listeners.forEach((listener) => listener());

  /* ---------- filling line ---------- */

  const STANDING = { running: 0, made: 0, good: 0 };
  const oneMinute = () => {
    if (!plant.running) {
      return STANDING;
    }
    const made = Math.round(between(88, 96));
    return { running: 1, made, good: made - Math.round(between(0, 3)) };
  };

  const EARLIER_STOPS = [
    { start: 60, minutes: 14, reason: "Capper jam" },
    { start: 148, minutes: 11, reason: "Cleaning overrun" },
    { start: 232, minutes: 9, reason: "Label roll change" },
  ];
  for (let i = 0; i < WINDOW_MINUTES; i++) {
    const isStopped = EARLIER_STOPS.some(({ start, minutes }) => i >= start && i < start + minutes);
    plant.minutes.push(isStopped ? STANDING : oneMinute());
  }
  plant.stops = EARLIER_STOPS.map((stop) => ({ ...stop, start: plant.clock - WINDOW_MINUTES + stop.start }));

  /** OEE and its parts for the last five hours. */
  plant.lineResult = () => {
    const sum = (field) => plant.minutes.reduce((total, minute) => total + minute[field], 0);
    const [running, made, good] = [sum("running"), sum("made"), sum("good")];
    const availability = running / plant.minutes.length;
    const performance = running ? made / (BOTTLES_PER_MINUTE * running) : 0;
    const quality = made ? good / made : 0;
    return {
      availability,
      performance,
      quality,
      oee: availability * performance * quality,
      made,
      good,
      rejected: made - good,
      down: plant.minutes.length - running,
    };
  };

  /** Minutes lost by reason, largest first: [reason, minutes]. */
  plant.losses = () => {
    const byReason = {};
    for (const { reason, minutes, start } of plant.stops) {
      if (start + minutes > plant.clock - WINDOW_MINUTES) {
        byReason[reason] = (byReason[reason] || 0) + minutes;
      }
    }
    return Object.entries(byReason)
      .filter(([, minutes]) => minutes > 0)
      .sort((a, b) => b[1] - a[1]);
  };

  /** Stops the filling line, or starts it again. */
  plant.toggleLine = (reason = "Stopped by visitor") => {
    plant.running = !plant.running;
    if (plant.running) {
      plant.stops.forEach((stop) => (stop.open = false));
      clearAlarm("line");
    } else {
      plant.lastStopReason = reason;
      plant.stops.push({ reason, minutes: 0, start: plant.clock, open: true });
      raiseAlarm("line", "Filling line stopped");
    }
    tellListeners();
  };

  /* ---------- pump and energy ---------- */

  /** Efficiency (%) and power (kW) of pump P-101, actual and expected. */
  plant.pump = () => {
    const HYDRAULIC_POWER = 43.6;
    const expected = 78;
    const actual = expected - plant.wear * 18;
    return {
      expected,
      actual,
      loss: expected - actual,
      expectedPower: HYDRAULIC_POWER / (expected / 100),
      actualPower: HYDRAULIC_POWER / (actual / 100),
    };
  };

  plant.setWear = (wear) => {
    plant.wear = wear;
    if (plant.pump().loss > 8) {
      raiseAlarm("pump", "P-101 efficiency below expected");
    } else {
      clearAlarm("pump");
    }
    tellListeners();
  };

  const airCompressorPower = () => (plant.running ? 64 : 52) + plant.leak;

  /** Load by feeder, largest first: [name, kW]. */
  plant.feeders = () =>
    [
      ["Chiller", 118],
      ["Filling line", plant.running ? 86 : 14],
      ["Compressed air", airCompressorPower()],
      ["Pump P-101", Math.round(plant.pump().actualPower)],
      ["Lighting", 22],
    ].sort((a, b) => b[1] - a[1]);

  plant.totalPower = () => plant.feeders().reduce((total, [, power]) => total + power, 0);

  /** Makes a leak in the compressed air (kW), or closes it with 0. */
  plant.setLeak = (power, isLogged = false) => {
    plant.leak = power;
    plant.leakIsLogged = !!isLogged;
    if (power) {
      raiseAlarm("air", "Compressed air load above normal");
    } else {
      clearAlarm("air");
    }
    tellListeners();
  };

  /* ---------- alarms ---------- */

  const raiseAlarm = (id, text) => {
    if (!plant.alarms.some((alarm) => alarm.id === id && !alarm.cleared)) {
      plant.alarms.unshift({ id, text, time: plant.clock });
      plant.alarms.length = Math.min(plant.alarms.length, 5);
    }
  };
  const clearAlarm = (id) => {
    const alarm = plant.alarms.find((other) => other.id === id && !other.cleared);
    if (alarm) {
      alarm.cleared = plant.clock;
    }
  };

  /* ---------- machines ---------- */

  plant.machines = [
    { id: "FL-01", name: "Filler", source: "PLC" },
    { id: "CP-01", name: "Capper", source: "PLC" },
    { id: "LB-01", name: "Labeller", source: "PLC" },
    { id: "PL-01", name: "Palletiser robot", source: "PLC" },
    { id: "P-101", name: "Process water pump", source: "PLC and vibration sensor" },
    { id: "CH-01", name: "Chiller", source: "Modbus gateway" },
    { id: "AC-01", name: "Air compressor", source: "Modbus gateway" },
    { id: "BL-01", name: "Steam boiler", source: "PLC" },
  ];

  /** Name and colour of the states of a machine. */
  plant.STATES = {
    run: ["Running", COLORS.green],
    slow: ["Slow", COLORS.amber],
    stop: ["Stopped", COLORS.red],
    idle: ["Idle", COLORS.lightGrey],
  };

  /** A reading that swings a little around its normal value. */
  const swinging = (normal, slowness) => normal * (1 + Math.sin(plant.clock / slowness) * 0.012);

  const lineMachine = (id) => {
    const speed = plant.minutes[plant.minutes.length - 1].made;
    const { made, down } = plant.lineResult();
    const stop = plant.stops.find(({ open }) => open);
    const state = plant.running ? "run" : id === "FL-01" ? "stop" : "idle";
    return {
      state,
      rate: plant.running ? speed / 96 : 0,
      rows: [
        ["Speed now", speed + " bottles/min"],
        ["Made in 5 hours", made.toLocaleString()],
        ["Stopped in 5 hours", down + " min"],
        stop && ["Stopped for", stop.minutes + " min"],
        state === "idle" && ["Waiting for", "FL-01 Filler"],
      ].filter(Boolean),
    };
  };

  /** Readings of the machines beside the line. Each gives { state, rate, rows }. */
  const OTHER_MACHINES = {
    "P-101": () => {
      const { actual, expected, loss, actualPower, expectedPower } = plant.pump();
      return {
        state: loss > 8 ? "slow" : "run",
        rate: actual / expected,
        rows: [
          ["Efficiency", actual.toFixed(1) + "%"],
          ["Expected", expected + "%"],
          ["Extra power", (actualPower - expectedPower).toFixed(1) + " kW"],
          ["Vibration", plant.vibration().toFixed(1) + " mm/s"],
        ],
      };
    },
    "CH-01": () => ({
      state: "run",
      rate: 0.94,
      rows: [
        ["Load", swinging(118, 9).toFixed(0) + " kW"],
        ["Chilled water out", swinging(7.1, 14).toFixed(1) + " °C"],
        ["Return", swinging(12.3, 11).toFixed(1) + " °C"],
      ],
    }),
    "AC-01": () => ({
      state: plant.leak ? "slow" : "run",
      rate: plant.leak ? 0.7 : 0.92,
      rows: [
        ["Load", airCompressorPower() + " kW"],
        ["Header pressure", swinging(7.2, 8).toFixed(1) + " bar"],
      ],
    }),
    "BL-01": () => ({
      state: "slow",
      rate: 0.82,
      rows: [
        ["Steam pressure", swinging(7.6, 9).toFixed(1) + " bar"],
        ["Steam output", swinging(1.9, 12).toFixed(2) + " t/h"],
        ["Normal output", "2.30 t/h"],
      ],
    }),
  };

  /** Vibration of pump P-101 in mm/s. */
  plant.vibration = () => 1.6 + plant.wear * 6;

  /** Everything about a machine now: { id, name, source, state, rate, rows }. rate: 1 is normal speed or output. */
  plant.machine = (id) => {
    const machine = plant.machines.find((other) => other.id === id);
    const { state, rate, rows } = OTHER_MACHINES[id] ? OTHER_MACHINES[id]() : lineMachine(id);
    return {
      ...machine,
      state,
      rate,
      rows: [...rows, ["Rate against normal", Math.round(rate * 100) + "%"], ["Data source", machine.source]],
    };
  };

  /** What the colours in the 3D view mean: "status" or "rate". */
  plant.colorBy = "status";
  plant.shownState = ({ state, rate }) => {
    if (plant.colorBy === "status") {
      return state;
    }
    return rate >= 0.9 ? "run" : rate >= 0.75 ? "slow" : rate > 0 ? "stop" : "idle";
  };

  /* ---------- operator rounds ---------- */

  const OVERDUE_AFTER = 45;

  /** Checkpoints with their last reading. */
  plant.rounds = [
    ["B-201", "Boiler feed pump", "Bearing temperature", "°C", 35, 75, 58],
    ["TK-04", "Caustic tank", "Level", "%", 20, 90, 63],
    ["E-12", "Heat exchanger", "Outlet temperature", "°C", 60, 95, 81],
    ["FX-07", "Fire station", "Extinguisher pressure", "bar", 10, 18, 14],
  ].map(([id, name, question, unit, low, high, value], i) => ({
    id,
    name,
    question,
    unit,
    low,
    high,
    value,
    time: plant.clock - 12 - i * 9,
    by: "Operator " + ((i % 3) + 1),
    bad: false,
    remark: "",
  }));
  /** Readings that were logged since the page was opened, newest first. */
  plant.readingLog = [];

  plant.checkpoint = (id) => plant.rounds.find((round) => round.id === id);
  plant.isOverdue = ({ time }) => plant.clock - time > OVERDUE_AFTER;

  /** An operator logs a reading. */
  plant.logReading = (id, value, by, remark = "") => {
    const checkpoint = plant.checkpoint(id);
    const bad = value < checkpoint.low || value > checkpoint.high;
    Object.assign(checkpoint, { value, by, remark, bad, time: plant.clock });
    plant.readingLog.unshift({ id, value, by, remark, bad, time: plant.clock, unit: checkpoint.unit });
    plant.readingLog.length = Math.min(40, plant.readingLog.length);
    if (bad) {
      raiseAlarm("round-" + id, `${id} ${checkpoint.question.toLowerCase()} out of range`);
    } else {
      clearAlarm("round-" + id);
    }
    tellListeners();
  };

  /* ---------- fuel station ---------- */

  const tanks = [
    { name: "Diesel", capacity: 25000, litres: 14200, litresPerDay: 3500 },
    { name: "Petrol", capacity: 25000, litres: 9900, litresPerDay: 3300 },
    { name: "High octane", capacity: 12000, litres: 9100, litresPerDay: 900 },
  ];
  const stock = () => tanks.reduce((total, tank) => total + tank.litres, 0);

  plant.fuel = {
    tanks,
    openingStock: stock(),
    delivered: 0,
    sold: 0,
    day: 1,
    /** Cars served since the page was opened. */
    cars: 0,

    /** Days until a tank is empty. */
    daysOfCover: ({ litres, litresPerDay }) => litres / litresPerDay,

    /** Compares the measured stock with the books. difference is negative when fuel is missing. */
    compareWithBooks() {
      const measured = stock();
      const book = this.openingStock + this.delivered - this.sold;
      return { measured, book, difference: measured - book };
    },
    get isMissingFuel() {
      return this.compareWithBooks().difference < -150;
    },

    sell(tankNumber, litres) {
      const tank = tanks[tankNumber];
      const sold = Math.min(litres, tank.litres);
      tank.litres -= sold;
      this.sold += sold;
      this.check();
      return sold;
    },
    /** A tank lorry fills all tanks to 92%. */
    deliver() {
      for (const tank of tanks) {
        const litres = Math.max(0, tank.capacity * 0.92 - tank.litres);
        tank.litres += litres;
        this.delivered += litres;
      }
      this.check();
    },
    /** Fuel disappears from the diesel tank without a sale. */
    lose(litres) {
      tanks[0].litres = Math.max(0, tanks[0].litres - litres);
      this.check();
    },
    /** A whole day of sales. */
    sellOneDay() {
      this.day++;
      tanks.forEach((tank, i) => this.sell(i, tank.litresPerDay * (0.85 + Math.random() * 0.3)));
    },
    /** Starts new books with what is in the tanks now. */
    startNewBooks() {
      this.openingStock = stock();
      this.delivered = this.sold = 0;
      this.check();
    },

    check() {
      for (const tank of tanks) {
        if (this.daysOfCover(tank) < 2) {
          raiseAlarm("cover-" + tank.name, tank.name + ": under 2 days of cover");
        } else {
          clearAlarm("cover-" + tank.name);
        }
      }
      if (this.isMissingFuel) {
        raiseAlarm("loss", "Fuel missing from the tanks");
      } else {
        clearAlarm("loss");
      }
      tellListeners();
    },
  };

  /* ---------- time ---------- */

  /** One minute passes. */
  const tick = () => {
    plant.clock++;
    plant.minutes.push(oneMinute());
    plant.minutes.shift();
    const stop = plant.stops.find(({ open }) => open);
    if (stop) {
      stop.minutes++;
    }
    plant.oeeHistory.push(plant.lineResult().oee);
    plant.powerHistory.push(plant.totalPower() + between(-6, 6));
    if (plant.oeeHistory.length > HISTORY_LENGTH) {
      plant.oeeHistory.shift();
      plant.powerHistory.shift();
    }
    tellListeners();
  };

  const { oee } = plant.lineResult();
  for (let i = 0; i < HISTORY_LENGTH; i++) {
    plant.oeeHistory.push(oee + Math.sin(i / 9) * 0.012);
    plant.powerHistory.push(plant.totalPower() + between(-8, 8));
  }
  setInterval(() => {
    if (!document.hidden) {
      tick();
    }
  }, 1000);

  return plant;
})();
