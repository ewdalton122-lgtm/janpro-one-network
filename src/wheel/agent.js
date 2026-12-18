import { h, asset, sleep } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { present } from '../lib/modal.js';
import { sparkle, typeInto, ring } from '../lib/fx.js';
import C from '../content.json';

const A = C.wheel.agent;

export function openAgent(ctx, opts = {}) {
  const log = h('div.ag-log', { role: 'log', 'aria-live': 'polite' });
  const chips = h('div.ag-chips');
  let asked = 0;
  const bubble = (who, text) => { const b = h('div.ag-b', { class: who }, text || ''); log.appendChild(b); log.scrollTop = log.scrollHeight; return b; };
  const typing = () => { const t = h('div.ag-b.bot.typing', h('i'), h('i'), h('i')); log.appendChild(t); log.scrollTop = log.scrollHeight; return t; };
  const ask = async (c, btn) => {
    btn.disabled = true; bubble('me', c.q);
    const t = typing(); await sleep(700); t.remove();
    const b = bubble('bot'); await typeInto(b, c.a, 10);
    if (c.card) {
      const deck = h('div.ag-deck', h('div.ag-deck-h', h('img', { src: asset('assets/brand/janpro-white.png'), alt: '' }), 'Fitness centers · 4 slides'),
        h('div.ag-slides', ['Customized plans', 'Flexible schedules', 'High-touch disinfection', 'Specialized floor care'].map((s, i) => h('div.ag-slide', { style: { animationDelay: i * .15 + 's' } }, h('b', String(i + 1)), s))));
      log.appendChild(deck); log.scrollTop = log.scrollHeight;
    }
    if (c.book) {
      const f = h('form.ag-form', h('label', 'Email', h('input', { type: 'email', value: A.email })), h('label', 'ZIP', h('input', { type: 'text', value: A.zip, maxlength: 5 })), h('button.btn.small.green', { type: 'submit' }, 'Send'));
      log.appendChild(f); log.scrollTop = log.scrollHeight;
      f.addEventListener('submit', async (e) => {
        e.preventDefault(); f.querySelectorAll('input,button').forEach((x) => x.disabled = true);
        const t2 = typing(); await sleep(800); t2.remove();
        bubble('bot', 'Thank you! Your local JAN-PRO office will reach out shortly to schedule your free walkthrough.');
        const r = ring(56, 6); r.set(0);
        const card = h('div.ag-lead', r, h('div', h('b', A.booked), h('span', A.bookedSub)));
        side.appendChild(card); requestAnimationFrame(() => setTimeout(() => r.set(.12), 60));
        sparkle(card, 34); ctx.complete('agent');
      });
    }
    if (++asked >= 2) chips.classList.add('more');
  };
  A.chips.forEach((c) => { const b = h('button.ag-chip', { type: 'button' }, c.q); b.onclick = () => ask(c, b); chips.appendChild(b); });
  bubble('bot', A.greet);
  const side = h('div.ag-side',
    h('h3.h-sm', 'Behind the scenes'),
    h('ul.ag-know', ['Grounded on approved JAN-PRO content', 'Knows services, ICP and qualification rules', 'Any language, 24/7', 'Hands the lead to Salesforce with full context'].map((t) => h('li', icon('check'), t))));
  const site = h('div.browser.ag-browser',
    h('div.bar', h('i'), h('i'), h('i'), h('div.url', A.site)),
    h('div.body',
      h('div.ag-site', h('img', { src: asset('assets/brand/janpro-logo-color.png'), alt: 'JAN-PRO' }), h('div.ag-hero', h('b', 'The Highest Level of Commercial Cleaning Services, Guaranteed.'), h('span', 'Certified local owners · Measurable Cleaning. Guaranteed Results®'))),
      h('div.ag-widget', h('div.ag-wh', h('img', { src: asset('assets/brand/agentforce-icon.png'), alt: '' }), h('b', 'JAN-PRO assistant'), h('span.on', 'Online')), log, chips)));
  return present({ title: 'AI search to agent · Take the wheel', body: h('div.ag', site, side, h('p.w-foot', icon('alert'), 'Illustrative website-agent experience based on the Dec 17 demo. Answers drawn from public JAN-PRO messaging.')) }, opts.mount);
}
