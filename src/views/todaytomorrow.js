import { h, clamp, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, trail } from '../lib/fx.js';
import C from '../content.json';

const T = C.todayTomorrow;
const MESS = [
  ['XLS', 'Report_Nov_FINAL_v3.xlsx', 'Arrives weeks late'],
  ['?', 'Lead source: unknown', 'Who called back?'],
  ['✎', 'Bid on a napkin', 'Every office prices differently'],
  ['⚙', '12 different tools', 'Too flexible, too hard to use']
];
function mini(kind) {
  if (kind === 'chart') return h('div.tm-mini.k-chart', [40, 62, 55, 78, 70, 92].map((v, i) => h('i', { style: { height: v + '%', animationDelay: i * .08 + 's' } })), h('span.live', h('b'), 'Live'));
  if (kind === 'route') return h('div.tm-mini.k-route', h('span.hubdot'), h('span.line'), h('span.office', 'Nashville'), h('span.clock', icon('clock'), '00:52'));
  if (kind === 'phone') return h('div.tm-mini.k-phone', h('span', icon('mic')), h('b', 'Proposal sent'), h('em', 'from the parking lot'));
  return h('div.tm-mini.k-shield', ['Stage gates', 'Approvals', 'Logged overrides', 'Clean handoff'].map((t) => h('span', icon('check'), t)));
}

export default {
  id: 'today-tomorrow', label: 'Today / Tomorrow',
  build(el, ctx) {
    let wiped = new Set();
    const cards = T.cards.map((c, i) => {
      const handle = h('div.sq-handle', { role: 'slider', tabindex: 0, 'aria-label': `Wipe card ${i + 1} from today to tomorrow`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, h('span.sq-blade'), h('span.sq-grip', icon('squeegee')));
      const tomorrow = h('div.tt-face.tomorrow', h('span.tt-tag.green', 'Tomorrow'), h('div.tt-ico', icon(c.icon)), h('h3', c.tomorrowTitle), h('p', c.tomorrow), mini(c.icon));
      const today = h('div.tt-face.today',
        h('span.tt-tag', 'Today · what we heard'),
        h('div.mess', h('span.sticky', MESS[i][0]), h('span.scrawl', MESS[i][1]), h('span.scrawl2', MESS[i][2])),
        h('p.tt-today', c.today));
      const card = h('div.tt-card', { 'data-noswipe': '' }, tomorrow, today, handle);
      let p = 0;
      const set = (v, user = true) => {
        p = clamp(v, 0, 1);
        today.style.clipPath = `inset(0 0 0 ${p * 100}%)`;
        handle.style.left = p * 100 + '%';
        handle.setAttribute('aria-valuenow', Math.round(p * 100));
        if (p > .92 && !wiped.has(i)) {
          wiped.add(i); set(1, false); card.classList.add('clean'); sparkle(card, 30);
          if (wiped.size >= 1) ctx.complete('wipe');
        }
      };
      let drag = false;
      const move = (e) => {
        if (!drag) return; const r = card.getBoundingClientRect();
        set((e.clientX - r.left) / r.width);
        if (Math.random() > .5) trail(e.clientX, r.top + Math.random() * r.height);
      };
      card.addEventListener('pointerdown', (e) => { drag = true; card.setPointerCapture(e.pointerId); move(e); });
      card.addEventListener('pointermove', move);
      card.addEventListener('pointerup', () => { drag = false; if (p < .92 && p > 0) set(p); });
      handle.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); set(p + .1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); set(p - .1); }
        if (e.key === 'End' || e.key === 'Enter') { e.preventDefault(); set(1); }
      });
      card.wipeAll = () => {
        if (reduced()) return set(1);
        const t0 = performance.now(); const from = p;
        const stepf = (t) => { const k = Math.min(1, (t - t0) / 700); set(from + (1 - from) * k); if (k < 1) requestAnimationFrame(stepf); };
        requestAnimationFrame(stepf);
      };
      set(0);
      return card;
    });
    el.appendChild(h('div.view-inner.tt',
      h('div.tt-head',
        h('div', h('div.kicker', T.kicker), h('h2.h-lg', T.title)),
        h('div.tt-hint', icon('squeegee'), T.hint,
          h('button.linkish', { type: 'button', onclick: () => cards.forEach((c, i) => setTimeout(() => c.wipeAll(), i * 220)) }, 'Wipe them all'))),
      h('div.tt-grid', cards)));
  }
};
