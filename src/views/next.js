import { gsap } from 'gsap';
import { h, asset, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle } from '../lib/fx.js';
import { openModal } from '../lib/modal.js';
import { playReel } from './welcome.js';
import { playWalkthrough } from './journey.js';
import C from '../content.json';
import { trackVideo } from '../lib/analytics.js';

const X = C.next;
const initials = (n) => n.split(' ').map((w) => w[0]).join('');

function playVertical() {
  const v = h('video', { controls: true, autoplay: true, playsinline: true, style: { height: 'min(78vh, 900px)', display: 'block', margin: '0 auto', background: '#000' } },
    h('source', { src: asset('video/janpro-one-network-vertical-15s.mp4'), type: 'video/mp4' }));
  const dl = h('a.btn.small', { href: asset('video/janpro-one-network-vertical-15s.mp4'), download: 'JAN-PRO_One_Network_Vertical_15s.mp4', style: { marginTop: '12px' } }, 'Download for conference screens and mobile');
  trackVideo(v, 'vertical');
  openModal({ title: 'The 15-second vertical', cls: 'narrow', body: h('div', { style: { textAlign: 'center' } }, v, dl), onClose: () => v.pause() });
}

/** Next steps = the mutual action plan (deck p.25) plus the road beyond and the team. */
export default {
  id: 'next', label: 'Next steps', dark: true,
  build(el) {
    const contact = () => openModal({ title: X.contact, cls: 'narrow', body: h('div', h('p.lead', X.contactBody), h('div.contact-list', X.team.slice(0, 3).map((t) => h('div.ct', h('span.av', initials(t.name)), h('div', h('b', t.name), h('span', t.role)))))) });
    const detail = h('div.mp-detail', { role: 'status', 'aria-live': 'polite' });
    const hereIdx = X.plan.findIndex((p) => p.here);
    const items = X.plan.map((p, i) => {
      const b = h('button.mp-item', { type: 'button', class: [p.done ? 'done' : '', p.here ? 'here' : '', p.hero ? 'hero' : ''].join(' '), 'aria-pressed': 'false' },
        h('span.mp-dot', p.done ? icon('check') : p.hero ? icon('star') : String(i + 1)),
        h('span.mp-when', p.when),
        h('b.mp-t', p.t));
      b.addEventListener('click', () => { select(i); sparkle(b, p.hero ? 30 : 12); });
      b.addEventListener('mouseenter', () => select(i));
      b.addEventListener('focus', () => select(i));
      return b;
    });
    const select = (i) => {
      const p = X.plan[i];
      items.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      detail.innerHTML = '';
      detail.append(...[h('span.mp-dwhen', p.when), h('b', p.t), h('p', p.body), h('span.mp-owner', icon('user'), p.owner),
        p.done ? h('span.badge.ok', icon('check'), 'Done') : p.here ? h('span.badge', 'Up next') : null].filter(Boolean));
    };
    const here = h('div.mp-here', h('span', X.here));
    const track = h('div.mp-track', h('div.mp-line', h('i.mp-fill')), items, here);
    this.track = track; this.hereIdx = hereIdx; this.items = items; this.here = here;

    el.appendChild(h('div.view-inner.next',
      h('div.nx-head',
        h('div', h('div.kicker', X.kicker), h('h2.h-lg', X.title), h('p.lead', X.body)),
        h('div.nx-ctas',
          h('button.btn.green', { type: 'button', onclick: (e) => { sparkle(e.currentTarget, 24); contact(); } }, icon('handshake'), X.contact),
          h('button.btn.ghost.small', { type: 'button', onclick: playReel }, icon('play'), X.replay),
          h('button.btn.ghost.small', { type: 'button', onclick: () => playWalkthrough(0) }, icon('route'), X.walk),
          h('button.btn.ghost.small', { type: 'button', onclick: playVertical }, icon('phone'), '15-second vertical'))),
      h('div.mp', h('div.mp-h', h('b', X.planTitle), h('span.badge', 'Draft · shaped together')), track, detail),
      h('div.nx-bottom',
        h('div.nx-beyond', h('div.nx-sub', X.beyondTitle), h('div.nx-bgrid', X.beyond.map((b) => h('div.nx-b.glass', h('span', b.when), h('b', b.t), h('p', b.body))))),
        h('div.nx-teamw', h('div.nx-sub', X.teamTitle), h('div.nx-team', X.team.map((t) => h('div.tm-chip', { title: t.focus }, h('span.av', initials(t.name)), h('div', h('b', t.name), h('span', t.role))))))),
      h('div.nx-lock', h('img', { src: asset('assets/brand/janpro-white.png'), alt: 'JAN-PRO' }), h('span', '×'), h('img.sfw', { src: asset('assets/brand/salesforce-logo.png'), alt: 'Salesforce' }), h('p', 'Tomorrow, JAN-PRO runs as one network.'))));
    select(Math.max(0, hereIdx));
  },
  enter() {
    // place "you are here" between the last done item and the next one, then fill the line up to it
    requestAnimationFrame(() => {
      const t = this.track.getBoundingClientRect(); const it = this.items[this.hereIdx];
      if (!it || !t.width) return;
      const b = it.getBoundingClientRect(); const prev = this.items[this.hereIdx - 1].getBoundingClientRect();
      const x = ((prev.left + prev.width / 2) + (b.left + b.width / 2)) / 2 - t.left;
      this.here.style.left = x + 'px';
      const fill = this.track.querySelector('.mp-fill');
      if (reduced()) fill.style.width = x + 'px';
      else gsap.fromTo(fill, { width: 0 }, { width: x, duration: 1.1, ease: 'power2.out', delay: .3 });
    });
  }
};
