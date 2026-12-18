import { gsap } from 'gsap';
import { h, s, asset, clamp, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, ring, countTo, celebrate } from '../lib/fx.js';
import C from '../content.json';

const F = C.future;
const STOPS = [...F.scenes, { t: '9:30 AM', h: 33.5, title: F.runways.title, body: '', kind: 'runways' }];
const H0 = 17, H1 = 33.5;
const NMAX = 6; // STOPS.length - 1
const hourAt = (v) => { const i = Math.min(NMAX - 1, Math.floor(v)); const k = v - i; return STOPS[i].h + (STOPS[i + 1].h - STOPS[i].h) * k; };

const SKY = [ // hour, top, bottom
  [17, '#2B3F8C', '#E8892B'], [18.5, '#1B2A6B', '#7B4A8C'], [20, '#071747', '#1B2A6B'], [24, '#000A2A', '#04154A'],
  [29, '#020D33', '#0A2266'], [30.5, '#2A3F8F', '#E9A15C'], [31.5, '#3C77C9', '#F4C27F'], [33.5, '#5FB2E8', '#DDF0FB']
];
const lerp = (a, b, k) => a + (b - a) * k;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; };
function sky(hr) {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [h0, t0, b0] = SKY[i], [h1, t1, b1] = SKY[i + 1];
    if (hr <= h1) { const k = (hr - h0) / (h1 - h0); return [mix(t0, t1, k), mix(b0, b1, k)]; }
  }
  return [SKY.at(-1)[1], SKY.at(-1)[2]];
}

function frameEmbed(src, kind) {
  const f = h('iframe', { src: asset(src), title: kind === 'phone' ? 'CBO mobile app (concept, interactive)' : 'Client portal with AI agent (concept, interactive)', loading: 'lazy' });
  const box = h('div.ifr-scale', f);
  const fit = () => { const w = box.clientWidth; if (w) f.style.transform = `scale(${w / 1440})`; };
  new ResizeObserver(fit).observe(box);
  const tip = h('span.embed-tip', icon('wheel'), kind === 'phone' ? 'Live mockup: tap anything, keys 1–5 switch screens' : 'Live mockup: click the suggestions or type a question');
  if (kind === 'phone') return h('div.embed-wrap', h('div.embed-stage', box), tip);
  return h('div.embed-wrap', h('div.browser.embed-browser', h('div.bar', h('i'), h('i'), h('i'), h('div.url', 'portal.jan-pro.com · Bayshore Pediatrics')), h('div.body', box)), tip);
}

function offerScene(ctx) {
  const O = F.offer;
  const cards = O.cbos.map((c, i) => h('div.offer-cbo', { 'data-i': i }, h('div.oc-av', c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')), h('div', h('b', c.name), h('span', c.why)), h('div.oc-score', h('strong', c.score), h('span', 'match')), h('span.oc-state')));
  const send = h('button.btn.green.small', { type: 'button' }, icon('bolt'), O.send);
  const accept = h('button.btn.small', { type: 'button', hidden: true }, icon('check'), O.accept);
  const out = h('div.offer-out', { role: 'status', 'aria-live': 'polite' });
  send.onclick = () => {
    send.hidden = true;
    cards.forEach((c, i) => setTimeout(() => { c.classList.add('sent'); c.querySelector('.oc-state').textContent = 'Offer sent'; }, i * 220));
    setTimeout(() => { accept.hidden = false; accept.focus(); }, 800);
  };
  accept.onclick = () => {
    accept.hidden = true;
    cards.forEach((c, i) => {
      if (i === 0) { c.classList.add('won'); c.querySelector('.oc-state').textContent = 'Accepted'; sparkle(c, 30); }
      else { c.classList.add('filled'); c.querySelector('.oc-state').textContent = O.filled; }
    });
    out.textContent = O.won; ctx.complete('offer');
  };
  return h('div.sc-offer.card', h('div.offer-job', icon('star'), h('div', h('b', O.job), h('span', O.need))), h('div.offer-list', cards), h('div.offer-actions', send, accept), out);
}
function completeScene() {
  const done = h('strong', '0'), miss = h('strong', '0');
  const el = h('div.sc-complete.card',
    h('div.scm-h', icon('moon'), h('b', 'Maria Delgado CBO · December activity'), h('span.badge.illus', 'Illustrative')),
    h('div.scm-grid', h('div', done, h('span', 'cleans completed')), h('div', miss, h('span', 'missed, with reasons'))),
    h('div.scm-bar', h('i')),
    h('button.btn.small', { type: 'button', onclick: (e) => { e.currentTarget.textContent = 'Confirmed ✓'; sparkle(e.currentTarget, 20); } }, 'Confirm December activity'));
  el.play = () => { countTo(done, 186, { dur: 1400, from: 0 }); countTo(miss, 2, { dur: 1400, from: 0 }); };
  return el;
}
function misScene() {
  const r = ring(140, 12);
  const t = h('strong.mis-t', '60:00');
  const el = h('div.sc-mis.card',
    h('div.mis-case', icon('alert'), h('div', h('b', 'Misclean · Exam rooms 2 and 4'), h('span', 'Bayshore Pediatrics · Tampa Bay ops queue'))),
    h('div.mis-ring', r, h('div.mis-c', t, h('span', '1-hour milestone'))),
    h('div.mis-steps', ['Case created from the portal chat', 'Routed to Tampa Bay ops', 'CBO notified', 'Re-clean scheduled'].map((s2) => h('span', icon('check'), s2))));
  el.play = () => {
    r.set(0, '#78BE21');
    const o = { k: 0 };
    gsap.to(o, { k: 1, duration: reduced() ? .01 : 2.4, ease: 'power1.out', onUpdate() { r.set(o.k * .38); const left = 60 - o.k * 23; t.textContent = `${Math.floor(left)}:${String(Math.round((left % 1) * 60)).padStart(2, '0')}`; },
      onComplete() { t.textContent = 'Done'; el.querySelector('.mis-c span').textContent = 'Resolved in 23 min'; sparkle(r, 24); } });
    el.querySelectorAll('.mis-steps span').forEach((x, i) => gsap.fromTo(x, { opacity: 0, x: -10 }, { opacity: 1, x: 0, delay: .3 + i * .45 }));
  };
  return el;
}
function revenueScene() {
  const bars = [['1st Appointment', 32], ['Site Visit Complete', 48], ['Proposal Generated', 26], ['Closed Won', 64]];
  const el = h('div.sc-rev',
    h('div.rev-req.card', icon('sms'), h('div', h('b', 'Special request'), h('span', '“Can we get a strip-and-wax quote for the lobby?”'), h('em', 'From the portal chat · Bayshore Pediatrics'))),
    h('div.rev-arrow', icon('arrow')),
    h('div.rev-opp.card', h('div.ro-h', icon('bolt'), h('b', 'New opportunity'), h('span.badge.ok', 'Service → Sales')), h('div.ro-name', 'Bayshore Pediatrics · Floor Stripping & Waxing'), h('div.ro-pipe', bars.map(([l, v]) => h('div.ro-row', h('span', l), h('div.ro-bar', h('i', { 'data-w': v })))))));
  el.play = () => {
    gsap.fromTo(el.querySelector('.rev-opp'), { opacity: 0, x: 40 }, { opacity: 1, x: 0, delay: .5, duration: .6 });
    el.querySelectorAll('.ro-bar i').forEach((b, i) => gsap.fromTo(b, { width: 0 }, { width: b.dataset.w + '%', delay: .9 + i * .15, duration: .8, ease: 'power3.out' }));
  };
  return el;
}
function runwaysScene() {
  return h('div.sc-run', F.runways.items.map((r) => h('div.run-card.glass', h('div.run-ico', icon(r.icon)), h('h3', r.title), h('p', r.body))));
}

export default {
  id: 'future', label: 'The night shift', dark: true,
  build(el, ctx) {
    this.ctx = ctx; this.cache = {}; this.cur = -1;
    const bg = h('div.ns-sky'); this.bg = bg;
    const stars = h('div.ns-stars'); this.stars = stars;
    const orb = h('div.ns-orb'); this.orb = orb;
    const copy = h('div.ns-copy'); this.copy = copy;
    const vis = h('div.ns-vis'); this.vis = vis;
    const knob = h('button.ns-knob', { type: 'button', role: 'slider', 'aria-label': 'Time of night', 'aria-valuemin': 0, 'aria-valuemax': NMAX }, icon('moon'));
    this.knob = knob;
    const track = h('div.ns-track', { 'data-noswipe': '' },
      h('div.ns-line'),
      STOPS.map((st, i) => h('button.ns-tick', { type: 'button', style: { left: (i / NMAX) * 100 + '%' }, onclick: () => this.goTo(i, true) }, h('span', st.t))),
      knob);
    this.track = track;
    el.appendChild(h('div.view-inner.ns', bg, stars, orb,
      h('div.ns-head', h('div', h('div.kicker', F.kicker), h('h2.h-lg', F.title)), h('p.ns-frame', F.frame)),
      h('div.ns-main', copy, vis),
      h('div.ns-bottom', h('div.ns-hint', icon('moon'), F.scrub), track, h('p.ns-fls', C.meta.forward))));
    // stars
    for (let i = 0; i < 70; i++) stars.appendChild(h('i', { style: { left: Math.random() * 100 + '%', top: Math.random() * 60 + '%', animationDelay: Math.random() * 3 + 's', opacity: .3 + Math.random() * .7 } }));
    // drag
    let drag = false, moved = 0;
    const fromX = (x) => { const r = track.getBoundingClientRect(); return clamp((x - r.left) / r.width, 0, 1) * NMAX; };
    track.addEventListener('pointerdown', (e) => { if (e.target.closest('.ns-tick')) return; drag = true; moved = 0; track.setPointerCapture(e.pointerId); this.setPos(fromX(e.clientX)); });
    track.addEventListener('pointermove', (e) => { if (!drag) return; moved++; this.setPos(fromX(e.clientX)); });
    track.addEventListener('pointerup', () => { if (!drag) return; drag = false; this.snap(); if (moved > 4) ctx.complete('night'); });
    knob.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); this.goTo(Math.min(STOPS.length - 1, this.cur + 1), true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); this.goTo(Math.max(0, this.cur - 1), true); }
    });
    this.setPos(0); this.goTo(0, false);
  },
  setPos(v) {
    this.v = v; const hr = hourAt(v); this.hr = hr;
    this.knob.style.left = (v / NMAX) * 100 + '%';
    this.knob.setAttribute('aria-valuenow', v.toFixed(2));
    this.knob.setAttribute('aria-valuetext', STOPS[Math.round(v)].t);
    const [t, b] = sky(hr);
    this.bg.style.background = `linear-gradient(180deg, ${t} 0%, ${b} 100%)`;
    const night = hr > 19.5 && hr < 30;
    this.stars.style.opacity = night ? 1 : (hr <= 19.5 ? (hr - 17) / 2.5 : Math.max(0, 1 - (hr - 30) * 1.2));
    // orb arc: moon until 30, then sun
    const day = hr >= 30;
    const kk = day ? (hr - 30) / 3.5 : (hr - 17) / 13;
    this.orb.classList.toggle('sun', day);
    this.orb.style.left = 6 + kk * 82 + '%';
    this.orb.style.top = 26 - Math.sin(kk * Math.PI) * 18 + '%';
    this.knob.innerHTML = ''; this.knob.appendChild(icon(day ? 'sun' : 'moon'));
    const i = Math.round(v);
    if (i !== this.cur) this.show(i);
  },
  snap() { this.goTo(Math.round(this.v), true); },
  goTo(i, anim) {
    if (!anim || reduced()) { this.setPos(i); return; }
    const o = { v: this.v };
    gsap.to(o, { v: i, duration: .6, ease: 'power2.out', onUpdate: () => this.setPos(o.v) });
  },
  show(i) {
    this.cur = i; const st = STOPS[i];
    this.copy.innerHTML = '';
    this.copy.append(...[h('div.ns-time', st.t), h('h3.h-md', st.title), st.body ? h('p', st.body) : null, st.kind !== 'runways' ? h('span.badge.illus', 'Phase 2 concept · illustrative') : h('p', 'Phase 1 builds the foundation. These are the runways it opens up.')].filter(Boolean));
    let v = this.cache[st.kind];
    if (!v) {
      if (st.kind === 'cbo') v = frameEmbed('embeds/cbo-app.html', 'phone');
      else if (st.kind === 'portal') v = frameEmbed('embeds/portal-chat.html', 'browser');
      else if (st.kind === 'offer') v = offerScene(this.ctx);
      else if (st.kind === 'complete') v = completeScene();
      else if (st.kind === 'misclean') v = misScene();
      else if (st.kind === 'revenue') v = revenueScene();
      else v = runwaysScene();
      this.cache[st.kind] = v;
    }
    Array.from(this.vis.children).forEach((c) => c.remove());
    this.vis.appendChild(v);
    if (!reduced()) gsap.fromTo(v, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .45, ease: 'power2.out' });
    if (v.play) v.play();
    if (!reduced()) gsap.fromTo(this.copy.children, { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: .06, duration: .4 });
  },
  step(d) {
    const n = this.cur + d;
    if (n < 0 || n >= STOPS.length) return false;
    this.goTo(n, true); return true;
  }
};
