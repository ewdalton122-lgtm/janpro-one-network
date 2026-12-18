import { h, asset } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle } from '../lib/fx.js';
import { openModal } from '../lib/modal.js';
import { playReel } from './welcome.js';
import { playWalkthrough } from './journey.js';
import C from '../content.json';

const X = C.next;

function playVertical() {
  const v = h('video', { controls: true, autoplay: true, playsinline: true, style: { height: 'min(78vh, 900px)', display: 'block', margin: '0 auto', background: '#000' } },
    h('source', { src: asset('video/janpro-one-network-vertical-15s.mp4'), type: 'video/mp4' }));
  const dl = h('a.btn.small', { href: asset('video/janpro-one-network-vertical-15s.mp4'), download: 'JAN-PRO_One_Network_Vertical_15s.mp4', style: { marginTop: '12px' } }, 'Download for conference screens and mobile');
  openModal({ title: 'The 15-second vertical', cls: 'narrow', body: h('div', { style: { textAlign: 'center' } }, v, dl), onClose: () => v.pause() });
}

export default {
  id: 'next', label: 'Next step', dark: true,
  build(el) {
    const contact = () => openModal({ title: X.contact, cls: 'narrow', body: h('div', h('p.lead', X.contactBody), h('div.contact-list', X.team.slice(0, 3).map((t) => h('div.ct', h('span.av', t.name.split(' ').map((w) => w[0]).join('')), h('div', h('b', t.name), h('span', t.role)))))) });
    el.appendChild(h('div.view-inner.next',
      h('div.nx-main',
        h('div.nx-copy',
          h('div.kicker', X.kicker),
          h('h2.h-lg', X.title),
          h('p.lead', X.body),
          h('div.nx-ctas',
            h('button.btn.green', { type: 'button', onclick: (e) => { sparkle(e.currentTarget, 24); contact(); } }, icon('handshake'), X.contact),
            h('button.btn.ghost', { type: 'button', onclick: playReel }, icon('play'), X.replay),
            h('button.btn.ghost', { type: 'button', onclick: () => playWalkthrough(0) }, icon('route'), X.walk),
            h('button.btn.ghost', { type: 'button', onclick: playVertical }, icon('phone'), '15-second vertical'))),
        h('div.nx-team', X.team.map((t, i) => h('div.tm-card.glass', { style: { animationDelay: i * .08 + 's' } },
          h('span.av', t.name.split(' ').map((w) => w[0]).join('')),
          h('div', h('b', t.name), h('span.role', t.role), h('span.focus', t.focus)))))),
      h('div.nx-lock', h('img', { src: asset('assets/brand/janpro-white.png'), alt: 'JAN-PRO' }), h('span', '×'), h('img.sfw', { src: asset('assets/brand/salesforce-logo.png'), alt: 'Salesforce' }), h('p', 'Tomorrow, JAN-PRO runs as one network.'))));
  }
};
