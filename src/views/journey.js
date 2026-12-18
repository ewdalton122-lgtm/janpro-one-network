import { gsap } from 'gsap';
import { h, asset, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { illus } from '../lib/fx.js';
import { openModal } from '../lib/modal.js';
import { openWheel } from '../wheel/index.js';
import CH from '../data/walkthrough-chapters.json';
import C from '../content.json';

const J = C.journey;

export function playWalkthrough(t = 0, { title = J.watchAll, note = null } = {}) {
  const v = h('video', { controls: true, playsinline: true, preload: 'auto', poster: asset('assets/walk-poster.webp'), style: { width: '100%', display: 'block', background: '#000' } },
    h('source', { src: asset('video/janpro-one-network-journey.mp4'), type: 'video/mp4' }),
    h('track', { kind: 'captions', src: asset('video/janpro-one-network-journey.vtt'), srclang: 'en', label: 'English (captions also burned in)' }));
  const chapters = h('div.chapters', CH.chapters.map((c) => h('button', { type: 'button', onclick: () => { v.currentTime = c.t; v.play(); } }, h('b', fmt(c.t)), c.label)));
  v.addEventListener('loadedmetadata', () => { v.currentTime = t; v.play().catch(() => {}); }, { once: true });
  openModal({ title, cls: 'media', body: h('div', note ? h('p.theater-note', note) : null, h('div.theater', v, chapters)), onClose: () => v.pause() });
}
const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function agentPreview() {
  return h('div.pv-agent',
    h('div.pv-site', h('img', { src: asset('assets/brand/janpro-logo-color.png'), alt: '' }), h('div.pv-nav', h('i'), h('i'), h('i'), h('i')),
      h('div.pv-hero', h('b', 'Commercial cleaning for every location.'), h('span', 'Certified local owners. One standard.'))),
    h('div.pv-chat',
      h('div.pv-chat-h', h('img', { src: asset('assets/brand/agentforce-icon.png'), alt: '' }), 'JAN-PRO assistant', h('span.on')),
      h('div.pv-b.bot', 'Hi! Looking for commercial cleaning?'),
      h('div.pv-b.me', 'Can you cover our gyms across several states?'),
      h('div.pv-b.bot', 'Yes. Each location gets a certified local owner, with one standard and one point of contact.'),
      h('div.pv-b.me', '¿En español?'),
      h('div.pv-b.bot', '¡Claro! Desinfectamos las superficies de alto contacto…')));
}
function campaignPreview() {
  return h('div.pv-camp',
    h('img.pv-bgshot', { src: asset('assets/screens/campaigns.webp'), alt: '' }),
    h('div.pv-camp-card',
      h('div.pv-prompt', icon('spark'), h('span', '“Spring into Clean”: a floor-care offer every office can use.')),
      h('div.pv-seq', ['Email', '3 days', 'Variant', 'SMS', 'Rep alert'].map((t, i) => h('div.pv-step', { style: { animationDelay: i * .25 + 's' } }, t))),
      h('div.pv-email', h('div.pv-email-h', h('img', { src: asset('assets/brand/janpro-white.png'), alt: '' })), h('b', 'Spring into Clean'), h('span', 'Book your free floor-care walkthrough.'), h('i', 'Book now'))));
}
function phonePreview() {
  return h('div.pv-fa',
    h('div.pv-fa-h', h('img', { src: asset('assets/brand/agentforce-icon.png'), alt: '' }), 'JAN-PRO Field Assistant'),
    h('div.pv-b.me', '“12,000 square feet, concrete floors, 5 restrooms, 2 break rooms, Monday through Friday 5 to 10 pm, windows on weekends.”'),
    h('div.pv-fa-card',
      ['12,000 sq ft', 'Concrete', '5 restrooms', '2 break rooms', 'Mon–Fri', '5 PM – 10 PM', 'Window Cleaning'].map((t, i) => h('span', { style: { animationDelay: .4 + i * .18 + 's' } }, icon('check'), t))),
    h('div.pv-b.bot', 'Saved to Music Row Law Group. Stage moved to Site Visit Complete. Draft the proposal?'),
    h('div.pv-mic', icon('mic')));
}

export function device(stop) {
  const hot = (stop.hotspots || []).map((hs, i) => {
    const b = h('button.hot', { type: 'button', style: { left: hs.x + '%', top: hs.y + '%' }, 'aria-label': hs.label, 'aria-expanded': 'false' }, String(i + 1));
    return b;
  });
  let screen;
  if (stop.screen === 'agent') screen = h('div.screen', agentPreview());
  else if (stop.screen === 'campaigns') screen = h('div.screen', campaignPreview());
  else if (stop.device === 'phone') screen = h('div.screen', phonePreview());
  else screen = h('div.screen.kenburns', h('img.shot', { src: asset(`assets/screens/${stop.screen}.webp`), alt: `Demo org screen: ${stop.title}`, loading: 'lazy' }), hot);
  const tip = h('div.hot-tip', { hidden: true });
  screen.appendChild(tip);
  hot.forEach((b, i) => {
    const show = () => {
      hot.forEach((x) => x.setAttribute('aria-expanded', 'false')); b.setAttribute('aria-expanded', 'true');
      tip.textContent = stop.hotspots[i].label; tip.hidden = false;
      const x = Math.min(stop.hotspots[i].x, 70); tip.style.left = `calc(${x}% - 14px)`; tip.style.top = `calc(${stop.hotspots[i].y}% + 22px)`;
    };
    b.addEventListener('mouseenter', show); b.addEventListener('focus', show); b.addEventListener('click', show);
    b.addEventListener('mouseleave', () => { tip.hidden = true; b.setAttribute('aria-expanded', 'false'); });
  });
  if (stop.device === 'phone') return h('div.phone', screen);
  return h('div.laptop', h('div.bezel', screen), h('div.base'));
}

const CHS = C.chapters;
const chapterOf = (n) => CHS.find((c) => (c.stops || []).includes(n));
const nextChapter = (ch) => CHS[CHS.indexOf(ch) + 1];
const chRoute = (c) => c.route || `#/${c.id}`;
const MAXSTOP = 7;

export default {
  id: 'journey', label: 'One lead, start to finish',
  build(el, ctx) {
    this.ctx = ctx; this.n = 1; this.ch = null;
    this.chHead = h('div.j-chapter');
    this.steps = h('ol.stepper');
    this.stage = h('div.j-stage');
    el.appendChild(h('div.view-inner.journey',
      h('div.j-head', this.chHead, this.steps,
        h('button.btn.small.ghost.j-all', { type: 'button', onclick: () => playWalkthrough(0) }, icon('play'), J.watchAll)),
      this.stage));
  },
  setChapter(ch) {
    if (this.ch === ch) return;
    this.ch = ch;
    this.chHead.innerHTML = '';
    this.chHead.append(h('span.j-chn', `Chapter ${ch.n}`), h('b.j-cht', ch.label), h('span.j-chs', ch.sub));
    this.steps.innerHTML = '';
    ch.stops.forEach((sn, i) => {
      const st = J.stops[sn - 1];
      this.steps.appendChild(h('li', h('a', { href: `#/journey/${sn}`, 'data-n': sn }, h('span.dot', i + 1), h('span.l', st.title))));
    });
    if (!reduced()) gsap.from(this.chHead.children, { y: 10, opacity: 0, stagger: .06, duration: .4 });
  },
  render(n, dir = 1) {
    const st = J.stops[n - 1];
    const ch = chapterOf(n); this.setChapter(ch);
    const idx = ch.stops.indexOf(n);
    const last = idx === ch.stops.length - 1;
    const nc = nextChapter(ch);
    const chap = CH.chapters.find((c) => c.stop === n);
    const panel = h('div.j-panel',
      h('div.j-copy',
        h('div.j-meta', h('span.j-n', `Stop ${idx + 1} of ${ch.stops.length}`), h('span.j-chip', ch.label)),
        h('h2.h-lg', st.title),
        h('div.j-chips', st.chips.map((c) => h('span.badge', c))),
        h('div.j-block', h('h3', J.happening), h('p', st.happening)),
        h('div.j-block.matters', h('h3', J.matters), h('p', st.matters)),
        h('div.j-ctas',
          h('button.btn.green', { type: 'button', onclick: () => openWheel(st.wheel, this.ctx) }, icon('wheel'), J.wheel),
          chap ? h('button.btn.ghost', { type: 'button', onclick: () => playWalkthrough(chap.t) }, icon('play'), J.watch) : null),
        h('div.j-nav',
          h('button.round', { type: 'button', 'aria-label': 'Previous stop', disabled: n === 1, onclick: () => this.ctx.go(`#/journey/${n - 1}`) }, icon('left')),
          last ? null : h('button.round', { type: 'button', 'aria-label': 'Next stop', onclick: () => this.ctx.go(`#/journey/${n + 1}`) }, icon('arrow')),
          last && nc ? h('button.btn.small.j-nextch', { type: 'button', onclick: () => this.ctx.go(nc.stops ? `#/journey/${nc.stops[0]}` : chRoute(nc)) }, `${J.chapterNext}: ${nc.label}`, icon('arrow')) : null,
          illus())),
      h('div.j-device', { class: st.device }, device(st)));
    const old = this.stage.firstChild;
    this.stage.appendChild(panel);
    if (old) {
      if (reduced()) old.remove();
      else {
        gsap.fromTo(panel, { opacity: 0, x: 60 * dir }, { opacity: 1, x: 0, duration: .5, ease: 'power3.out' });
        gsap.to(old, { opacity: 0, x: -60 * dir, duration: .35, ease: 'power2.in', onComplete: () => old.remove() });
      }
    }
    if (!reduced()) gsap.from(panel.querySelectorAll('.j-device > *'), { y: 30, rotateX: 8, opacity: 0, duration: .7, ease: 'power3.out', delay: .1 });
    this.steps.querySelectorAll('a').forEach((a) => {
      const k = +a.dataset.n; a.classList.toggle('done', k < n); a.classList.toggle('on', k === n);
      if (k === n) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current');
    });
  },
  enter(param) {
    const n = Math.min(MAXSTOP, param || 1); const dir = n >= this.n ? 1 : -1;
    this.n = n; this.render(n, dir);
  },
  step(d) {
    const n = this.n + d;
    if (n < 1 || n > MAXSTOP) return false;
    this.ctx.go(`#/journey/${n}`); return true;
  }
};
