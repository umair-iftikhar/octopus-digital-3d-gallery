/**
 * What OmniChat and OmniDocs answer in the gas field. The answers are calculated from the simulated readings;
 * there is no AI model behind this demo.
 */
(() => {
  const { COLORS } = DRAW;

  GAS.questions = [
    "Which well needs attention?",
    "How much gas are we producing?",
    "Is the amine unit stable?",
    "How deep is the rig now?",
    "Where is the gas pressure low?",
  ];

  const lowestRegions = (inUrdu) => {
    const LIMIT = 20;
    const rows = GAS.regions
      .map((name, i) => [name, GAS.region(i)])
      .sort((a, b) => a[1] - b[1])
      .slice(0, 4);
    const [name, pressure] = rows[0];
    const isLow = pressure < LIMIT;
    const text = inUrdu
      ? `Sab se kam pressure ${name} mein hai: ${pressure} psig.` +
        (isLow ? " Yeh limit 20 psig se neeche hai." : " Koi region limit 20 psig se neeche nahi.")
      : `The lowest region is ${name} with ${pressure} psig.` +
        (isLow ? " That is under the limit of 20 psig." : " No region is under the limit of 20 psig.");
    return { text, rows, unit: "psig" };
  };

  const wellsThatNeedAttention = () => {
    const { pressure, flow, isLow } = GAS.well(GAS.wells[6]);
    if (isLow) {
      return {
        text: `W-07. Wellhead pressure fell to ${pressure.toLocaleString()} psig from about 2,180, and flow is ${flow} MMscfd. The other 11 wells are steady.`,
        rows: [
          ["Now", pressure, COLORS.red],
          ["Usual", 2180],
        ],
        unit: "psig",
      };
    }
    return {
      text: "None right now. All 12 wells are inside their limits. W-08 has the lowest pressure, which is normal for that well.",
      rows: GAS.wells.slice(5, 9).map((well) => [well.id, GAS.well(well).pressure]),
      unit: "psig",
    };
  };

  const production = () => {
    const isLow = GAS.wells.some((well) => GAS.well(well).isLow);
    return {
      text:
        `The field makes ${GAS.totalFlow().toFixed(1)} MMscfd from 12 wells.` +
        (isLow ? " W-07 is low, so the total is below normal." : ""),
      rows: GAS.wells
        .map((well) => [well.id, GAS.well(well).flow])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4),
      unit: "MMscfd",
    };
  };

  const amineUnit = () => {
    const risk = Math.round(GAS.foamRisk);
    const pressureDrop = (2.6 + GAS.foamRisk * 0.05).toFixed(1);
    const isRisky = GAS.foamRisk > 33;
    return {
      text: isRisky
        ? `Not fully. Foaming severity on absorber B is ${risk} of 100, a ${GAS.foamRisk >= 75 ? "red" : "yellow"} alert. Pressure drop is ${pressureDrop} psi.`
        : `Yes. Foaming severity is ${risk} of 100 and the pressure drop is ${pressureDrop} psi.`,
      rows: [["Severity", risk, isRisky ? COLORS.red : COLORS.blue]],
      unit: "of 100",
    };
  };

  const rig = () => {
    const { depth, weightOnBit, pumpPressure, hookLoad } = GAS.rig();
    return {
      text:
        `The bit is at ${depth.toLocaleString()} metres. Weight on bit is ${weightOnBit} klb and standpipe pressure is ${pumpPressure.toLocaleString()} psi.` +
        (GAS.helmet ? " There is one open safety alert on the rig floor." : ""),
      rows: [["Hook load", hookLoad]],
      unit: "klb",
    };
  };

  /**
   * Answers a question by the words in it.
   * @param {string} question English or Roman Urdu
   * @returns {{text: string, rows?: Array, unit?: string}} rows are [name, number, colour] for a bar chart
   */
  GAS.answer = (question) => {
    const words = question.toLowerCase();
    const has = (...parts) => parts.some((part) => words.includes(part));
    if (has("pressure low", "pressure kahan", "city", "region", "sensor", "market", "kam hai")) {
      return lowestRegions(has("kahan", "kam"));
    }
    if (has("well", "attention", "kuan")) {
      return wellsThatNeedAttention();
    }
    if (has("produc", "gas are", "how much", "sales")) {
      return production();
    }
    if (has("amine", "foam", "stable")) {
      return amineUnit();
    }
    if (has("rig", "deep", "depth", "drill")) {
      return rig();
    }
    return {
      text: "This demo knows the wells, production, the amine unit, the rig and the city network. Try one of the questions below.",
    };
  };

  /** Questions to the manuals: [question, answer, source]. Example texts, not for real work. */
  GAS.docs = [
    [
      "What do I do when accumulator pressure drops?",
      "Close the supply to the remote panel, check the hydraulic lines for leaks, then start the second charge pump. Do not continue drilling until the pressure is back in range.",
      "BOP control unit manual, section 4.2",
    ],
    [
      "How often is the top drive wash pipe checked?",
      "Every tour, together with the gear oil level.",
      "Top drive service manual, section 7.1",
    ],
    [
      "Which oil goes into the mud pump gear end?",
      "The grade in the lubrication table, for the season. Change it after the hours in the same table.",
      "Mud pump manual, section 3.4",
    ],
  ];
})();
