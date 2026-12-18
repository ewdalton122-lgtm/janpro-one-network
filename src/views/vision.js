import { gsap } from 'gsap';
import { h, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle } from '../lib/fx.js';
import C from '../content.json';

const V = C.vision;
const SPOKE_ICON = { ai: 'spark', view: 'user', route: 'route', royalty: 'chart', jobs: 'clock', mobile: 'phone' };

/** The connected vision (deck p.3): Franchise 360 at the center, six capabilities around it. */
export default {
  id: 'vision', label: 'The vision', dark: true,
  build(el, ctx) {
    this.ctx = ctx;
    const info = h('div.vz-info', { role: 'status', 'aria-live': 'polite' });
    const orb = h('div.vz-orb', { 'data-noswipe': '' },
      h('div.vz-ring'), h('div.vz-ring.r2'), h('div.vz-glow'),
      h('div.vz-core', h('b', V.orbCenter), h('span', V.orbSub)));
    const n = V.spokes.length;
    this.pills = V.spokes.map((sp, i) => {
      const a = (-90 + (360 / n) * i) * Math.PI / 180;
      const b = h('button.vz-pill', { type: 'button', style: { left: 50 + Math.cos(a) * 44 + '%', top: 50 + Math.sin(a) * 44 + '%' }, 'aria-pressed': 'false' }, icon(SPOKE_ICON[sp.id] || 'spark'), h('span', sp.t));
      const show = () => { this.stopCycle(); this.select(i); };
      b.addEventListener('mouseenter', show); b.addEventListener('focus', show); b.addEventListener('click', (e) => { show(); sparkle(e.currentTarget, 14); });
      orb.appendChild(b);
      return b;
    });
    this.info = info;

    const steps = h('div.vz-steps', V.steps.map((s, i) => h('a.vz-step', { href: s.route },
      h('span.vz-k', s.k), h('b', s.t), h('span', s.body), i < V.steps.length - 1 ? h('i.vz-arr', icon('arrow')) : null)));
    const impact = h('div.vz-impact',
      h('div.vz-ih', V.impactTitle),
      h('div.vz-igrid', V.impact.map((m) => h('div.vz-im',
        h('span.vz-imh', m.h),
        h('div.vz-big', h('strong', m.big), m.bigL ? h('em', m.bigL) : null),
        m.rows.map((r) => h('span.vz-row', r))))),
      h('p.vz-foot', V.impactFoot));

    el.appendChild(h('div.view-inner.vision',
      h('div.vz-main',
        h('div.vz-left',
          h('div.kicker', V.kicker), h('h2.h-lg', V.title), h('p.lead', V.intro),
          h('div.vz-sol', h('div.vz-solh', 'Franchise 360'), steps),
          impact),
        h('div.vz-right', orb, h('p.vz-hint', icon('eye'), V.orbHint), info))));
    this.select(0);
  },
  select(i) {
    this.cur = i;
    const sp = V.spokes[i];
    this.pills.forEach((p, k) => p.setAttribute('aria-pressed', String(k === i)));
    this.info.innerHTML = '';
    this.info.append(
      h('div.vz-it', icon(SPOKE_ICON[sp.id] || 'spark'), h('b', sp.t)),
      h('p', sp.body),
      h('div.vz-seen', h('span', V.seenLabel), sp.seen.map(([t, href]) => h('a', { href }, t, icon('arrow')))));
    if (!reduced()) gsap.fromTo(this.info, { opacity: .3, y: 6 }, { opacity: 1, y: 0, duration: .3 });
  },
  startCycle() {
    this.stopCycle();
    if (reduced()) return;
    this.iv = setInterval(() => this.select((this.cur + 1) % V.spokes.length), 3200);
  },
  stopCycle() { clearInterval(this.iv); },
  enter() { this.startCycle(); },
  leave() { this.stopCycle(); }
};
