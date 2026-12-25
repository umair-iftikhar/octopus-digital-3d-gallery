/**
 * GALLERY TOURS: how a tour moves through the rooms. The visitor walks to every stop; in stories, a long way is cut
 * short with a dark picture, so nobody loses the thread.
 */
window.createGalleryTours = ({ world, visitor, settings, saveSettings, routes, setMode, onTalking, EYE_HEIGHT }) => {
  const { angleTowards, shortestTurn, smoothing } = NAVIGATION;
  const curtain = document.querySelector("#cut");
  const stage = new StoryStage((question) => OMNICHAT.answer(question).text);

  const LONG_WAY = 13;
  const CUT_SECONDS = { dark: 0.45, light: 1.15 };

  const setCurtain = (title) => {
    if (title) {
      curtain.querySelector("b").textContent = title;
    }
    curtain.className = title ? "on" : "";
  };

  /** Plans the way to a stop. */
  const planWay = (stop, tour) => {
    const corners = routes.find([visitor.x, visitor.z], stop.standAt);
    const places = [[visitor.x, visitor.z], ...corners];
    const length = corners.reduce((sum, [x, z], i) => sum + Math.hypot(x - places[i][0], z - places[i][1]), 0);
    const isCutShort = !!tour.story && length > LONG_WAY;
    if (isCutShort) {
      setCurtain(world.rooms[stop.room].name);
    }
    return { corners, places, speed: 0, maxSpeed: Math.min(6.2, 3 + length / 16), cutSeconds: isCutShort ? 0 : null };
  };

  /** Jumps to a few steps before the stop while the picture is dark. Returns true as long as it is dark. */
  const cutShort = (stop, way, delta) => {
    const wasDark = way.cutSeconds >= CUT_SECONDS.dark;
    way.cutSeconds += delta;
    if (!wasDark && way.cutSeconds >= CUT_SECONDS.dark) {
      const [goalX, goalZ] = way.places[way.places.length - 1];
      const [fromX, fromZ] = way.places[way.places.length - 2];
      const distance = Math.hypot(goalX - fromX, goalZ - fromZ) || 1;
      const share = Math.min(distance, 3.2) / distance;
      visitor.x = goalX + (fromX - goalX) * share;
      visitor.z = goalZ + (fromZ - goalZ) * share;
      visitor.yaw = angleTowards(stop.lookAt[0] - visitor.x, stop.lookAt[2] - visitor.z);
      visitor.pitch = 0;
      way.corners = [[goalX, goalZ]];
    }
    if (way.cutSeconds < CUT_SECONDS.light) {
      return true;
    }
    way.cutSeconds = null;
    setCurtain("");
    return false;
  };

  /** Walks a little further. Returns the angle to look at on the way, or null close to the goal. */
  const walkOn = (way, delta) => {
    const isLastCorner = way.corners.length === 1;
    const [x, z] = way.corners[0];
    const dx = x - visitor.x;
    const dz = z - visitor.z;
    const distance = Math.hypot(dx, dz);
    if (distance < (isLastCorner ? 0.1 : 0.35)) {
      way.corners.shift();
      return isLastCorner ? null : walkOn(way, delta);
    }
    const slowDown = isLastCorner ? 0.5 + distance * 1.7 : Infinity;
    way.speed = Math.min(way.maxSpeed, way.speed + delta * 3.5, slowDown);
    const step = Math.min(distance, way.speed * delta);
    visitor.x += (dx / distance) * step;
    visitor.z += (dz / distance) * step;
    return !isLastCorner || distance > 1.7 ? angleTowards(dx, dz) : null;
  };

  /** One step of the way to a stop; see TourPlayer. */
  const travel = (stop, delta, tour) => {
    tour.way = tour.way || planWay(stop, tour);
    const { way } = tour;
    if (way.cutSeconds !== null && cutShort(stop, way, delta)) {
      return false;
    }
    let yaw = way.corners.length ? walkOn(way, delta) : null;
    let pitch = 0;
    if (yaw === null) {
      const dx = stop.lookAt[0] - visitor.x;
      const dz = stop.lookAt[2] - visitor.z;
      yaw = angleTowards(dx, dz);
      pitch = Math.atan2(stop.lookAt[1] - EYE_HEIGHT, Math.hypot(dx, dz)) - (tour.story ? 0.07 : 0);
    }
    const change = smoothing(3, delta);
    visitor.yaw += shortestTurn(yaw - visitor.yaw) * change;
    visitor.pitch += (pitch - visitor.pitch) * change;
    return !way.corners.length;
  };

  /** Leaves the plant as it was before the tour. */
  const tidyUp = ({ story, startedStops }) => {
    if (story) {
      story.backToNormal();
    } else if (!PLANT.running && startedStops.some(({ onStart }) => onStart)) {
      PLANT.toggleLine();
    }
  };

  const player = new TourPlayer({
    voice: new VoicePlayer({ file: "assets/voice-gallery.js", recordings: () => window.VOICE, onTalking }),
    settings,
    saveSettings,
    travel,
    onStop: (stop, tour) => stage.show(stop, tour.index, tour.story),
    onPicture: (stop, tour) => stage.draw(tour.secondsHere),
    onLeave: () => {
      stage.clear();
      setCurtain("");
    },
    onEnd: (tour) => {
      tidyUp(tour);
      if (document.body.dataset.mode === "tour") {
        setMode("walk");
      }
    },
  });
  return Object.assign(player, { stage });
};
