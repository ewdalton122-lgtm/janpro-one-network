import C from '../content.json';

/* Cookieless viewer reporting (Umami). Off unless a website ID is configured, the page is on the public host,
   and the visitor has not set Do Not Track. Per-recipient links carry an opaque code (?r=k7x2); names never appear here. */

const CFG = (C.meta && C.meta.analytics) || {};
let enabled = false, ready = false;
const queue = [];

function recipient() {
  try {
    const q = new URLSearchParams(location.search).get('r');
    if (q && /^[a-z0-9]{2,12}$/i.test(q)) sessionStorage.setItem('jp-r', q.toLowerCase());
    return sessionStorage.getItem('jp-r') || 'direct';
  } catch (e) { return 'direct'; }
}

export function initAnalytics() {
  const dnt = navigator.doNotTrack === '1' || window.doNotTrack === '1';
  const host = location.hostname;
  if (!CFG.websiteId || dnt || window.__JP_PRIVATE__ || !(CFG.hosts || ['github.io']).some((x) => host.endsWith(x))) return false;
  enabled = true;
  const s = document.createElement('script');
  s.defer = true; s.src = CFG.src || 'https://cloud.umami.is/script.js';
  s.dataset.websiteId = CFG.websiteId;
  s.dataset.autoTrack = 'false';
  s.dataset.doNotTrack = 'true';
  s.onload = () => { ready = true; track('visit', { landing: location.hash || '#/' }); queue.splice(0).forEach(([n, d]) => send(n, d)); };
  document.head.appendChild(s);
  return true;
}

function send(name, data) {
  try { window.umami && window.umami.track(name, data); } catch (e) { /* never break the page */ }
}

export function track(name, data = {}) {
  if (!enabled) return;
  const payload = { r: recipient(), ...data };
  if (!ready) { queue.push([name, payload]); return; }
  send(name, payload);
}

/** Report 25/50/100% milestones for a video element. */
export function trackVideo(v, id) {
  if (!enabled) return;
  const hit = new Set();
  track('video_play', { video: id });
  v.addEventListener('timeupdate', () => {
    if (!v.duration) return;
    const p = v.currentTime / v.duration;
    for (const m of [25, 50, 100]) if (p >= (m === 100 ? .97 : m / 100) && !hit.has(m)) { hit.add(m); track('video_progress', { video: id, pct: m }); }
  });
}

export const analyticsOn = () => enabled;
