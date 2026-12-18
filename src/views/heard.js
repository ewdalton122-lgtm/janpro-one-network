import { h, clamp, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, trail } from '../lib/fx.js';
import C from '../content.json';

const H = C.heard;

/** "What we heard": from → to, one row per pain point. Each tomorrow cell starts under grime; wipe it clean. */
export default {
  id: 'heard', label: 'What we heard',
  build(el, ctx) {
    const wiped = new Set();
    const rows = H.rows.map((r, i) => {
      const handle = h('div.hd-handle', { role: 'slider', tabindex: 0, 'aria-label': `Wipe row ${i + 1} into tomorrow`, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': 0 }, h('span.hd-blade'), h('span.hd-grip', icon('squeegee')));
      const grime = h('div.hd-grime', h('span', H.tomorrowTag));
      const see = h('a.hd-see', { href: r.route }, H.see, icon('arrow'));
      const tomorrow = h('div.hd-tm', { 'data-noswipe': '' },
        h('div.hd-tmin', h('span.hd-ico', icon(r.icon)), h('div', h('span.hd-tag.tm', H.tomorrowTag), h('h3', r.tomorrow), h('p', r.tomorrowBody), see)),
        grime, handle);
      let p = 0;
      const set = (v) => {
        p = clamp(v, 0, 1);
        grime.style.clipPath = `inset(0 0 0 ${p * 100}%)`;
        handle.style.left = p * 100 + '%';
        handle.setAttribute('aria-valuenow', Math.round(p * 100));
        if (p > .9 && !wiped.has(i)) {
          wiped.add(i); p = 1; grime.style.clipPath = 'inset(0 0 0 100%)'; handle.style.left = '100%';
          row.classList.add('clean'); sparkle(tomorrow, 26); ctx.complete('heard');
          if (wiped.size === H.rows.length) allBtn.hidden = true;
        }
      };
      const wipeAnim = () => new Promise((res) => {
        if (wiped.has(i)) return res();
        if (reduced()) { set(1); return res(); }
        const t0 = performance.now(), from = p;
        const f = (t) => {
          const k = Math.min(1, (t - t0) / 650); set(from + (1 - from) * k);
          if (Math.random() > .55) { const b = tomorrow.getBoundingClientRect(); trail(b.left + b.width * p, b.top + Math.random() * b.height); }
          if (k < 1) requestAnimationFrame(f); else res();
        };
        requestAnimationFrame(f);
      });
      let drag = false;
      const move = (e) => {
        if (!drag) return; const b = tomorrow.getBoundingClientRect();
        set((e.clientX - b.left) / b.width);
        if (Math.random() > .5) trail(e.clientX, b.top + Math.random() * b.height);
      };
      tomorrow.addEventListener('pointerdown', (e) => { if (wiped.has(i) || e.target.closest('a')) return; drag = true; tomorrow.setPointerCapture(e.pointerId); move(e); });
      tomorrow.addEventListener('pointermove', move);
      tomorrow.addEventListener('pointerup', () => { drag = false; });
      handle.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); set(p + .12); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); set(p - .12); }
        if (e.key === 'Enter' || e.key === 'End') { e.preventDefault(); wipeAnim(); }
      });
      const arrow = h('button.hd-arrow', { type: 'button', 'aria-label': `Show tomorrow: ${r.tomorrow}`, onclick: () => wipeAnim() }, icon('arrow'));
      const row = h('div.hd-row',
        h('div.hd-today', h('span.hd-tag', H.todayTag), h('h3', r.today), h('p', r.todayBody)),
        arrow, tomorrow);
      row.wipe = wipeAnim;
      set(0);
      return row;
    });
    const allBtn = h('button.linkish', { type: 'button', onclick: async () => { for (const r of rows) { r.wipe(); await new Promise((s) => setTimeout(s, 180)); } } }, H.wipeAll);

    // priorities: tap a chip to see which chapters deliver it
    const pop = h('div.hd-pop', { role: 'status', 'aria-live': 'polite', hidden: true });
    const chips = H.priorities.map((pr) => {
      const b = h('button.hd-chip', { type: 'button', 'aria-expanded': 'false' }, pr.t);
      b.addEventListener('click', () => {
        const open = b.getAttribute('aria-expanded') === 'true';
        chips.forEach((c) => c.setAttribute('aria-expanded', 'false'));
        if (open) { pop.hidden = true; return; }
        b.setAttribute('aria-expanded', 'true');
        pop.innerHTML = '';
        pop.append(h('b', pr.t), h('ul', pr.where.map(([t, href]) => h('li', h('a', { href }, t, icon('arrow'))))));
        pop.hidden = false;
        const pb = b.getBoundingClientRect(), wb = foot.getBoundingClientRect();
        pop.style.left = Math.max(0, Math.min(wb.width - 340, pb.left - wb.left)) + 'px';
        sparkle(b, 12);
      });
      return b;
    });
    const isPrivate = C.dock.some((d) => d.id === 'response');
    const foot = h('div.hd-foot',
      h('span.hd-plabel', H.prioritiesLabel), chips, pop,
      h('div.hd-next',
        isPrivate ? h('a.btn.small.ghost', { href: '#/response' }, icon('doc'), H.response) : null,
        h('button.btn.green', { type: 'button', onclick: () => ctx.go('#/doors') }, H.next, icon('arrow'))));

    el.appendChild(h('div.view-inner.heard',
      h('div.hd-head',
        h('div', h('div.kicker', H.kicker), h('h2.h-lg', H.title)),
        h('div.hd-intro', h('p', H.intro), h('div.hd-hint', icon('squeegee'), h('span', H.hint), allBtn))),
      h('div.hd-rows', rows),
      foot));
  }
};
