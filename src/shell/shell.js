import { gsap } from 'gsap';
import { h, $, reduced, asset } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { ring, sparkle, trail, celebrate, toast } from '../lib/fx.js';
import { openModal, modalOpen } from '../lib/modal.js';
import { store, markDone, doneSet } from '../lib/store.js';
import C from '../content.json';
import { initAnalytics, track, analyticsOn } from '../lib/analytics.js';

const views = new Map();
const built = new Set();
let current = null;       // view id
let currentParam = null;
let busy = false;
let presentTrack = null;

export function registerView(v) { views.set(v.id, v); }

/* ---------- routing ---------- */
const ROUTE_VIEW = { welcome: 'welcome', heard: 'heard', doors: 'doors', demand: 'journey', lead: 'journey', deal: 'journey', journey: 'journey', run: 'run', value: 'value', phase2: 'future', vision: 'vision', next: 'next', response: 'response', links: 'links' };
const ALIAS = { network: '#/run', 'today-tomorrow': '#/heard', future: '#/phase2', roadmap: '#/vision' };
const MAXSTOP = 7;
const chapterOf = (n) => C.chapters.find((c) => (c.stops || []).includes(n));
export function parseHash(hash = location.hash) {
  const path = hash.replace(/^#\/?/, '').replace(/\?.*$/, '');
  const [a, b] = path.split('/');
  if (!a) return { id: 'welcome', param: null };
  if (ALIAS[a]) return { alias: ALIAS[a] };
  if (a === 'journey') {
    const n = parseInt(b || '1', 10) || 1;
    if (n > MAXSTOP) return { alias: '#/run' };
    return { id: 'journey', param: Math.max(1, n) };
  }
  const ch = C.chapters.find((c) => c.id === a && c.stops);
  if (ch) return { id: 'journey', param: ch.stops[0] };
  let vid = ROUTE_VIEW[a];
  if (vid === 'run' && !views.has('run')) vid = 'network';
  return vid && views.has(vid) ? { id: vid, param: b || null } : { id: 'welcome', param: null };
}
function dockIdFor(id, param) {
  if (id === 'journey') { const ch = chapterOf(param); return ch ? ch.id : 'demand'; }
  return { future: 'phase2', value: 'run', network: 'run', doors: 'heard' }[id] || id;
}
export function go(route) { if (location.hash === route) onRoute(); else location.hash = route; }

function ensureBuilt(v) {
  if (built.has(v.id)) return;
  const el = h('section.view', { id: 'view-' + v.id, 'aria-label': v.label || v.id, class: v.dark ? 'dark' : '' });
  $('#views').appendChild(el);
  v.el = el;
  v.build(el, ctx);
  built.add(v.id);
}

async function onRoute() {
  const r = parseHash();
  if (r.alias) { location.replace(r.alias); return; }
  const { id, param } = r;
  const next = views.get(id);
  ensureBuilt(next);
  if (current === id) {
    if (param !== currentParam) { currentParam = param; updateDock(); track('view', { view: dockIdFor(id, param), path: location.hash.replace(/\?.*$/, '') }); next.enter && next.enter(param, ctx, true); }
    return;
  }
  if (busy) { busy = false; }
  const prev = current ? views.get(current) : null;
  current = id; currentParam = param;
  track('view', { view: dockIdFor(id, param), path: location.hash.replace(/\?.*$/, '') || '#/' });
  document.body.classList.toggle('dark-foot', !!next.dark);
  updateDock();
  next.enter && next.enter(param, ctx, false);
  if (!prev) { next.el.classList.add('is-active'); return; }
  busy = true;
  await wipe(prev.el, next.el);
  prev.leave && prev.leave(ctx);
  busy = false;
  next.el.focus && next.el.setAttribute('tabindex', '-1');
}

/* ---------- squeegee transition ---------- */
export function wipe(fromEl, toEl, { dir = 1 } = {}) {
  return new Promise((resolve) => {
    toEl.classList.add('is-entering');
    const stage = $('#stage').getBoundingClientRect();
    const blade = $('#blade');
    if (reduced()) {
      gsap.fromTo(toEl, { opacity: 0 }, { opacity: 1, duration: .25, onComplete: done });
      return;
    }
    blade.style.display = 'block';
    const o = { p: 0 };
    let lastTrail = 0;
    gsap.to(o, {
      p: 1, duration: .85, ease: 'power2.inOut',
      onUpdate() {
        const pct = o.p * 100;
        toEl.style.clipPath = dir > 0 ? `inset(0 ${100 - pct}% 0 0)` : `inset(0 0 0 ${100 - pct}%)`;
        const x = dir > 0 ? stage.left + stage.width * o.p : stage.right - stage.width * o.p;
        blade.style.transform = `translateX(${x - (dir > 0 ? 40 : 6)}px)` + (dir > 0 ? '' : ' scaleX(-1)');
        const now = performance.now();
        if (now - lastTrail > 28) { lastTrail = now; trail(x - 20 * dir, stage.top + Math.random() * stage.height); }
      },
      onComplete: done
    });
    function done() {
      toEl.style.clipPath = ''; toEl.style.opacity = '';
      toEl.classList.remove('is-entering'); toEl.classList.add('is-active');
      fromEl.classList.remove('is-active');
      blade.style.display = 'none';
      resolve();
    }
  });
}

/* ---------- dock ---------- */
function dockOrder() {
  const lens = lensOn() && C.lenses.find((l) => l.id === store.get('lens'));
  const base = C.dock.map((d) => d.id);
  if (!lens) return base;
  const ordered = lens.order.filter((id) => base.includes(id));
  return ordered.concat(base.filter((id) => !ordered.includes(id)));
}
function buildDock() {
  const dock = $('#dock');
  dock.innerHTML = '';
  const list = h('div.dock-list');
  const lens = lensOn() && C.lenses.find((l) => l.id === store.get('lens'));
  const hiViews = lens ? new Set(lens.order.slice(1, 4)) : new Set();
  for (const id of dockOrder()) {
    const d = C.dock.find((x) => x.id === id);
    const a = h('a', { href: d.route, 'data-id': d.id, class: hiViews.has(d.id) ? 'lens-hi' : '' }, icon(d.icon), h('span', d.label));
    list.appendChild(a);
  }
  dock.append(
    h('div.dock-logo', h('img', { src: asset('assets/brand/janpro-white.png'), alt: 'JAN-PRO' })),
    list,
    h('div.dock-foot', 'Use ← → keys')
  );
  updateDock();
}
const lensOn = () => C.meta.lenses !== false;
function updateDock() {
  const cur = dockIdFor(current, currentParam);
  document.querySelectorAll('#dock a').forEach((a) => {
    if (a.dataset.id === cur) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/* ---------- topbar ---------- */
let meterRing, meterPct;
function buildTopbar() {
  const tb = $('#topbar');
  meterRing = ring(28, 4);
  meterPct = h('b', '0%');
  const lensBtn = h('button.chip-btn', { type: 'button', 'aria-label': 'Choose your lens', onclick: openLensPicker }, icon('eye'), h('span.lbl', lensLabel()));
  lensBtn.id = 'lens-btn';
  tb.append(
    h('div.lockup', h('img.jp', { src: asset('assets/brand/janpro-logo-color.png'), alt: 'JAN-PRO Cleaning & Disinfecting' }), h('span.x', '×'), h('img.sf', { src: asset('assets/brand/salesforce-logo.png'), alt: 'Salesforce' })),
    h('div.tri', h('i'), h('i'), h('i')),
    h('div.top-right',
      lensOn() ? lensBtn : null,
      h('button.chip-btn.meter-btn', { type: 'button', 'aria-label': 'Spotless meter: your progress', onclick: openMeter }, meterRing, h('span.lbl', C.meter.label), meterPct),
      h('button.chip-btn', { type: 'button', 'aria-label': 'Present mode (P)', onclick: () => togglePresent() }, icon('present'), h('span.lbl', 'Present'))
    )
  );
  updateMeter();
}
const lensLabel = () => { const l = C.lenses.find((x) => x.id === store.get('lens')); return l ? 'Lens: ' + l.label : 'Choose a lens'; };
const meterIds = () => Object.keys(C.meter.items);
function updateMeter() {
  const d = doneSet(); const ids = meterIds();
  const n = ids.filter((i) => d.has(i)).length; const p = n / ids.length;
  meterRing.set(p); meterPct.textContent = Math.round(p * 100) + '%';
}
function openMeter() {
  const d = doneSet(); const ids = meterIds();
  const all = ids.every((i) => d.has(i));
  const list = h('ul.meter-list', ids.map((i) => h('li', { class: d.has(i) ? 'on' : '' }, icon(d.has(i) ? 'check' : 'spark'), h('span', C.meter.items[i]))));
  openModal({
    title: all ? C.meter.done : C.meter.title, cls: 'narrow',
    body: h('div', all ? h('p.lead', { style: { marginBottom: '14px' } }, C.meter.doneBody) : null, list, h('div', { style: { marginTop: '16px' } }, h('button.btn.small', { onclick: shareLink }, icon('link'), C.meter.share)))
  });
}
function shareLink() {
  const url = location.href.split('#')[0];
  (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast(C.meter.copied), () => toast(url, 'link'));
}
export function complete(id, el) {
  track('interact', { id });
  if (!markDone(id)) { if (el) sparkle(el, 18); return; }
  updateMeter();
  if (el) sparkle(el, 40);
  toast(C.meter.items[id] ? `${C.meter.items[id]} ✓` : C.wheel.done, 'spark');
  if (meterIds().every((i) => doneSet().has(i))) setTimeout(() => { celebrate(); openMeter(); }, 900);
}

/* ---------- lens ---------- */
export function setLens(id) {
  store.set('lens', id);
  buildDock();
  const b = $('#lens-btn .lbl'); if (b) b.textContent = lensLabel();
}
function openLensPicker() {
  const m = openModal({
    title: C.welcome.lensQ, cls: 'narrow',
    body: h('div.lens-grid', C.lenses.map((l) => h('button.lens-card', { type: 'button', class: store.get('lens') === l.id ? 'on' : '', onclick: () => { setLens(l.id); m.close(); toast('Lens set: ' + l.label, 'eye'); } }, h('b', l.label), h('span', l.blurb))))
  });
}

/* ---------- keyboard + swipe ---------- */
function step(delta) {
  if (presentTrack) {
    const r = presentTrack.routes; let i = r.indexOf(location.hash || '#/'); if (i < 0) i = -1;
    const n = Math.max(0, Math.min(r.length - 1, i + delta));
    updatePresentBar(n); go(r[n]); return;
  }
  const v = views.get(current);
  if (v && v.step && v.step(delta)) return; // view handled internally
  const order = dockOrder(); const i = order.indexOf(dockIdFor(current, currentParam));
  const nid = order[(i + delta + order.length) % order.length];
  const d = C.dock.find((x) => x.id === nid);
  go(d.route);
}
function isTyping(e) { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
function onKey(e) {
  if (modalOpen() || isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key === 'p' || e.key === 'P') togglePresent();
  else if (e.key === 'Escape' && presentTrack) togglePresent(false);
  else if (/^[1-9]$/.test(e.key)) { const id = dockOrder()[parseInt(e.key, 10) - 1]; if (id) go(C.dock.find((x) => x.id === id).route); }
}
function swipe() {
  let x0 = null, y0 = 0, t0 = 0;
  const st = $('#stage');
  st.addEventListener('touchstart', (e) => {
    if (e.target.closest('[data-noswipe], input, textarea, iframe, .modal')) { x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now();
  }, { passive: true });
  st.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6 && Date.now() - t0 < 700) step(dx < 0 ? 1 : -1);
    x0 = null;
  }, { passive: true });
}

/* ---------- present mode ---------- */
let pbar;
export function togglePresent(force) {
  const on = force ?? !document.body.classList.contains('present');
  document.body.classList.toggle('present', on);
  if (on) {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    presentTrack = C.present.tracks[0];
    pbar = h('div.present-bar',
      h('select', { 'aria-label': 'Present track', onchange: (e) => { presentTrack = C.present.tracks.find((t) => t.id === e.target.value); updatePresentBar(0); go(presentTrack.routes[0]); } },
        C.present.tracks.map((t) => h('option', { value: t.id }, t.label))),
      h('button', { 'aria-label': 'Previous', onclick: () => step(-1) }, '←'),
      h('span.count'),
      h('button', { 'aria-label': 'Next', onclick: () => step(1) }, '→'),
      h('span', { style: { opacity: .7 } }, C.present.help),
      h('button', { 'aria-label': 'Exit present mode', onclick: () => togglePresent(false) }, 'Esc'));
    document.body.appendChild(pbar);
    updatePresentBar(Math.max(0, presentTrack.routes.indexOf(location.hash)));
  } else {
    presentTrack = null; pbar && pbar.remove();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
}
function updatePresentBar(i) { if (pbar) pbar.querySelector('.count').textContent = `${i + 1} / ${presentTrack.routes.length}`; }

/* ---------- footer ---------- */
function buildFoot() {
  $('#foot').append(h('span.pill', C.meta.prepared));
  if (analyticsOn() && C.meta.analytics.note) $('#foot').append(h('span.pill.privacy', C.meta.analytics.note));
}

export const ctx = { go, complete, setLens, wipe, togglePresent, track, get lens() { return store.get('lens'); } };

export function startShell() {
  initAnalytics();
  buildDock(); buildTopbar(); buildFoot(); swipe();
  addEventListener('hashchange', onRoute);
  addEventListener('keydown', onKey);
  store.on(() => updateMeter());
  onRoute();
  if (new URLSearchParams(location.search).has('present')) setTimeout(() => togglePresent(true), 400);
}
