import { h, asset } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { openModal } from '../lib/modal.js';
import { sparkle, celebrate } from '../lib/fx.js';
import { ORG } from '../lib/map.js';
import C from '../content.json';

const B = C.wheel.balance;
// Balance index = open client demand / working CBOs / 10 (JP_OfficeBalanceService). 50–150 is balanced.
const idx = (demand, cbos) => (cbos > 0 ? demand / cbos / 10 : 999);
const status = (i) => (i > 150 ? ['warn', B.needCbos] : i < 50 ? ['info', B.needClients] : ['ok', B.balanced]);

function gauge(name) {
  const fill = h('i.g-fill'); const mark = h('b.g-mark'); const val = h('strong'); const st = h('span.g-st');
  const el = h('div.bg-office.card', h('div.bg-oh', icon('building'), h('b', name), st), h('div.g-track', h('span.g-band'), fill, mark, h('em.g50', '50'), h('em.g150', '150')), h('div.bg-val', h('span', 'Balance index'), val), h('div.bg-meta'));
  el.set = (i, meta) => {
    const p = Math.min(100, (Math.min(i, 250) / 250) * 100);
    fill.style.width = p + '%'; mark.style.left = p + '%'; val.textContent = Math.round(i);
    const [cls, label] = status(i); st.className = 'g-st ' + cls; st.textContent = label; el.dataset.state = cls;
    el.querySelector('.bg-meta').textContent = meta;
  };
  return el;
}

export function openBalance(ctx) {
  const lr = ORG.offices['Little Rock'], tb = ORG.offices['Tampa Bay'];
  const gLR = gauge('Little Rock'), gTB = gauge('Tampa Bay');
  const recruit = h('input', { type: 'range', min: 0, max: 8, step: 1, value: 0, 'aria-label': B.recruit, 'data-noswipe': '' });
  const market = h('input', { type: 'range', min: 0, max: 16000, step: 500, value: 0, 'aria-label': B.market, 'data-noswipe': '' });
  const rv = h('output', '+0 CBOs'), mv = h('output', '+$0/mo');
  const win = h('div.bg-win', { role: 'status', 'aria-live': 'polite' });
  let won = false;
  const upd = () => {
    const addC = +recruit.value, addD = +market.value;
    rv.textContent = `+${addC} working CBOs`; mv.textContent = `+$${addD.toLocaleString('en-US')}/mo demand`;
    const iLR = idx(lr.demand, lr.working + addC), iTB = idx(tb.demand + addD, tb.working);
    gLR.set(iLR, `${lr.working + addC} working CBOs · $${lr.demand.toLocaleString('en-US')}/mo open demand`);
    gTB.set(iTB, `${tb.working} working CBOs · $${(tb.demand + addD).toLocaleString('en-US')}/mo open demand`);
    const ok = gLR.dataset.state === 'ok' && gTB.dataset.state === 'ok';
    if (ok && !won) { won = true; win.textContent = B.win; celebrate(); ctx.complete('balance'); }
    if (!ok) { win.textContent = ''; won = false; }
  };
  recruit.addEventListener('input', upd); market.addEventListener('input', upd);
  upd();
  openModal({
    title: B.title + ' · Take the wheel',
    body: h('div.bg',
      h('p.lead', B.intro),
      h('div.bg-grid',
        h('div.bg-col', gLR, h('label.bg-lever', h('span', icon('user'), B.recruit, rv), recruit)),
        h('div.bg-col', gTB, h('label.bg-lever', h('span', icon('mail'), B.market, mv), market))),
      win,
      h('div.bg-shot', h('img', { src: asset('assets/screens/balance.webp'), alt: 'Office Balance in the demo org' }), h('span', 'The same view in the demo org: Network Performance › Office Balance')),
      h('p.w-foot', icon('chart'), B.formula + ' Starting values from the demo org. Illustrative demo data.'))
  });
}
