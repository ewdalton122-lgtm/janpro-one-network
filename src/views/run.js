import { gsap } from 'gsap';
import { h, s, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, illus } from '../lib/fx.js';
import { buildMap, city, cityNames, DEMO_OFFICES, HQ, WEB, arcPath, ORG, resolveZip, routeOnMap } from '../lib/map.js';
import { buildHub } from '../lib/hub.js';
import { askChange } from '../lib/askchange.js';
import { openBeatClock } from '../games/beatclock.js';
import { openWheel } from '../wheel/index.js';
import { device, playWalkthrough } from './journey.js';
import CH from '../data/walkthrough-chapters.json';
import C from '../content.json';

const R = C.run, N = C.network, J = C.journey;
const CHAP = C.chapters.find((c) => c.id === 'run');
const STEPS = R.steps.filter((x) => !x.route);

/* ---------- step 1: corporate, live (journey stop 8) ---------- */
function corpStep(ctx) {
  const st = J.stops[7];
  const chap = CH.chapters.find((c) => c.stop === 8);
  return h('div.j-panel.run-corp',
    h('div.j-copy',
      h('h2.h-lg', st.title),
      h('div.j-chips', st.chips.map((c) => h('span.badge', c))),
      h('div.j-block', h('h3', J.happening), h('p', st.happening)),
      h('div.j-block.matters', h('h3', J.matters), h('p', st.matters)),
      h('div.j-ctas',
        h('button.btn.green', { type: 'button', onclick: () => openWheel(st.wheel, ctx) }, icon('wheel'), J.wheel),
        chap ? h('button.btn.ghost', { type: 'button', onclick: () => playWalkthrough(chap.t) }, icon('play'), J.watch) : null),
      illus()),
    h('div.j-device', { class: st.device }, device(st)));
}

/* ---------- step 3: the live network map (tomorrow only) ---------- */
function mapStep(ctx) {
  const m = buildMap({ cls: 'm-tomorrow' });
  const hub = city(HQ);
  cityNames.forEach((n) => {
    if (n === HQ) return;
    const [x, y] = city(n); const demo = DEMO_OFFICES.includes(n);
    m.g.arcs.appendChild(s('path', { d: arcPath(hub, [x, y], .16), class: 'arc' + (demo ? ' demo' : '') }));
    const ng = s('g', { class: 'node' + (demo ? ' demo' : ''), tabindex: demo ? 0 : -1, 'data-name': n, role: demo ? 'button' : null, 'aria-label': demo ? `${n} office details` : null }, s('circle', { cx: x, cy: y, r: demo ? 8 : 5, class: 'n' }));
    if (demo) { const t = s('text', { x: x + 12, y: y + 4, class: 'lbl' }); t.textContent = n.replace(' CA', '').replace(' Metro', ''); ng.appendChild(t); }
    m.g.nodes.appendChild(ng);
  });
  m.g.nodes.append(s('circle', { cx: hub[0], cy: hub[1], r: 46, fill: 'url(#hubGlow)', class: 'hub-glow' }), s('circle', { cx: hub[0], cy: hub[1], r: 13, class: 'hub' }));
  const hl = s('text', { x: hub[0] + 18, y: hub[1] + 28, class: 'hub-lbl' }); hl.textContent = 'HQ · ' + N.hub; m.g.labels.appendChild(hl);
  const web = s('g', { class: 'web' }, s('circle', { cx: WEB[0], cy: WEB[1], r: 20 }));
  const wt = s('text', { x: WEB[0], y: WEB[1] + 40, 'text-anchor': 'middle' }); wt.textContent = N.web; web.appendChild(wt); m.g.labels.appendChild(web);

  const card = h('div.node-card', { role: 'status', 'aria-live': 'polite' });
  const wrap = h('div.map-wrap', { 'data-noswipe': '' }, h('div.map-layer.tomorrow', m.svg), h('div.map-legend', h('span'), N.legend), card);
  const showCard = (n, x, y) => {
    const o = ORG.offices[n]; if (!o) return;
    card.innerHTML = '';
    card.append(h('div.nc-top', h('b', `${n} office`), h('span.badge.illus', 'Illustrative')),
      h('div.nc-grid', h('div', h('strong', o.zips), h('span', 'ZIPs')), h('div', h('strong', o.clients), h('span', 'clients')), h('div', h('strong', o.cbos), h('span', 'CBOs'))),
      h('div.nc-status', { class: o.status === 'Balanced' ? 'ok' : (o.status.includes('CBOs') ? 'warn' : 'info') }, 'CBO balance: ' + o.status),
      h('div.nc-sla', icon('clock'), 'Speed to lead tracked against a 60-minute SLA'));
    const r = wrap.getBoundingClientRect(); const sv = m.svg.getBoundingClientRect();
    const px = (x / 1000) * sv.width + sv.left - r.left, py = (y / 757) * sv.height + sv.top - r.top;
    card.style.left = Math.min(r.width - 250, Math.max(8, px + 16)) + 'px';
    card.style.top = Math.min(r.height - 170, Math.max(8, py - 40)) + 'px';
    card.classList.add('show');
  };
  m.g.nodes.querySelectorAll('.node.demo').forEach((g) => {
    const n = g.dataset.name; const [x, y] = city(n);
    const on = () => showCard(n, x, y); const off = () => card.classList.remove('show');
    g.addEventListener('mouseenter', on); g.addEventListener('focus', on); g.addEventListener('click', on);
    g.addEventListener('mouseleave', off); g.addEventListener('blur', off);
  });

  const zipIn = h('input', { type: 'text', maxlength: 7, autocomplete: 'postal-code', placeholder: N.zipPlaceholder, 'aria-label': 'ZIP or postal code' });
  const zipOut = h('div.zip-out', { role: 'status', 'aria-live': 'polite' });
  const zipForm = h('form.zip-card.glass', {
    onsubmit: async (e) => {
      e.preventDefault();
      if (!zipIn.value.trim()) { zipIn.focus(); return; }
      const r = resolveZip(zipIn.value);
      zipOut.innerHTML = ''; zipOut.append(h('span.hit', icon('check'), `${r.input} → `, h('b', r.label), ` · ${r.place} · rep notified · 1-hour clock started`));
      await routeOnMap(m.g, r.office); sparkle(zipForm, 22); ctx.complete('zip');
    }
  }, h('div.zc-title', icon('pin'), N.zipTitle), h('div.zc-row', zipIn, h('button.btn.small.green', { type: 'submit' }, N.zipGo)), zipOut);

  const el = h('div.net-body',
    wrap,
    h('aside.net-side',
      h('h3.h-md', R.mapTitle), h('p.lead.net-note', R.mapNote),
      zipForm,
      h('div.net-ctas', h('button.btn.green', { type: 'button', onclick: () => openBeatClock(ctx) }, icon('clock'), N.play)),
      illus()));
  let iv = null;
  return {
    el,
    start() { if (iv || reduced()) return; iv = setInterval(() => routeOnMap(m.g, DEMO_OFFICES[Math.floor(Math.random() * DEMO_OFFICES.length)]), 2100); },
    stop() { clearInterval(iv); iv = null; }
  };
}

/* ---------- step 4: change once ---------- */
function changeStep(ctx) {
  const offices = DEMO_OFFICES.map((n) => n.replace(' CA', '').replace(' Metro', '')).concat(['+103 more']);
  const chips = offices.map((n) => h('span.rc-office', h('i', icon('check')), n));
  const strip = h('div.rc-strip', h('span.rc-sl', 'Every office'), chips);
  const onRelease = () => {
    chips.forEach((c) => c.classList.remove('on'));
    chips.forEach((c, i) => setTimeout(() => { c.classList.add('on'); if (i === chips.length - 1) sparkle(strip, 24); }, 120 * i));
  };
  return h('div.run-change',
    h('div.rc-head', h('div', h('div.kicker', R.changeKicker), h('h2.h-lg', R.changeTitle)), h('p.lead', R.changeBody)),
    strip,
    askChange(ctx, onRelease));
}

export default {
  id: 'run', label: 'Run the Network', dark: true,
  build(el, ctx) {
    this.ctx = ctx; this.cur = 0;
    const showReqs = C.dock.some((d) => d.id === 'response');
    this.hub = buildHub(ctx, { showReqs });
    this.map = mapStep(ctx);
    this.panes = [corpStep(ctx), h('div.run-hub', this.hub.el), this.map.el, changeStep(ctx)];
    this.steps = h('ol.stepper.run-steps', R.steps.map((st, i) => h('li', h('a', { href: st.route || `#/run/${i + 1}`, 'data-i': i }, h('span.dot', st.route ? icon('gauge') : i + 1), h('span.l', st.label)))));
    this.stage = h('div.run-stage');
    el.appendChild(h('div.view-inner.run',
      h('div.j-head',
        h('div.j-chapter', h('span.j-chn', `Chapter ${CHAP.n}`), h('b.j-cht', CHAP.label), h('span.j-chs', CHAP.sub)),
        this.steps,
        h('button.btn.small.j-nextch', { type: 'button', onclick: () => ctx.go('#/phase2') }, `${J.chapterNext}: Phase 2`, icon('arrow'))),
      this.stage));
  },
  show(i, dir = 1) {
    const prev = this.cur; this.cur = i;
    const pane = this.panes[i];
    this.stage.innerHTML = ''; this.stage.appendChild(pane);
    if (!reduced() && prev !== i) gsap.fromTo(pane, { opacity: 0, x: 40 * dir }, { opacity: 1, x: 0, duration: .45, ease: 'power3.out' });
    this.steps.querySelectorAll('a').forEach((a) => {
      const k = +a.dataset.i; a.classList.toggle('done', k < i); a.classList.toggle('on', k === i);
      if (k === i) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
    if (i === 1) this.hub.start(); else this.hub.stop();
    if (i === 2) this.map.start(); else this.map.stop();
  },
  enter(param) {
    const i = Math.min(STEPS.length, Math.max(1, parseInt(param || '1', 10) || 1)) - 1;
    this.show(i, i >= this.cur ? 1 : -1);
  },
  leave() { this.hub.stop(); this.map.stop(); },
  step(d) {
    const n = this.cur + d;
    if (n < 0) return false;
    if (n >= STEPS.length) { this.ctx.go('#/value'); return true; }
    this.ctx.go(`#/run/${n + 1}`); return true;
  }
};
