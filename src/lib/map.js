import { s } from './dom.js';
import MAP from '../data/map.json';
import ORG from '../data/org.json';
import GEO from '../data/zipgeo.json';

export const DEMO_OFFICES = ['Nashville', 'Little Rock', 'Tampa Bay', 'Denver', 'Knoxville', 'Orange County CA', 'New York Metro'];
export const HQ = 'Alpharetta (HQ)';
export const WEB = [930, 70];
export const city = (n) => MAP.cities[n];
export const cityNames = Object.keys(MAP.cities);
export { ORG, MAP };

/** Base dot-matrix map. Returns { svg, g } where g has named layers. */
export function buildMap({ cls = '', dotColor = null } = {}) {
  const svg = s('svg', { class: 'map ' + cls, viewBox: `0 0 ${MAP.w} ${MAP.h}`, role: 'img', 'aria-label': 'Map of the United States and Canada with illustrative JAN-PRO office locations' });
  const defs = s('defs');
  defs.innerHTML = `
    <radialGradient id="hubGlow"><stop offset="0" stop-color="#78BE21" stop-opacity=".9"/><stop offset="1" stop-color="#78BE21" stop-opacity="0"/></radialGradient>
    <linearGradient id="arcGrad" x1="0" x2="1"><stop offset="0" stop-color="#0D9DDB" stop-opacity=".15"/><stop offset=".5" stop-color="#0D9DDB" stop-opacity=".75"/><stop offset="1" stop-color="#78BE21" stop-opacity=".25"/></linearGradient>`;
  svg.appendChild(defs);
  const dots = s('g', { class: 'dots' });
  const frag = document.createDocumentFragment();
  for (const [x, y, v] of MAP.dots) frag.appendChild(s('circle', { cx: x, cy: y, r: 3.1, class: v === 1 ? 'us' : 'ca', fill: dotColor || null }));
  dots.appendChild(frag);
  svg.appendChild(dots);
  const g = {};
  for (const name of ['arcs', 'nodes', 'fx', 'labels']) { g[name] = s('g', { class: name }); svg.appendChild(g[name]); }
  return { svg, g };
}

export function arcPath(a, b, bend = .22) {
  const [x1, y1] = a, [x2, y2] = b;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const c1 = [mx - dy * bend, my + dx * bend], c2 = [mx + dy * bend, my - dx * bend];
  const [cx, cy] = c1[1] < c2[1] ? c1 : c2;
  return `M${x1},${y1} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2},${y2}`;
}

/** Animate a glowing pulse along a path; resolves when done. */
export function pulseAlong(layer, d, { dur = 900, color = '#78BE21', r = 6 } = {}) {
  return new Promise((resolve) => {
    const path = s('path', { d, fill: 'none', stroke: 'none' });
    layer.appendChild(path);
    const len = path.getTotalLength();
    const dot = s('circle', { r, fill: color, class: 'pulse-dot' });
    const tail = s('path', { d, fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': `0 ${len}`, opacity: .8 });
    layer.append(tail, dot);
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const p = path.getPointAtLength(len * e);
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
      const seg = Math.min(90, len * e);
      tail.setAttribute('stroke-dasharray', `0 ${len * e - seg} ${seg} ${len}`);
      if (k < 1) requestAnimationFrame(step);
      else { path.remove(); dot.remove(); tail.animate([{ opacity: .8 }, { opacity: 0 }], { duration: 400 }).onfinish = () => tail.remove(); resolve(); }
    };
    requestAnimationFrame(step);
  });
}

/** Small ring around a point that fills over `dur` ms. Returns element with .done(). */
export function mapRing(layer, [x, y], { dur = 1200, color = '#78BE21', r = 13 } = {}) {
  const C = 2 * Math.PI * r;
  const bg = s('circle', { cx: x, cy: y, r, fill: 'none', stroke: 'rgba(255,255,255,.25)', 'stroke-width': 4 });
  const fg = s('circle', { cx: x, cy: y, r, fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': C, 'stroke-dashoffset': C, transform: `rotate(-90 ${x} ${y})` });
  const g = s('g', { class: 'mring' }, bg, fg);
  layer.appendChild(g);
  const a = fg.animate([{ strokeDashoffset: C }, { strokeDashoffset: 0 }], { duration: dur, fill: 'forwards', easing: 'ease-out' });
  a.onfinish = () => { g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, delay: 700, fill: 'forwards' }).onfinish = () => g.remove(); };
  return g;
}

export function lookupZip(z) { return ORG.zips[String(z).trim()] || null; }

const toRad = (d) => (d * Math.PI) / 180;
function miles([a1, o1], [a2, o2]) {
  const dA = toRad(a2 - a1), dO = toRad(o2 - o1);
  const x = Math.sin(dA / 2) ** 2 + Math.cos(toRad(a1)) * Math.cos(toRad(a2)) * Math.sin(dO / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(x));
}
function nearestZip3(z3) {
  if (GEO.z3[z3]) return GEO.z3[z3];
  const n = parseInt(z3, 10);
  for (let d = 1; d < 1000; d++) {
    for (const k of [n - d, n + d]) { const key = String(k).padStart(3, '0'); if (k >= 0 && GEO.z3[key]) return GEO.z3[key]; }
  }
  return GEO.metros['Nashville'];
}
const officeLabel = (n) => (DEMO_OFFICES.includes(n) ? `${n} office` : `JAN-PRO of ${n}`);

/** Always routes: exact territory match first, then the nearest office in the network. */
export function resolveZip(raw) {
  const v = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  const exact = ORG.zips[v.slice(0, 5)];
  if (exact) return { input: v.slice(0, 5), office: exact[2], label: officeLabel(exact[2]), place: `${exact[0]}, ${exact[1]}`, how: 'territory' };
  let pt = null, input = v, kind = 'zip';
  const ca = v.match(/^([ABCEGHJ-NPRSTVXY])\d[A-Z]/);
  if (ca) { pt = GEO.ca[ca[1]]; input = v.slice(0, 3) + (v.length > 3 ? ' ' + v.slice(3, 6) : ''); kind = 'postal'; }
  else {
    const digits = v.replace(/\D/g, '');
    if (digits.length >= 1) { const z3 = (digits + '00').slice(0, 3); pt = nearestZip3(z3); input = digits.slice(0, 5); }
  }
  if (!pt) return { input: v || '—', office: HQ, label: 'Corporate inside sales', place: 'Reviewed and assigned by HQ', how: 'hq' };
  const pool = Object.entries(GEO.metros).filter(([n]) => !(kind === 'zip' && /Toronto|Vancouver|Montreal|Calgary|Edmonton|Winnipeg|Ottawa|Halifax|Regina|Quebec/.test(n)) && !(kind === 'postal' && !/Toronto|Vancouver|Montreal|Calgary|Edmonton|Winnipeg|Ottawa|Halifax|Regina|Quebec/.test(n)));
  let best = null;
  for (const [n, ll] of pool) { const d = miles(pt, ll); if (!best || d < best.d) best = { n, d }; }
  return { input, office: best.n, label: officeLabel(best.n), place: best.d <= 300 ? `nearest office · about ${Math.max(5, Math.round(best.d / 5) * 5)} miles` : 'covering office for this market', how: 'nearest' };
}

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

