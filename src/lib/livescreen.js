import { gsap } from 'gsap';
import { h, asset, reduced, sleep } from './dom.js';
import { icon } from './icons.js';
import { sparkle } from './fx.js';

/* Live Salesforce screen: real demo-org pixels with clickable regions mapped onto real UI elements.
   Hover = Salesforce-blue focus ring + spotlight + an SLDS-style popover anchored in the screen.
   Click = the action happens in place (goto another captured state, an HTML Lightning overlay, a toast, next stop).
   def = { start, states: { id: { img, regions: [{ id, r:[x,y,w,h], t, b, ai, cta, act }] } }, guide: [[state, regionId]], overlays: { name: (api) => el } }
   Coordinates are in the 1600 x 1000 capture space. */

const W = 1600, H = 1000;
const P = (v, t) => (v / t) * 100 + '%';
const CURSOR = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2.5v17.2l4.6-4.4 3 6.7 3.1-1.4-3-6.6 6.3-.4z" fill="#fff" stroke="#16325C" stroke-width="1.6" stroke-linejoin="round"/></svg>';

export function liveScreen(def, ctx, { onGuideEnd } = {}) {
  const root = h('div.ls', { 'data-noswipe': '', role: 'application', 'aria-label': 'Interactive Salesforce screen from the JAN-PRO demo org' });
  const frame = h('div.ls-frame');
  const ovLayer = h('div.ls-ov');
  const pop = h('div.ls-pop', { role: 'tooltip', hidden: true });
  const cursor = h('div.ls-cursor', { hidden: true, html: CURSOR });
  const coach = h('div.ls-coach', { hidden: true });
  const toastBox = h('div.ls-toasts', { 'aria-live': 'polite' });
  const fullBtn = h('button.ls-full-btn', { type: 'button', 'aria-label': 'Open full screen' }, icon('present'), h('span', 'Full screen'));
  root.append(frame, ovLayer, pop, toastBox, coach, cursor, fullBtn);

  const api = { flags: {}, root, ctx };
  let cur = null, guided = false, gi = 0, playing = false, finished = false;
  const regionEls = new Map();

  /* ---------- rendering ---------- */
  function render(id, { fade = true } = {}) {
    const st = def.states[id]; if (!st) return;
    cur = id; hidePop();
    const layer = h('div.ls-state', h('img.ls-img', { src: asset(st.img), alt: st.alt || 'Salesforce screen from the JAN-PRO demo org', draggable: 'false' }));
    regionEls.clear();
    st.regions.forEach((r) => {
      const b = h('button.ls-r', { type: 'button', style: { left: P(r.r[0], W), top: P(r.r[1], H), width: P(r.r[2], W), height: P(r.r[3], H) }, 'aria-label': r.t + (r.act ? ' (action)' : ''), class: r.act ? 'act' : '' });
      b.addEventListener('mousedown', (e) => e.preventDefault());
      b.addEventListener('mouseenter', () => { if (!playing) showPop(r, b); });
      b.addEventListener('focus', () => showPop(r, b));
      b.addEventListener('mouseleave', () => { if (!playing) hidePop(); });
      b.addEventListener('blur', () => { if (!playing) hidePop(); });
      b.addEventListener('click', (e) => { e.stopPropagation(); if (!playing) activate(r, b); });
      layer.appendChild(b); regionEls.set(r.id, { r, b });
    });
    const old = frame.querySelector('.ls-state');
    frame.appendChild(layer);
    if (old) {
      if (fade && !reduced()) { gsap.fromTo(layer, { opacity: 0 }, { opacity: 1, duration: .35 }); gsap.to(old, { opacity: 0, duration: .35, onComplete: () => old.remove() }); }
      else old.remove();
    }
    updateBeacon();
  }

  /* ---------- popover (SLDS-style, anchored to the element) ---------- */
  function showPop(r, b) {
    regionEls.forEach(({ b: x }) => x.classList.remove('ls-hot'));
    b.classList.add('ls-hot'); root.classList.add('spot');
    pop.className = 'ls-pop' + (r.ai ? ' ai' : '');
    pop.innerHTML = '';
    pop.append(...[
      h('div.ls-ph', h('span.ls-pi', icon(r.ai ? 'spark' : r.act ? 'arrow' : 'eye')), h('b', r.t)),
      r.b ? h('p', r.b) : null,
      r.act ? h('div.ls-pf', h('span.ls-click', icon('wheel')), r.cta || 'Click to try it') : null].filter(Boolean));
    pop.hidden = false;
    const rb = root.getBoundingClientRect(), eb = b.getBoundingClientRect();
    const pw = Math.min(320, rb.width * .6);
    pop.style.width = pw + 'px';
    const ph = pop.offsetHeight;
    let left = eb.left - rb.left + eb.width / 2 - pw / 2;
    left = Math.max(8, Math.min(rb.width - pw - 8, left));
    const below = eb.bottom - rb.top + 12, above = eb.top - rb.top - ph - 12;
    const useBelow = below + ph < rb.height - 6 || above < 6;
    let top = useBelow ? below : above;
    if (top + ph > rb.height - 6) top = Math.max(6, rb.height - ph - 6);
    pop.style.left = left + 'px'; pop.style.top = top + 'px';
    const nub = Math.max(14, Math.min(pw - 14, eb.left - rb.left + eb.width / 2 - left));
    pop.style.setProperty('--nub', nub + 'px');
    pop.classList.toggle('up', !useBelow);
  }
  function hidePop() {
    pop.hidden = true; root.classList.remove('spot');
    regionEls.forEach(({ b }) => b.classList.remove('ls-hot'));
  }

  /* ---------- actions ---------- */
  async function activate(r, b) {
    if (!r.act) { showPop(r, b); sparkle(b, 8); advance(r); return; }
    hidePop();
    ripple(b);
    const a = r.act;
    let res;
    if (typeof a === 'function') res = a(api, r);
    else if (a.goto) render(a.goto);
    else if (a.ov) res = api.overlay(a.ov, r);
    else if (a.toast) api.toast(a.toast[0], a.toast[1]);
    else if (a.route) ctx.go(a.route);
    advance(r);
    return res;
  }
  function ripple(b) {
    const rb = root.getBoundingClientRect(), eb = b.getBoundingClientRect();
    const d = h('span.ls-ripple', { style: { left: eb.left - rb.left + eb.width / 2 + 'px', top: eb.top - rb.top + eb.height / 2 + 'px' } });
    root.appendChild(d); setTimeout(() => d.remove(), 650);
  }

  /* ---------- api used by overlays ---------- */
  api.goto = (id) => render(id);
  api.state = () => cur;
  api.place = (el, [x, y, w, hh]) => { Object.assign(el.style, { left: P(x, W), top: P(y, H), width: w != null ? P(w, W) : '', height: hh != null ? P(hh, H) : '' }); return el; };
  api.overlay = (name, r) => {
    const make = def.overlays && def.overlays[name]; if (!make) return null;
    const el = make(api, r); if (!el) return null;
    el.classList.add('ls-o');
    ovLayer.appendChild(el); clampIn(el);
    if (!reduced()) gsap.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: .25 });
    return el;
  };
  api.add = (el, rect) => { el.classList.add('ls-o'); ovLayer.appendChild(rect ? api.place(el, rect) : el); return el; };
  function clampIn(el) {
    const rb = root.getBoundingClientRect(), eb = el.getBoundingClientRect();
    if (eb.right > rb.right - 6) el.style.left = Math.max(6, eb.left - rb.left - (eb.right - rb.right + 6)) + 'px';
    if (eb.bottom > rb.bottom - 6) el.style.top = Math.max(6, eb.top - rb.top - (eb.bottom - rb.bottom + 6)) + 'px';
  }
  api.clear = (sel) => ovLayer.querySelectorAll(sel || '.ls-o').forEach((x) => x.remove());
  api.toast = (kind, text) => {
    const t = h('div.ls-toast', { class: kind }, h('span.ls-ti', icon(kind === 'error' ? 'alert' : kind === 'success' ? 'check' : 'eye')), h('div', h('b', kind === 'error' ? 'We hit a snag.' : kind === 'success' ? 'Success' : 'Heads up'), h('span', text)), h('button', { type: 'button', 'aria-label': 'Close', onclick: () => t.remove() }, icon('close')));
    toastBox.appendChild(t);
    if (!reduced()) gsap.fromTo(t, { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: .3 });
    if (kind === 'error' && !reduced()) gsap.fromTo(t, { x: -6 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)', delay: .2 });
    setTimeout(() => t.remove(), kind === 'error' ? 6000 : 4200);
  };
  api.advanceIf = (stateId, regionId) => { const g = def.guide[gi]; if (guided && g && g[0] === stateId && g[1] === regionId) { gi++; updateBeacon(); } };

  /* ---------- guided mode ---------- */
  function advance(r) {
    const g = def.guide && def.guide[gi];
    if (!guided || !g) return;
    if (g[0] === cur || g[1] === r.id) { if (g[1] === r.id) { gi++; setTimeout(updateBeacon, 450); } }
  }
  function updateBeacon() {
    regionEls.forEach(({ b }) => { b.classList.remove('beacon'); b.removeAttribute('data-step'); });
    if (!guided) { coach.hidden = true; return; }
    const total = def.guide.length;
    if (gi >= total) { finish(); return; }
    const [sid, rid] = def.guide[gi];
    coach.hidden = false; coach.innerHTML = '';
    coach.append(h('span.ls-cn', `Click ${gi + 1} of ${total}`), h('span', sid === cur ? 'Follow the pulse' : 'Keep going'), h('button', { type: 'button', onclick: stopGuide }, 'Explore freely'));
    if (sid === cur && regionEls.has(rid)) { const { b } = regionEls.get(rid); b.classList.add('beacon'); b.dataset.step = gi + 1; }
  }
  function finish() {
    if (finished) { coach.hidden = true; return; }
    finished = true; guided = false;
    coach.hidden = false; coach.innerHTML = '';
    coach.append(h('span.ls-cn.ok', icon('check'), 'Done'), h('span', 'You just clicked through it in Salesforce.'), h('button', { type: 'button', onclick: () => { coach.hidden = true; } }, 'Close'));
    sparkle(coach, 30); ctx.complete('live');
    onGuideEnd && onGuideEnd();
    setTimeout(() => { coach.hidden = true; }, 6000);
  }
  function stopGuide() { guided = false; playing = false; updateBeacon(); }
  api.guide = () => {
    if (playing) return;
    guided = true; finished = false; gi = 0; api.clear(); api.flags = {};
    render(def.start, { fade: true });
    root.scrollIntoView && root.scrollIntoView({ block: 'nearest' });
    sparkle(root, 18);
  };

  /* ---------- show me: a ghost cursor clicks the path ---------- */
  api.showMe = async () => {
    if (playing) return;
    api.guide(); playing = true; root.classList.add('playing');
    cursor.hidden = false;
    const rb0 = root.getBoundingClientRect();
    cursor.style.left = rb0.width * .5 + 'px'; cursor.style.top = rb0.height * .55 + 'px';
    await sleep(500);
    while (playing && gi < def.guide.length) {
      const [sid, rid] = def.guide[gi];
      if (sid !== cur || !regionEls.has(rid)) break;
      const { r, b } = regionEls.get(rid);
      const rb = root.getBoundingClientRect(), eb = b.getBoundingClientRect();
      const tx = eb.left - rb.left + Math.min(eb.width * .5, 60), ty = eb.top - rb.top + eb.height * .5;
      await new Promise((res) => (reduced() ? (Object.assign(cursor.style, { left: tx + 'px', top: ty + 'px' }), res()) : gsap.to(cursor, { left: tx, top: ty, duration: .9, ease: 'power2.inOut', onComplete: res })));
      if (!playing) break;
      showPop(r, b); await sleep(r.act ? 1500 : 2200);
      if (!playing) break;
      const out = await activate(r, b);
      if (out && out.auto) { await sleep(700); await out.auto(); }
      if (!r.act) { gi = Math.max(gi, def.guide.findIndex((g) => g[1] === rid) + 1); updateBeacon(); }
      await sleep(1100);
    }
    playing = false; root.classList.remove('playing'); cursor.hidden = true; hidePop();
  };
  api.stop = () => { playing = false; root.classList.remove('playing'); cursor.hidden = true; };

  /* ---------- full screen ---------- */
  let holder = null, fullWrap = null;
  const onKey = (e) => { if (e.key === 'Escape') closeFull(); };
  function openFull() {
    holder = document.createComment('ls'); root.replaceWith(holder);
    fullWrap = h('div.ls-fullwrap', h('div.ls-fullbar', h('span', 'JAN-PRO demo org · interactive'), h('button', { type: 'button', onclick: closeFull }, icon('close'), 'Exit full screen')), root);
    document.body.appendChild(fullWrap); root.classList.add('is-full');
    fullBtn.querySelector('span').textContent = 'Exit'; addEventListener('keydown', onKey, true);
  }
  function closeFull() {
    if (!holder) return;
    root.classList.remove('is-full'); holder.replaceWith(root); fullWrap.remove(); holder = null;
    fullBtn.querySelector('span').textContent = 'Full screen'; removeEventListener('keydown', onKey, true);
  }
  fullBtn.addEventListener('click', (e) => { e.stopPropagation(); holder ? closeFull() : openFull(); });
  api.destroy = () => { api.stop(); closeFull(); };

  root.addEventListener('mouseleave', () => { if (!playing) hidePop(); });
  render(def.start, { fade: false });
  api.el = root;
  return api;
}
