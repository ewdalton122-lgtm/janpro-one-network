import { s, reduced, h } from './dom.js';
import { iconHTML } from './icons.js';

/* ---------- Sparkle bursts (canvas) ---------- */
const canvas = () => document.getElementById('fx');
let parts = [];
let running = false;
function resize() {
  const c = canvas(); if (!c) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
const COLORS = ['#78BE21', '#0D9DDB', '#FFFFFF', '#E8892B', '#B9E68A'];

function star(ctx, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    ctx.lineTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.rotate(Math.PI / 2);
  }
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function loop() {
  const c = canvas(); const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.life -= 1; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .985; p.rot += p.vr;
    const a = Math.min(1, p.life / 30);
    ctx.globalAlpha = a; ctx.fillStyle = p.c;
    if (p.kind === 'star') star(ctx, p.x, p.y, p.r, p.rot);
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .5, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  if (parts.length) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
}
export function sparkle(x, y, n = 34, spread = 1) {
  if (reduced()) return;
  if (!canvas().width) resize();
  if (x && x.getBoundingClientRect) { const r = x.getBoundingClientRect(); y = r.top + r.height / 2; x = r.left + r.width / 2; }
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2; const v = (2 + Math.random() * 6) * spread;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: .12, r: 4 + Math.random() * 7, life: 40 + Math.random() * 40, c: COLORS[i % COLORS.length], rot: Math.random() * 3, vr: (Math.random() - .5) * .2, kind: Math.random() > .35 ? 'star' : 'dot' });
  }
  if (!running) { running = true; requestAnimationFrame(loop); }
}
export function trail(x, y) {
  if (reduced()) return;
  if (!canvas().width) resize();
  parts.push({ x, y, vx: (Math.random() - .5) * 1.2, vy: Math.random() * 1.5, g: .05, r: 3 + Math.random() * 5, life: 30 + Math.random() * 20, c: Math.random() > .5 ? '#FFFFFF' : '#BFE9FF', rot: 0, vr: .05, kind: Math.random() > .5 ? 'star' : 'dot' });
  if (!running) { running = true; requestAnimationFrame(loop); }
}
export function celebrate() {
  const w = innerWidth, hh = innerHeight;
  [[.25, .4], [.5, .3], [.75, .4], [.4, .6], [.6, .6]].forEach(([fx, fy], i) => setTimeout(() => sparkle(w * fx, hh * fy, 46, 1.3), i * 160));
}

/* ---------- 1-hour ring ---------- */
export function ring(size = 44, stroke = 5, cls = '') {
  const r = (size - stroke) / 2; const C = 2 * Math.PI * r;
  const fg = s('circle', { class: 'fg', cx: size / 2, cy: size / 2, r, 'stroke-width': stroke, 'stroke-dasharray': C, 'stroke-dashoffset': C, transform: `rotate(-90 ${size / 2} ${size / 2})` });
  const el = s('svg', { class: 'ring ' + cls, viewBox: `0 0 ${size} ${size}`, width: size, height: size, 'aria-hidden': 'true' },
    s('circle', { class: 'bg', cx: size / 2, cy: size / 2, r, 'stroke-width': stroke }), fg);
  el.set = (p, color) => { fg.setAttribute('stroke-dashoffset', C * (1 - Math.max(0, Math.min(1, p)))); if (color) fg.style.stroke = color; };
  return el;
}

/* ---------- Counter ---------- */
export function countTo(el, to, { dur = 900, fmt = (v) => Math.round(v).toLocaleString('en-US'), from = null } = {}) {
  const start = from ?? parseFloat(el.dataset.v || '0');
  el.dataset.v = to;
  if (reduced()) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(start + (to - start) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Toast ---------- */
let tt;
export function toast(msg, iconName = 'check') {
  const t = document.getElementById('toast');
  t.innerHTML = iconHTML(iconName) + `<span>${msg}</span>`;
  t.classList.add('show'); clearTimeout(tt);
  tt = setTimeout(() => t.classList.remove('show'), 3200);
}

/* ---------- Typewriter ---------- */
export async function typeInto(el, text, speed = 16) {
  if (reduced()) { el.textContent = text; return; }
  el.textContent = '';
  for (let i = 0; i < text.length; i++) {
    el.textContent += text[i];
    await new Promise((r) => setTimeout(r, speed));
  }
}

export function illus(label = 'Illustrative demo data') { return h('span.badge.illus', label); }
