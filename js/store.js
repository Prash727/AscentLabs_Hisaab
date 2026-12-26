// The only file that holds state or touches localStorage.
const Store = (() => {
  const KEY = "hisaab:v1";
  let state = { groups: [], active: null };
  let problem = "";
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (!Array.isArray(data.groups)) throw new Error("bad data");
        state = data;
      } catch {
        localStorage.setItem(KEY + ":backup", raw);
        problem = "Saved data was unreadable. A backup copy was kept.";
      }
    }
  } catch {
    problem = "This browser is blocking storage, so changes will not be saved.";
  }

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  return {
    uid,
    get state() { return state; },
    get problem() { return problem; },
    get group() { return state.groups.find(g => g.id === state.active); },
    // Every change goes through here, so it is always saved.
    update(change) {
      change(state);
      try { localStorage.setItem(KEY, JSON.stringify(state)); }
      catch { problem = "Could not save. Storage is full or blocked."; }
    },
  };
})();
