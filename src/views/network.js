import { gsap } from 'gsap';
import { h, s, reduced, asset } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, trail, illus } from '../lib/fx.js';
import { buildMap, city, cityNames, DEMO_OFFICES, HQ, WEB, arcPath, pulseAlong, mapRing, ORG, lookupZip, resolveZip } from '../lib/map.js';
import { openBeatClock } from '../games/beatclock.js';
import C from '../content.json';

const N = C.network;
const TODAY_COLORS = ['#E8892B', '#C23934', '#8A63D2', '#7A8499', '#0D9DDB', '#D4A017'];
const TOOLS = ['XLS', 'CRM', 'TXT', '?', 'PDF', 'APP'];

export function routeOnMap(layers, officeName, { fromWeb = true } = {}) {
  const hub = city(HQ), dest = city(officeName);
  const run = async () => {
    if (fromWeb) await pulseAlong(layers.fx, arcPath(WEB, hub, .18), { dur: 650, color: '#FFFFFF', r: 5 });
    await pulseAlong(layers.fx, arcPath(hub, dest), { dur: 750, color: '#78BE21' });
    mapRing(layers.fx, dest, { dur: 900 });
    if (!DEMO_OFFICES.includes(officeName) && officeName !== HQ) {
      const t = s('text', { x: dest[0] + 14, y: dest[1] - 12, class: 'route-lbl' }); t.textContent = officeName;
      layers.fx.appendChild(t);
      t.animate([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 3600 }).onfinish = () => t.remove();
    }
  };
  return run();
}

export default {
  id: 'network', label: 'The network', dark: true,
  build(el, ctx) {
    this.ctx = ctx;
    const mode = { v: 'today' };
    // two stacked maps for the wipe
    const today = buildMap({ cls: 'm-today' });
    const tomorrow = buildMap({ cls: 'm-tomorrow' });
    this.today = today; this.tomorrow = tomorrow;
    const mapWrap = h('div.map-wrap', { 'data-noswipe': '' },
      h('div.map-layer.today', today.svg),
      h('div.map-layer.tomorrow', tomorrow.svg),
      h('div.map-blade'),
      h('div.map-legend', h('span'), N.legend),
      h('div.node-card', { role: 'status', 'aria-live': 'polite' }));
    this.mapWrap = mapWrap;

    // ---- nodes (both maps) ----
    const hub = city(HQ);
    cityNames.forEach((n, i) => {
      if (n === HQ) return;
      const [x, y] = city(n);
      const demo = DEMO_OFFICES.includes(n);
      // today: disconnected, each a different color + its own tool tag
      const col = TODAY_COLORS[i % TODAY_COLORS.length];
      const tg = s('g', { class: 'tnode' + (demo ? ' demo' : '') },
        s('circle', { cx: x, cy: y, r: demo ? 7 : 5, fill: col, stroke: '#001040', 'stroke-width': 2 }));
      if (demo) { const t = s('text', { x: x + 10, y: y - 8, class: 'tool' }); t.textContent = TOOLS[i % TOOLS.length]; tg.appendChild(t); }
      today.g.nodes.appendChild(tg);
      // tomorrow: one network
      tomorrow.g.arcs.appendChild(s('path', { d: arcPath(hub, [x, y], .16), class: 'arc' + (demo ? ' demo' : '') }));
      const ng = s('g', { class: 'node' + (demo ? ' demo' : ''), tabindex: demo ? 0 : -1, 'data-name': n, role: demo ? 'button' : null, 'aria-label': demo ? `${n} office details` : null },
        s('circle', { cx: x, cy: y, r: demo ? 8 : 5, class: 'n' }));
      if (demo) { const t = s('text', { x: x + 12, y: y + 4, class: 'lbl' }); t.textContent = n.replace(' CA', '').replace(' Metro', ''); ng.appendChild(t); }
      tomorrow.g.nodes.appendChild(ng);
    });
    // hub + web on tomorrow
    tomorrow.g.nodes.append(
      s('circle', { cx: hub[0], cy: hub[1], r: 46, fill: 'url(#hubGlow)', class: 'hub-glow' }),
      s('circle', { cx: hub[0], cy: hub[1], r: 13, class: 'hub' }));
    const hl = s('text', { x: hub[0] + 18, y: hub[1] + 28, class: 'hub-lbl' }); hl.textContent = 'HQ · ' + N.hub; tomorrow.g.labels.appendChild(hl);
    const web = s('g', { class: 'web' }, s('circle', { cx: WEB[0], cy: WEB[1], r: 20 }));
    const wt = s('text', { x: WEB[0], y: WEB[1] + 40, 'text-anchor': 'middle' }); wt.textContent = N.web; web.appendChild(wt);
    tomorrow.g.labels.appendChild(web);
    // today HQ (isolated) + drifting report
    today.g.nodes.appendChild(s('circle', { cx: hub[0], cy: hub[1], r: 10, fill: '#fff', stroke: '#001040', 'stroke-width': 3 }));
    const tl = s('text', { x: hub[0] + 14, y: hub[1] + 26, class: 'hub-lbl' }); tl.textContent = 'HQ'; today.g.labels.appendChild(tl);
    const report = s('g', { class: 'report' });
    report.innerHTML = `<rect x="-26" y="-18" width="52" height="36" rx="4" fill="#fff" stroke="#1F7244" stroke-width="2"/><path d="M-26 -6h52M-26 6h52M-9 -18v36M8 -18v36" stroke="#1F7244" stroke-width="1.4"/><text x="34" y="5" class="report-lbl">${N.report}</text>`;
    today.g.fx.appendChild(report);
    this.report = report;

    // ---- node card ----
    const card = mapWrap.querySelector('.node-card');
    const showCard = (n, x, y) => {
      const o = ORG.offices[n]; if (!o) return;
      card.innerHTML = '';
      card.append(
        h('div.nc-top', h('b', `${n} office`), h('span.badge.illus', 'Illustrative')),
        h('div.nc-grid',
          h('div', h('strong', o.zips), h('span', 'ZIPs')),
          h('div', h('strong', o.clients), h('span', 'clients')),
          h('div', h('strong', o.cbos), h('span', 'CBOs'))),
        h('div.nc-status', { class: o.status === 'Balanced' ? 'ok' : (o.status.includes('CBOs') ? 'warn' : 'info') }, 'CBO balance: ' + o.status),
        h('div.nc-sla', icon('clock'), 'Speed to lead tracked against a 60-minute SLA'));
      const r = mapWrap.getBoundingClientRect(); const sv = tomorrow.svg.getBoundingClientRect();
      const px = (x / 1000) * sv.width + sv.left - r.left, py = (y / 757) * sv.height + sv.top - r.top;
      card.style.left = Math.min(r.width - 250, Math.max(8, px + 16)) + 'px';
      card.style.top = Math.min(r.height - 170, Math.max(8, py - 40)) + 'px';
      card.classList.add('show');
    };
    tomorrow.g.nodes.querySelectorAll('.node.demo').forEach((g) => {
      const n = g.dataset.name; const [x, y] = city(n);
      const on = () => showCard(n, x, y); const off = () => card.classList.remove('show');
      g.addEventListener('mouseenter', on); g.addEventListener('focus', on); g.addEventListener('click', on);
      g.addEventListener('mouseleave', off); g.addEventListener('blur', off);
    });

    // ---- side panel ----
    const toggle = h('div.tt-toggle', { role: 'group', 'aria-label': 'Today or tomorrow' },
      h('button', { type: 'button', 'aria-pressed': 'true', 'data-m': 'today' }, N.today),
      h('button', { type: 'button', 'aria-pressed': 'false', 'data-m': 'tomorrow' }, icon('squeegee'), N.tomorrow),
      h('span.knob'));
    const note = h('p.lead.net-note', N.todayNote);
    const zipIn = h('input', { type: 'text', maxlength: 7, autocomplete: 'postal-code', placeholder: N.zipPlaceholder, 'aria-label': 'ZIP or postal code' });
    const zipOut = h('div.zip-out', { role: 'status', 'aria-live': 'polite' });
    const zipForm = h('form.zip-card.glass', {
      onsubmit: async (e) => {
        e.preventDefault();
        if (!zipIn.value.trim()) { zipIn.focus(); return; }
        const r = resolveZip(zipIn.value);
        if (mode.v !== 'tomorrow') await setMode('tomorrow');
        zipOut.innerHTML = ''; zipOut.append(h('span.hit', icon('check'), `${r.input} → `, h('b', r.label), ` · ${r.place} · rep notified · 1-hour clock started`));
        await routeOnMap(tomorrow.g, r.office);
        sparkle(zipForm, 22); ctx.complete('zip');
      }
    }, h('div.zc-title', icon('pin'), N.zipTitle), h('div.zc-row', zipIn, h('button.btn.small.green', { type: 'submit' }, N.zipGo)), zipOut);

    el.appendChild(h('div.view-inner.network',
      h('div.net-head',
        h('div', h('div.kicker', N.kicker), h('h2.h-lg.net-title', N.title)),
        toggle),
      h('div.net-body',
        mapWrap,
        h('aside.net-side',
          note,
          zipForm,
          h('div.net-ctas',
            h('button.btn.green', { type: 'button', onclick: () => openBeatClock(ctx) }, icon('clock'), N.play),
            h('button.btn.ghost', { type: 'button', onclick: () => ctx.go('#/journey/1') }, N.follow, icon('arrow'))),
          illus()))));

    // ---- mode switching with a local squeegee ----
    const tomorrowLayer = mapWrap.querySelector('.map-layer.tomorrow');
    const blade = mapWrap.querySelector('.map-blade');
    tomorrowLayer.style.clipPath = 'inset(0 100% 0 0)';
    const setMode = (m) => new Promise((resolve) => {
      if (mode.v === m) return resolve();
      mode.v = m;
      toggle.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
      toggle.classList.toggle('tm', m === 'tomorrow');
      note.textContent = m === 'today' ? N.todayNote : N.tomorrowNote;
      const o = { p: m === 'tomorrow' ? 0 : 1 };
      const target = m === 'tomorrow' ? 1 : 0;
      if (reduced()) { tomorrowLayer.style.clipPath = target ? 'none' : 'inset(0 100% 0 0)'; return resolve(); }
      blade.style.opacity = 1;
      gsap.to(o, {
        p: target, duration: .9, ease: 'power2.inOut',
        onUpdate() {
          tomorrowLayer.style.clipPath = `inset(0 ${100 - o.p * 100}% 0 0)`;
          blade.style.left = o.p * 100 + '%';
          if (Math.random() > .6) { const r = mapWrap.getBoundingClientRect(); trail(r.left + r.width * o.p, r.top + Math.random() * r.height); }
        },
        onComplete() { blade.style.opacity = 0; if (m === 'tomorrow') sparkle(mapWrap, 26); resolve(); }
      });
    });
    this.setMode = setMode;
    toggle.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); });
  },
  enter() { this.start(); },
  leave() { this.stop(); },
  start() {
    this.stop();
    this.active = true;
    const hub = city(HQ);
    // today: report drifts from far west to HQ, leads fade unrouted
    const from = city('Orange County CA');
    const tick = () => {
      if (!this.active) return;
      const t = (performance.now() % 16000) / 16000;
      const x = from[0] + (hub[0] - from[0]) * t, y = from[1] + (hub[1] - from[1]) * t - Math.sin(t * Math.PI) * 120;
      this.report.setAttribute('transform', `translate(${x},${y})`);
      this.raf = requestAnimationFrame(tick);
    };
    if (!reduced()) this.raf = requestAnimationFrame(tick); else this.report.setAttribute('transform', `translate(${(from[0] + hub[0]) / 2},${(from[1] + hub[1]) / 2 - 100})`);
    const lost = () => {
      if (!this.active) return;
      const n = cityNames[Math.floor(Math.random() * cityNames.length)]; const [x, y] = city(n);
      const g = s('g', { class: 'lost' }, s('circle', { cx: x + 18, cy: y - 14, r: 6 }));
      const t = s('text', { x: x + 28, y: y - 18 }); t.textContent = 'unrouted'; g.appendChild(t);
      this.today.g.fx.appendChild(g);
      g.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 2600 }).onfinish = () => g.remove();
    };
    const routed = () => {
      if (!this.active) return;
      const n = DEMO_OFFICES[Math.floor(Math.random() * DEMO_OFFICES.length)];
      routeOnMap(this.tomorrow.g, n);
    };
    if (!reduced()) { this.iv1 = setInterval(lost, 1300); this.iv2 = setInterval(routed, 2100); }
  },
  stop() { this.active = false; cancelAnimationFrame(this.raf); clearInterval(this.iv1); clearInterval(this.iv2); }
};
