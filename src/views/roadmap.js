import { gsap } from 'gsap';
import { h, reduced, sleep } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle } from '../lib/fx.js';
import C from '../content.json';

const R = C.roadmap;

function askChange(ctx) {
  const A = R.ask;
  const fields = [['Opportunity Name', 'Bayshore Pediatrics · Tile & Grout'], ['Stage', 'Closed Won'], ['Facility Type', 'Medical Facilities'], ['Square Footage', '7,400']];
  const formEl = h('div.ac-form', fields.map(([l, v]) => h('div.ac-f', h('span', l), h('b', v))));
  const rail = h('ol.ac-rail', A.rail.map((r) => h('li', h('i'), h('span', r))));
  const log = h('ul.ac-log');
  const input = h('input', { type: 'text', placeholder: A.placeholder, 'aria-label': A.placeholder });
  const go = h('button.btn.small.green', { type: 'submit' }, icon('spark'), A.go);
  let running = false;
  const run = async (q) => {
    if (running || !q.trim()) return; running = true; go.disabled = true;
    const preset = A.presets.find((p) => p.q.toLowerCase() === q.toLowerCase()) || { q, field: q.replace(/^(add|make|create)\s+/i, '').split(/\s+(to|for|required)\s+/i)[0].replace(/^an?\s+/i, '').slice(0, 32).replace(/^\w/, (c) => c.toUpperCase()), type: 'New field · your description' };
    rail.querySelectorAll('li').forEach((li) => li.className = '');
    for (let i = 0; i < A.rail.length; i++) {
      rail.children[i].className = 'now';
      if (i === 1) {
        const f = h('div.ac-f.new', h('span', preset.field), h('b', preset.type));
        formEl.appendChild(f);
        if (!reduced()) gsap.fromTo(f, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: .5 });
      }
      await sleep(650);
      rail.children[i].className = 'ok';
    }
    log.prepend(h('li', icon('check'), h('span', h('b', preset.field), ` · released to every office · just now`)));
    sparkle(rail.lastChild, 30); ctx.complete('askchange');
    running = false; go.disabled = false; input.value = '';
  };
  const form = h('form.ac-in', { onsubmit: (e) => { e.preventDefault(); run(input.value); } }, input, go);
  return h('div.ac.card',
    h('div.ac-left',
      h('div.kicker', A.kicker), h('h3.h-md', A.title), h('p.muted', A.body),
      h('div.ac-presets', A.presets.map((p) => h('button.ac-chip', { type: 'button', onclick: () => { input.value = p.q; run(p.q); } }, p.q))),
      form, rail),
    h('div.ac-right',
      h('div.ac-rec', h('div.ac-rh', icon('building'), h('div', h('span', 'Opportunity'), h('b', 'Bayshore Pediatrics · Tile & Grout'))), formEl, h('span.badge.illus', 'Illustrative')),
      h('div.ac-logwrap', h('b', A.log), log)));
}

export default {
  id: 'roadmap', label: 'The path',
  build(el, ctx) {
    const phases = R.phases.map((p, i) => {
      const card = h('button.rm-phase', { type: 'button', class: p.hero ? 'hero' : '', 'aria-expanded': p.hero ? 'true' : 'false' },
        h('span.rm-dot', p.hero ? icon('star') : String(i + 1)),
        h('span.rm-when', p.when), h('b.rm-title', p.title), h('span.rm-tag', p.tag), h('p.rm-body', p.body));
      card.addEventListener('click', () => {
        const open = card.getAttribute('aria-expanded') === 'true';
        el.querySelectorAll('.rm-phase').forEach((c) => c.setAttribute('aria-expanded', 'false'));
        card.setAttribute('aria-expanded', String(!open));
        if (p.hero && !open) sparkle(card, 30);
      });
      return card;
    });
    el.appendChild(h('div.view-inner.roadmap',
      h('div.rm-head', h('div', h('div.kicker', R.kicker), h('h2.h-lg', R.title)), h('p.muted', R.note)),
      h('div.rm-line', phases),
      askChange(ctx)));
  }
};
