export function io() {
  const events = new Map();
  window.socket = {
    connect() {},
    disconnect() { events.clear(); },
    io: { on() {}, off() {} },
    on(name, callback) {
      if (!events.has(name)) events.set(name, new Set());
      events.get(name).add(callback);
    },
    off(name, callback) { events.get(name)?.delete(callback); },
    emit(name, payload) { events.get(name)?.forEach(fn => fn(payload)); },
  };
  return window.socket;
}
