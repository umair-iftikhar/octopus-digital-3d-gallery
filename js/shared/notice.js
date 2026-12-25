/**
 * NOTICE: the first thing a visitor sees. This is a personal hobby project, not an official website.
 */
window.NOTICE = (() => {
  const SEEN_KEY = "odl-notice";
  const waiting = [];
  let accepted = false;
  try {
    accepted = sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    /* storage is switched off: show the notice every time */
  }

  const dialog = document.createElement("dialog");
  dialog.id = "notice";
  dialog.setAttribute("aria-labelledby", "nt-h");
  dialog.innerHTML = `
    <h2 id="nt-h">This is not an official website</h2>
    <p class="nt-lead">It is a personal hobby project by Umair Iftikhar, Manager Presales at Octopus Digital.</p>
    <p>I built this 3D gallery on my own, alongside my job, to learn and to show how industrial software works. It is not published or endorsed by Octopus Digital, and nothing here speaks for the company.</p>
    <ul>
      <li>The plants, people, readings and stories are simulated or simplified.</li>
      <li>Product names, logos and photos belong to their owners.</li>
      <li>For official information, visit <a href="https://octopusdtl.com/" target="_blank" rel="noopener">octopusdtl.com</a>.</li>
    </ul>
    <div class="nt-row"><button type="button" id="nt-ok">I understand, continue</button></div>`;
  const continueButton = dialog.querySelector("#nt-ok");

  const show = () => {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
    if (!dialog.open) {
      dialog.showModal();
    }
    continueButton.focus();
  };

  /** Small label that stays on the screen and opens the notice again. */
  const label = document.createElement("button");
  label.type = "button";
  label.id = "nt-tag";
  label.textContent = "Unofficial hobby project by Umair Iftikhar";
  label.onclick = show;
  document.body.append(dialog, label);

  /* only the button closes the notice, and keys must not reach the 3D view behind it */
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  for (const type of ["keydown", "keyup"]) {
    dialog.addEventListener(type, (event) => event.stopPropagation());
  }
  continueButton.onclick = () => {
    dialog.close();
    accepted = true;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* fine, it is only shown again next time */
    }
    waiting.splice(0).forEach((callback) => callback());
  };

  /** Calls back once the visitor has read the notice. Anything that starts by itself waits for this. */
  const whenAccepted = (callback) => {
    if (accepted) {
      callback();
    } else {
      waiting.push(callback);
    }
  };

  if (!accepted) {
    show();
  }
  return { show, whenAccepted };
})();
