import { s } from './dom.js';
import MAP from '../data/map.json';
import ORG from '../data/org.json';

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
