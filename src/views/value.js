import { h, fmtUsd, fmtBig } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { countTo } from '../lib/fx.js';
import C from '../content.json';

const V = C.value;
const fmtIn = { int: (v) => Math.round(v).toLocaleString('en-US'), pct: (v) => v + '%', usd: (v) => fmtUsd(v), num: (v) => String(v) };

export function compute(x) {
  const dealsPerYear = x.offices * x.leads * 12 * (x.close / 100);
  const extraDeals = dealsPerYear * (x.lift / 100);
  const speed = extraDeals * x.acv * 12;
  const hours = x.offices * x.hours * 52 * 0.8;
  const cycle = dealsPerYear * (x.days / 30) * x.acv;
  return { speed, hours, cycle, extraDeals, dealsPerYear };
}

export default {
  id: 'value', label: 'Value',
  step(d) { if (d < 0) { location.hash = '#/run/4'; return true; } return false; },
  build(el, ctx) {
    const state = Object.fromEntries(V.inputs.map((i) => [i.id, i.value]));
    const outs = {};
    let touched = 0;
    const inputs = V.inputs.map((i) => {
      const val = h('output', fmtIn[i.fmt](i.value));
      const r = h('input', { type: 'range', min: i.min, max: i.max, step: i.step, value: i.value, 'aria-label': i.label, 'data-noswipe': '' });
      r.addEventListener('input', () => {
        state[i.id] = parseFloat(r.value); val.textContent = fmtIn[i.fmt](state[i.id]);
        r.style.setProperty('--p', ((r.value - i.min) / (i.max - i.min)) * 100 + '%');
        update(); if (++touched === 3) ctx.complete('value');
      });
      r.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min)) * 100 + '%');
      return h('label.v-in', h('span.v-l', i.label, val), r);
    });
    const levers = V.levers.map((l) => {
      const num = h('strong.v-num', '0'); outs[l.id] = num;
      return h('div.v-lever.card', h('div.v-lh', icon(l.id === 'speed' ? 'clock' : l.id === 'hours' ? 'chart' : 'phone'), h('b', l.title)), num, h('span.v-sub', l.sub));
    });
    const extra = h('span');
    const update = () => {
      const r = compute(state);
      countTo(outs.speed, r.speed, { fmt: fmtBig });
      countTo(outs.hours, r.hours, { fmt: (v) => Math.round(v).toLocaleString('en-US') + ' hrs' });
      countTo(outs.cycle, r.cycle, { fmt: fmtBig });
      extra.textContent = `≈ ${Math.round(r.extraDeals).toLocaleString('en-US')} extra deals a year at these inputs`;
    };
    el.appendChild(h('div.view-inner.value',
      h('div.v-crumb', h('a', { href: '#/run/4' }, icon('left'), C.run.back), h('span', `Chapter 4 · Run the Network · ${C.run.steps[4].label}`)),
      h('div.v-head', h('div', h('div.kicker', V.kicker), h('h2.h-lg', V.title)),
        h('div.v-anchor', h('span', 'The destination'), h('b', V.anchor), h('em', V.anchorNote))),
      h('div.v-grid',
        h('div.v-inputs.card', h('h3.h-sm', V.inputsTitle), h('p.muted.small', V.inputsNote), inputs),
        h('div.v-out',
          h('div.v-illus', icon('alert'), V.illustrative),
          h('div.v-levers', levers),
          h('p.v-extra', extra),
          h('details.v-formulas', h('summary', V.formulas), V.formulaText.map((t) => h('p', t)))),
        h('aside.v-csm.card',
          h('h3.h-sm', V.csmTitle),
          h('div.csm-grid', V.csm.map((c) => h('div.csm', h('strong', c.v), h('span', c.l)))),
          h('p.csm-foot', '*' + V.csmFoot)))));
    update();
  }
};
