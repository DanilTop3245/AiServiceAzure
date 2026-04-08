class SessionManager {
  constructor() {
    this.sessions = new Map();
  }

  getOrCreate(userId) {
    if (!this.sessions.has(userId)) {
      this.sessions.set(userId, {
        language: "uk",
        lastText: "",
        lastTranslatedText: "",
        lastSearch: null,
        pendingAction: null
      });
    }
    return this.sessions.get(userId);
  }

  update(userId, patch) {
    const current = this.getOrCreate(userId);
    const next = { ...current, ...patch };
    this.sessions.set(userId, next);
    return next;
  }
}

module.exports = { SessionManager };

