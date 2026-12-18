const KEY = 'jp1n';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private mode */ } };
const subs = new Set();
export const store = {
  get(k, d) { const v = read()[k]; return v === undefined ? d : v; },
  set(k, v) { const o = read(); o[k] = v; write(o); subs.forEach((f) => f(k, v)); },
  on(f) { subs.add(f); return () => subs.delete(f); }
};
export function markDone(id) {
  const done = new Set(store.get('done', []));
  if (done.has(id)) return false;
  done.add(id); store.set('done', [...done]);
  return true;
}
export const doneSet = () => new Set(store.get('done', []));
