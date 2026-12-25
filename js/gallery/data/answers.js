/**
 * OMNICHAT: scripted answers, calculated from the simulated plant. In the real product a language model finds the query;
 * here a few keywords do.
 */
window.OMNICHAT = (() => {
  const { COLORS, clockTime } = DRAW;

  const questions = [
    "How is the line doing right now?",
    "Why did we lose production today?",
    "Which feeder uses the most energy?",
    "Is pump P-101 healthy?",
    "What did the operators report today?",
    "Line kyun ruki thi?",
  ];

  const SQL = {
    downtime: `SELECT reason, SUM(minutes) AS minutes
FROM downtime
WHERE line = 'Line 1' AND ts > now() - 5h
GROUP BY reason ORDER BY minutes DESC`,
    badReadings: `SELECT asset, parameter, value, limit_high, logged_by, remark
FROM digital_log_entries
WHERE out_of_range = 1 AND ts > today()`,
    allReadings: `SELECT asset, parameter, value, limit_high, logged_by, remark
FROM digital_log_entries
WHERE ts > today()`,
    air: `SELECT e.kw, e.usual_kw, d.remark
FROM energy_live e LEFT JOIN digital_log_entries d
  ON d.asset = e.asset AND d.ts > today()
WHERE e.feeder = 'Compressed air'`,
    energy: `SELECT feeder, last(kw) AS kw
FROM energy_live
GROUP BY feeder ORDER BY kw DESC`,
    pump: `SELECT actual_kw, expected_kw, efficiency
FROM apx_pump WHERE asset = 'P-101'
ORDER BY ts DESC LIMIT 1`,
    oee: `SELECT availability, performance, quality, oee
FROM oee_shift WHERE line = 'Line 1'
ORDER BY ts DESC LIMIT 1`,
  };

  const largestLoss = () => PLANT.losses()[0] || ["no stop", 0];

  const lossesInUrdu = () => {
    const [reason, minutes] = largestLoss();
    const now = PLANT.running ? "Abhi line chal rahi hai." : "Line abhi bhi band hai.";
    const { down } = PLANT.lineResult();
    return {
      text: `Pichlay 5 ghanton mein line ${down} minute band rahi. Sab se bari wajah: ${reason}, ${minutes} minute. ${now}`,
      rows: PLANT.losses(),
      unit: "min",
      sql: SQL.downtime,
    };
  };

  const losses = () => {
    const [reason, minutes] = largestLoss();
    const { down } = PLANT.lineResult();
    const bottles = (down * 100).toLocaleString();
    const now = PLANT.running ? "" : " The line is stopped right now.";
    return {
      text: `The line was down for ${down} of the last 300 minutes, about ${bottles} bottles at rated speed. The largest cause was ${reason.toLowerCase()} at ${minutes} minutes.${now}`,
      rows: PLANT.losses(),
      unit: "min",
      sql: SQL.downtime,
    };
  };

  const fuel = () => {
    const { book, measured, difference } = PLANT.fuel.compareWithBooks();
    if (!PLANT.fuel.isMissingFuel) {
      return { text: "Nothing is missing. The measured tank stock matches the books." };
    }
    const missing = Math.round(-difference).toLocaleString();
    return {
      text: `${missing} litres are missing against the books. Opening stock plus deliveries minus sales is higher than the measured tank stock.`,
      rows: [
        ["Expected", Math.round(book)],
        ["Measured", Math.round(measured), COLORS.red],
      ],
      unit: "L",
    };
  };

  const operatorReports = () => {
    const bad = PLANT.rounds.filter((round) => round.bad);
    if (!bad.length) {
      const last = [...PLANT.rounds].sort((a, b) => b.time - a.time)[0];
      return {
        text: `All ${PLANT.rounds.length} checkpoints are within limits. The last entry is ${last.id} at ${clockTime(last.time)}.`,
        sql: SQL.allReadings,
      };
    }
    const { id, name, question, value, unit, low, high, by, time, remark } = bad[0];
    const limit = value > high ? high : low;
    const count = bad.length === 1 ? "One reading is" : bad.length + " readings are";
    return {
      text: `${count} out of range. ${id}, ${name.toLowerCase()}: ${question.toLowerCase()} ${value} ${unit}, limit ${limit} ${unit}. ${by} logged it at ${clockTime(time)} with the remark: ${remark || "none"}.`,
      rows: [
        ["Reading", value, COLORS.red],
        ["Limit", limit],
      ],
      unit,
      sql: SQL.badReadings,
    };
  };

  const compressedAir = () => {
    const usual = PLANT.running ? 64 : 52;
    if (!PLANT.leak) {
      const text = `Compressed air uses ${usual} kW, which is its usual load.`;
      return { text, rows: [["Now", usual]], unit: "kW" };
    }
    const now = usual + PLANT.leak;
    const cause = PLANT.leakIsLogged ? " The line operator logged a leak today: hose at the filler." : "";
    return {
      text: `Compressed air uses ${now} kW. Its usual load is ${usual} kW.${cause}`,
      rows: [
        ["Now", now, COLORS.red],
        ["Usual", usual],
      ],
      unit: "kW",
      sql: SQL.air,
    };
  };

  const energy = () => {
    const feeders = PLANT.feeders();
    const [name, power] = feeders[0];
    const total = PLANT.totalPower();
    const share = Math.round((power / total) * 100);
    return {
      text: `${name} is the largest load at ${power} kW, ${share}% of the plant total of ${total} kW.`,
      rows: feeders,
      unit: "kW",
      sql: SQL.energy,
    };
  };

  const pump = () => {
    const { actual, expected, loss, actualPower, expectedPower } = PLANT.pump();
    const efficiency = actual.toFixed(1);
    const extra = (actualPower - expectedPower).toFixed(1);
    return {
      text:
        loss > 8
          ? `Not performing as it should. P-101 runs at ${efficiency}% efficiency against ${expected}% expected and uses ${extra} kW extra. Plan an inspection.`
          : `Performance is close to expected: ${efficiency}% efficiency against ${expected}%. It uses ${extra} kW more than a new pump would.`,
      rows: [
        ["Actual", +actualPower.toFixed(1)],
        ["Expected", +expectedPower.toFixed(1), COLORS.grey],
      ],
      unit: "kW",
      sql: SQL.pump,
    };
  };

  const line = () => {
    const { availability, performance, quality, oee, made, rejected } = PLANT.lineResult();
    const percent = (share) => +(share * 100).toFixed(1);
    const state = PLANT.running ? "running" : "stopped";
    return {
      text: `The line is ${state}. OEE over the last 5 hours is ${(oee * 100).toFixed(1)}%, with ${made.toLocaleString()} bottles made and ${rejected.toLocaleString()} rejected.`,
      rows: [
        ["Availability", percent(availability)],
        ["Performance", percent(performance)],
        ["Quality", percent(quality)],
      ],
      unit: "%",
      sql: SQL.oee,
    };
  };

  /** Topics with the words that point to them. The first match wins, so special topics come first. */
  const TOPICS = [
    ["kyun kyu ruki band", lossesInUrdu],
    ["fuel diesel litre station", fuel],
    ["operator round logged reported check e-12 exchanger b-201 tk-04 fx-07", operatorReports],
    ["compressed air leak", compressedAir],
    ["why lose lost loss downtime stop reason", losses],
    ["energy feeder power kwh kw bijli electric", energy],
    ["pump p-101 p101 health asset", pump],
    ["line oee production doing bottle made quality reject availability performance", line],
  ];

  /**
   * Answers a question.
   * @returns {{text: string, rows?: Array, unit?: string, sql?: string}} rows are for a bar chart
   */
  const answer = (question) => {
    const asked = question.toLowerCase();
    const topic = TOPICS.find(([words]) => words.split(" ").some((word) => asked.includes(word)));
    if (topic) {
      return topic[1]();
    }
    return {
      text: "This demo only knows the filling line, plant energy, pump P-101, compressed air and the operator rounds. Try one of the questions below.",
    };
  };

  return { questions, answer };
})();
