/**
 * TOUR PLAYER: goes through a list of stops, shows the caption, speaks it and moves on.
 *
 * How the visitor gets to a stop is different on the two pages, so that is given as the function `travel`.
 *
 * A stop is { title, text, voiceKey, onStart?, onEnd?, seconds? }; both pages add what they need for travelling.
 */
window.TourPlayer = class TourPlayer {
  /**
   * @param {object} options
   * @param {VoicePlayer} options.voice
   * @param {{narr: boolean}} options.settings narr: whether the voice is on
   * @param {Function} options.saveSettings
   * @param {function(object, number, object): boolean} options.travel (stop, delta, tour) moves the visitor a little;
   *   returns true as soon as the caption may appear
   * @param {function(object, object): void} options.onStop (stop, tour) the caption of a stop appears
   * @param {function(object, object): void} options.onPicture (stop, tour) called for every picture during a stop
   * @param {function(object): void} options.onLeave (tour) the visitor leaves a stop, or the tour ends
   * @param {function(object): void} options.onEnd (tour) the tour is over
   */
  constructor(options) {
    Object.assign(this, options);
    /** The running tour, or null. */
    this.tour = null;

    const find = (id) => document.querySelector("#tour" + id);
    this.box = find("");
    this.title = find("-title");
    this.text = find("-text");
    this.count = find("-count");
    this.nextButton = find("-next");
    this.backButton = find("-back");
    this.pauseButton = find("-pause");
    this.voiceButton = find("-voice");
    this.nextButton.onclick = () => this.tour && this.move(1);
    this.backButton.onclick = () => this.tour && this.move(-1);
    this.pauseButton.onclick = () => this.tour && this.setPaused(!this.tour.isPaused);
    this.voiceButton.onclick = () => this.setVoice(!this.settings.narr);
    find("-end").onclick = () => this.end();
    this.showVoiceButton();
  }

  /**
   * Starts a tour.
   * @param {object[]} stops
   * @param {{startAt?: number, story?: object, onFinish?: Function}} options
   *   story: the story these stops belong to, onFinish: called when the last stop is done, not when it is broken off
   */
  play(stops, { startAt = 0, ...options } = {}) {
    this.end();
    this.tour = { ...options, stops, index: startAt, startedStops: [] };
    this.beginStop();
  }

  /** Forgets everything about the last stop; `travel` finds a fresh tour.way. */
  beginStop() {
    Object.assign(this.tour, {
      way: null,
      hasStartedEvent: false,
      isShown: false,
      isPaused: false,
      isTalking: false,
      secondsHere: 0,
      quietSeconds: 0,
      minimumSeconds: 6.5,
    });
  }

  get stop() {
    return this.tour && this.tour.stops[this.tour.index];
  }

  /** Goes some stops forward or back; after the last one the tour is finished. */
  move(steps) {
    const { tour, stop } = this;
    if (tour.isShown && stop.onEnd) {
      stop.onEnd();
    }
    this.voice.stop();
    this.box.hidden = true;
    this.onLeave(tour);
    tour.index = Math.max(0, tour.index + steps);
    if (tour.index < tour.stops.length) {
      this.beginStop();
      return;
    }
    this.end();
    if (tour.onFinish) {
      tour.onFinish();
    }
  }

  end() {
    const { tour } = this;
    if (!tour) {
      return;
    }
    this.tour = null;
    this.voice.stop();
    this.box.hidden = true;
    this.onLeave(tour);
    this.onEnd(tour);
  }

  /** Call for every picture while a tour is running. */
  update(delta) {
    const { tour, stop } = this;
    const hasArrived = this.travel(stop, delta, tour);
    if (!hasArrived || this.tour !== tour) {
      return;
    }
    if (!tour.isShown) {
      this.showStop();
    }
    if (!tour.isPaused) {
      tour.secondsHere += delta;
    }
    this.onPicture(stop, tour);

    if (tour.isTalking) {
      /* a sound that never ends must not hold up the tour */
      if (tour.secondsHere > 45) {
        this.voice.stop();
        tour.isTalking = false;
      }
      return;
    }
    tour.quietSeconds += delta;
    const timeToRead = stop.text.length / (this.settings.narr ? 20 : 13);
    const seconds = stop.seconds || Math.max(tour.minimumSeconds, timeToRead);
    if (!tour.isPaused && tour.secondsHere > seconds && tour.quietSeconds > 1.1) {
      this.move(1);
    }
  }

  /** Lets the event of the stop happen, for example "the line stops". travel() may do this before the caption. */
  startEvent() {
    const { tour, stop } = this;
    if (tour.hasStartedEvent) {
      return;
    }
    tour.hasStartedEvent = true;
    tour.startedStops.push(stop);
    if (stop.onStart) {
      stop.onStart();
    }
  }

  showStop() {
    const { tour, stop } = this;
    tour.isShown = true;
    this.startEvent();
    const isLast = tour.index === tour.stops.length - 1;
    this.title.textContent = stop.title;
    this.text.textContent = (this.settings.lang === "ur" && stop.textUrdu) || stop.text;
    this.count.textContent = `${tour.index + 1} of ${tour.stops.length}`;
    this.nextButton.textContent = isLast ? "Finish" : "Next";
    this.backButton.hidden = !tour.index;
    this.pauseButton.textContent = "Pause";
    this.box.hidden = false;
    this.onStop(stop, tour);
    this.speak();
  }

  speak() {
    const { tour, stop } = this;
    if (!this.settings.narr) {
      return;
    }
    tour.isTalking = true;
    this.voice.speak(stop.voiceKey, stop.text, () => {
      tour.isTalking = false;
      tour.quietSeconds = 0;
    });
  }

  setPaused(isPaused) {
    this.tour.isPaused = isPaused;
    this.pauseButton.textContent = isPaused ? "Continue" : "Pause";
    if (isPaused) {
      this.voice.pause();
    } else {
      this.voice.resume();
    }
  }

  setVoice(isOn) {
    this.settings.narr = isOn;
    this.saveSettings();
    this.showVoiceButton();
    if (!isOn) {
      this.voice.stop();
      if (this.tour) {
        this.tour.isTalking = false;
      }
    } else if (this.tour && this.tour.isShown) {
      this.speak();
    }
  }

  showVoiceButton() {
    const isOn = this.settings.narr;
    this.voiceButton.innerHTML = iconSVG(isOn ? "sound" : "mute");
    this.voiceButton.append(isOn ? "Voice on" : "Voice off");
    this.voiceButton.setAttribute("aria-pressed", String(isOn));
  }
};
