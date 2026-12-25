/**
 * FIELD TOURS: how a tour moves through the gas field, and what it shows besides the caption.
 *
 * The field is large, so the picture fades between two stops instead of walking all the way. Some stops begin with a
 * short look from above (`viewFrom`).
 */
window.createFieldTours = ({ view, visitor, settings, viewingPlace, freePlace, setMode, EYE_HEIGHT }) => {
  const { angleTowards, shortestTurn, smoothing } = NAVIGATION;
  const $ = (selector) => document.querySelector(selector);
  const curtain = $("#cut");
  const stage = new StoryStage((question) => GAS.answer(question).text);

  const OVERVIEW_SECONDS = 5.75;
  const CAPTION_AFTER = 1.1;

  const setCurtain = (isClosed, title) => {
    if (title !== undefined) {
      curtain.querySelector("b").textContent = title;
    }
    curtain.className = isClosed ? "on" : "";
  };

  /** Stands a little behind the place of the stop, looking at the subject; the visitor then moves closer. */
  const standBehind = (stop, tour, distanceBehind) => {
    const [x, z] = viewingPlace(stop, tour.story && stop.lookAt[2] < 30 ? 1.5 : 0);
    const dx = x - stop.lookAt[0];
    const dz = z - stop.lookAt[2];
    const distance = Math.hypot(dx, dz) || 1;
    const place = freePlace(x + (dx / distance) * distanceBehind, z + (dz / distance) * distanceBehind);
    Object.assign(visitor, { x: place[0], z: place[1], eyeHeight: EYE_HEIGHT, pitch: 0 });
    visitor.yaw = angleTowards(stop.lookAt[0] - visitor.x, stop.lookAt[2] - visitor.z);
    return [x, z];
  };

  /** Looks from above: from the first point of viewFrom to the second. */
  const beginOverview = ([x, y, z, toX, toY, toZ]) => {
    Object.assign(visitor, { x, z, eyeHeight: y });
    visitor.yaw = angleTowards(toX - x, toZ - z);
    visitor.pitch = Math.atan2(toY - y, Math.hypot(toX - x, toZ - z)) - 0.12;
  };

  /** Height of the picture that the caption covers, less the strip of a story at the top. */
  const coveredHeight = (tour) => {
    const caption = $("#tour");
    return (caption.hidden ? 230 : caption.offsetHeight + 24) - (tour.story ? 84 : 0);
  };

  const moveCloser = (stop, delta, tour) => {
    const change = smoothing(1.35, delta);
    visitor.x += (tour.way.goal[0] - visitor.x) * change;
    visitor.z += (tour.way.goal[1] - visitor.z) * change;
    visitor.eyeHeight += (EYE_HEIGHT - visitor.eyeHeight) * change;

    /* look past the card at the right side, and lift the subject above the caption */
    const dx = stop.lookAt[0] - visitor.x;
    const dz = stop.lookAt[2] - visitor.z;
    const besideCard = stop.card && innerWidth > 900 && !stop.question ? 0.24 : 0;
    visitor.yaw += shortestTurn(angleTowards(dx, dz) - besideCard - visitor.yaw) * Math.min(1, delta * 2.6);
    const halfPicture = Math.tan((view.camera.fov * Math.PI) / 360);
    const lift = Math.atan((coveredHeight(tour) / innerHeight) * halfPicture);
    const pitch = Math.atan2(stop.lookAt[1] + 0.15 - visitor.eyeHeight, Math.hypot(dx, dz)) - lift;
    visitor.pitch += (pitch - visitor.pitch) * Math.min(1, delta * 3);
  };

  /** One step of the way to a stop; see TourPlayer. */
  const travel = (stop, delta, tour) => {
    if (!tour.way) {
      tour.way = { seconds: 0, goal: null, isShowingOverview: false };
      setCurtain(true, stop.title);
    }
    const { way } = tour;
    way.seconds += delta;

    if (!way.goal) {
      if (way.seconds < 0.42) {
        return false;
      }
      way.goal = standBehind(stop, tour, 2.2);
      const wasSeenBefore = tour.story && tour.stops.findIndex((s) => s.viewFrom === stop.viewFrom) < tour.index;
      if (stop.viewFrom && !wasSeenBefore) {
        way.isShowingOverview = true;
        tour.minimumSeconds = 9.5;
        beginOverview(stop.viewFrom);
      }
      player.startEvent(); /* the event of a story begins while the picture is dark */
    }

    if (way.isShowingOverview) {
      visitor.x += Math.cos(visitor.yaw) * delta * 0.22;
      visitor.z -= Math.sin(visitor.yaw) * delta * 0.22;
      setCurtain(way.seconds < 0.85 || way.seconds > OVERVIEW_SECONDS - 0.45, way.seconds > 2 ? "" : undefined);
      if (way.seconds > OVERVIEW_SECONDS) {
        way.isShowingOverview = false;
        standBehind(stop, tour, 1.6);
      }
    } else {
      moveCloser(stop, delta, tour);
      const isJustAfterOverview = way.seconds > OVERVIEW_SECONDS && way.seconds < OVERVIEW_SECONDS + 0.2;
      setCurtain(way.seconds < 0.85 || (tour.minimumSeconds > 9 && isJustAfterOverview));
    }
    return way.seconds > CAPTION_AFTER;
  };

  /** The caption appears: show the status of the product and the parts of a story. */
  const showStop = (stop, tour) => {
    $("#tour-tag").replaceChildren(
      ...(stop.status
        ? [
            GAS.statusPill(stop.status),
            UI.element("span", {}, stop.products.map((id) => GAS.PRODUCT_NAMES[id]).join(", ")),
          ]
        : []),
    );
    $("#tour-open").hidden = !!tour.story;
    stage.show(stop, tour.index, tour.story);
  };

  const player = new TourPlayer({
    voice: new VoicePlayer({
      file: "assets/voice-gas-field.js",
      recordings: () => window.VOICE_GAS,
      onBlocked: () => {
        UI.toast("Click once on the page to hear the voice", 6000);
        addEventListener("pointerdown", () => player.stop && player.tour.isShown && player.speak(), { once: true });
      },
    }),
    settings,
    saveSettings: () => MEMORY.set("set", { ...MEMORY.get("set", {}), narr: settings.narr }),
    travel,
    onStop: showStop,
    onPicture: (stop, tour) => stage.draw(tour.secondsHere),
    onLeave: () => {
      stage.clear();
      setCurtain(false);
    },
    onEnd: (tour) => {
      if (tour.story) {
        GAS.backToNormal();
      }
      if (document.body.dataset.mode === "tour") {
        setMode("walk");
      }
    },
  });

  $("#tour-open").onclick = () => player.stop && PANELS.station(player.stop.station);
  return Object.assign(player, { stage });
};
