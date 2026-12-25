/**
 * PAGE: how a page starts, and the clock that draws one picture after the other. The same for both 3D places.
 */
window.PAGE = (() => {
  /** Resolves when the browser has shown the page once and the fonts for the boards are there. */
  const readyToBuild = async (fonts) => {
    await new Promise((resolve) => {
      requestAnimationFrame(() => setTimeout(resolve, 0));
      setTimeout(resolve, 250); /* a page in a hidden tab draws nothing */
    });
    await Promise.allSettled(fonts.map((font) => document.fonts.load(font)));
  };

  const showProblem = () => {
    const text =
      "The 3D view did not start. Open this page in Chrome or Edge, and check that hardware acceleration is switched on.";
    document.body.classList.add("failed");
    document.querySelector(".welcome .row").replaceChildren(UI.paragraph(text));
  };

  /**
   * Builds the page. Whatever goes wrong on the way, the visitor reads what to do and the console has the details.
   * @param {string[]} fonts needed for the boards
   * @param {function(): Promise} build
   */
  const start = async (fonts, build) => {
    try {
      await readyToBuild(fonts);
      await build();
    } catch (error) {
      console.error("The page did not start.", error);
      showProblem();
    }
  };

  /** Calls a function at most every `seconds`. Give the result the time since the last picture. */
  const everyFew = (seconds, task) => {
    let waited = 0;
    return (delta) => {
      waited += delta;
      if (waited > seconds) {
        waited = 0;
        task();
      }
    };
  };

  /**
   * Keeps the time.
   * @param {function({seconds: number, delta: number, milliseconds: number}): void} drawPicture
   *   seconds since the start, seconds since the last picture (at most 0.05), and the same as really measured
   * @returns {{frame: function(number): void, start: function(): void}}
   */
  const createClock = (drawPicture) => {
    let lastTime = performance.now();
    let seconds = 0;
    const frame = (now) => {
      const milliseconds = now - lastTime;
      const delta = Math.max(0, Math.min(0.05, milliseconds / 1000));
      lastTime = now;
      seconds += delta;
      drawPicture({ seconds, delta, milliseconds });
    };
    const run = (now) => {
      /* the next picture is ordered first, so one that fails does not stop the page */
      if (!window.TEST_WITHOUT_CLOCK) {
        requestAnimationFrame(run);
      }
      frame(now);
    };
    const start = () =>
      requestAnimationFrame((now) => {
        lastTime = now;
        run(now);
      });
    return { frame, start };
  };

  /** Draws the icons of the buttons in the HTML file: data-ic="tour". */
  const showIcons = () => {
    for (const button of document.querySelectorAll("[data-ic]")) {
      button.insertAdjacentHTML("afterbegin", iconSVG(button.dataset.ic));
    }
  };

  return { start, everyFew, createClock, showIcons };
})();
