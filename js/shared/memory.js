/**
 * MEMORY: what the gallery and the gas field remember together: my list, the visitor's details, the settings.
 *
 * Everything stays in the browser of this computer (localStorage). Opened as a plain file, some browsers give every
 * page its own storage; then window.name, which stays with the browser tab, carries the small things over. On a website
 * window.name is not used, because the next website in the same tab could read it.
 */
window.MEMORY = (() => {
  const PREFIX = "odl-";
  const TAB_PREFIX = "odl1:";
  /** What a new visitor starts without. Settings stay. */
  const VISITOR_KEYS = ["liked", "gasliked", "lead", "seen", "gasseen", "notes", "company"];
  /** Small enough to be carried along in window.name. */
  const CARRIED_KEYS = [...VISITOR_KEYS, "set"];

  const isPlainFile = location.protocol === "file:";
  let carried = {};
  try {
    if (isPlainFile && window.name.startsWith(TAB_PREFIX)) {
      carried = JSON.parse(window.name.slice(TAB_PREFIX.length));
    }
  } catch {
    carried = {};
  }
  const saveInTab = () => {
    if (isPlainFile) {
      window.name = TAB_PREFIX + JSON.stringify(carried);
    }
  };

  /** Reads a value; `fallback` when there is none. Storage can be switched off in a browser, so nothing here may fail. */
  const get = (key, fallback) => {
    try {
      const stored = localStorage.getItem(PREFIX + key);
      if (stored != null) {
        return JSON.parse(stored);
      }
    } catch {
      /* use what the tab carries */
    }
    return key in carried ? JSON.parse(JSON.stringify(carried[key])) : fallback;
  };

  /** Saves a value. Returns false when the browser did not take it, for example because it is full. */
  const set = (key, value) => {
    if (CARRIED_KEYS.includes(key)) {
      carried[key] = value;
      saveInTab();
    }
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };

  /** Forgets the visitor, so the next person starts fresh. */
  const forgetVisitor = () => {
    for (const key of VISITOR_KEYS) {
      delete carried[key];
      try {
        localStorage.removeItem(PREFIX + key);
      } catch {
        /* nothing was stored */
      }
    }
    saveInTab();
  };

  /** Calls back when another tab changed something, or when the back button brought this page back. */
  const onChange = (callback) => {
    addEventListener("storage", ({ key }) => {
      if (!key || key.startsWith(PREFIX)) {
        callback();
      }
    });
    addEventListener("pageshow", ({ persisted }) => {
      if (persisted) {
        callback();
      }
    });
  };

  return { get, set, forgetVisitor, onChange };
})();
