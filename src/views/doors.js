import { gsap } from 'gsap';
import { h, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle } from '../lib/fx.js';
import { playReel } from './welcome.js';
import { playWalkthrough } from './journey.js';
import C from '../content.json';

const D = C.doors;

/** After the shared intro: three branches (same intro for everyone, then a couple of options). */
export default {
  id: 'doors', label: 'Where to next?', dark: true,
  build(el, ctx) {
    const cards = D.doors.map((d, i) => h('button.door', { type: 'button', class: i === 0 ? 'first' : '', onclick: (e) => { sparkle(e.currentTarget, 22); ctx.track('door', { to: d.route }); ctx.go(d.route); } },
      h('span.door-ico', icon(d.icon)),
      h('b.door-t', d.title),
      h('span.door-b', d.body),
      h('span.door-m', d.meta),
      h('span.door-cta', d.cta, icon('arrow'))));
    this.cards = cards;
    el.appendChild(h('div.view-inner.doors',
      h('div.dr-head', h('div.kicker', D.kicker), h('h2.h-lg', D.title)),
      h('div.dr-grid', cards),
      h('div.dr-watch', h('span', D.watch),
        h('button.chip-dark', { type: 'button', onclick: playReel }, icon('play'), D.reel),
        h('button.chip-dark', { type: 'button', onclick: () => playWalkthrough(0, { title: C.welcome.recapTitle, note: C.welcome.recapNote }) }, icon('route'), D.recap))));
  },
  enter() {
    if (!reduced() && this.cards) gsap.fromTo(this.cards, { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: .09, duration: .55, ease: 'power3.out', delay: .25 });
  }
};
