/**
 * VISIT: what a visitor has seen so far, for the passport and for the report of the presenter.
 *
 * Things are remembered by name: "room:hall", "demo:omnioee", "story:3", "scen:line", "site:gas", "asset".
 */
window.VISIT = (() => {
  const visit = {
    seen: MEMORY.get("seen", []),
    notes: MEMORY.get("notes", ""),
    /** Seconds by room. */
    secondsIn: {},
  };

  /** What gives a stamp in the passport: [name to remember, title, icon]. */
  const stamps = () => [
    ...Object.entries(APP.world.rooms).map(([id, { name }]) => ["room:" + id, name, id]),
    ...GALLERY.products.map(({ id, name }) => ["demo:" + id, name, id]),
  ];
  const hasSeen = (thing) => visit.seen.includes(thing);
  visit.stamps = () => stamps().map(([thing, title, icon]) => ({ title, icon, isDone: hasSeen(thing) }));

  visit.markSeen = (thing) => {
    if (hasSeen(thing)) {
      return;
    }
    visit.seen.push(thing);
    MEMORY.set("seen", visit.seen);
    if (stamps().every(([stamp]) => hasSeen(stamp))) {
      UI.toast("Passport complete. You have seen the whole gallery.");
    }
  };

  /** A room counts as seen after two seconds. */
  visit.spendTime = (roomId, seconds) => {
    visit.secondsIn[roomId] = (visit.secondsIn[roomId] || 0) + seconds;
    if (visit.secondsIn[roomId] > 2) {
      visit.markSeen("room:" + roomId);
    }
  };

  visit.setNotes = (notes) => {
    visit.notes = notes;
    MEMORY.set("notes", notes);
  };

  visit.startFresh = () => {
    ENQUIRY.startFresh();
    Object.assign(visit, { seen: [], notes: "", secondsIn: {} });
  };

  return visit;
})();
