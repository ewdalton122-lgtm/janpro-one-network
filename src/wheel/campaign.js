import { gsap } from 'gsap';
import { h, asset, sleep, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { present } from '../lib/modal.js';
import { sparkle, toast } from '../lib/fx.js';
import C from '../content.json';

const K = C.wheel.campaign;
const SKY = {
  Atlanta: '<path d="M0 120V80h18V60h10v20h14V40h8V20h6v20h8v40h12V55h16v65h12V70h10V30h4v40h12v50h18V85h14v35h20V65h12v55" fill="#0D9DDB"/><circle cx="210" cy="30" r="14" fill="#E8892B"/>',
  Nashville: '<path d="M0 120V90h20V70h12v20h16V60h10l8-26 8 26h10v60h14V75h18v45h12V85h20v35h16V60l10-14 10 14v60h14" fill="#0D9DDB"/><path d="M58 34v-8M88 34v-8" stroke="#0D9DDB" stroke-width="3"/><circle cx="215" cy="28" r="12" fill="#E8892B"/>',
  'Tampa Bay': '<path d="M0 120V95h24V70h14v25h18V55h12v65h16V80h14V45h10v75h16V90h20v30h22V70h12v50" fill="#0D9DDB"/><path d="M0 112c20-6 40 6 60 0s40-6 60 0 40 6 60 0 40-6 60 0" stroke="#78BE21" stroke-width="5" fill="none"/><circle cx="205" cy="32" r="16" fill="#E8892B"/>'
};
const sk = (c) => `<svg viewBox="0 0 240 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${SKY[c]}</svg>`;

export function openCampaign(ctx, opts = {}) {
  const tag = h('input', { type: 'text', value: K.tagline, 'aria-label': K.taglineLabel, maxlength: 40 });
  const gen = h('button.btn.green', { type: 'button' }, icon('spark'), K.generate);
  const brief = h('div.cp-brief.card', { hidden: true });
  const seq = h('ol.cp-seq', { hidden: true });
  const emailHero = h('div.em-hero', { html: sk('Atlanta') });
  const emailTitle = h('h4.em-title', K.tagline);
  const email = h('div.cp-email', { hidden: true },
    h('div.em-lock.em-head', { 'data-lock': '' }, h('img', { src: asset('assets/brand/janpro-white.png'), alt: 'JAN-PRO' }), h('span.lk', icon('lock'))),
    h('div.em-edit', emailHero, h('span.em-city', 'Atlanta hub')),
    h('div.em-body', emailTitle, h('p', 'Book a free floor-care walkthrough this spring and get your floors looking their best.'), h('span.em-cta', { 'data-lock': '' }, 'Book my walkthrough', h('span.lk', icon('lock')))),
    h('div.em-lock.em-foot', { 'data-lock': '' }, 'Measurable Cleaning. Guaranteed Results® · Unsubscribe', h('span.lk', icon('lock'))));
  const regionalBtn = h('button.btn.small', { type: 'button', hidden: true }, icon('user'), K.regional);
  const picker = h('div.cp-pick', { hidden: true }, h('b', K.pick), h('div.cp-cities', K.cities.map((c) => h('button', { type: 'button', 'data-c': c, html: sk(c) + `<span>${c}</span>` }))));
  const role = h('div.cp-role', h('span.badge', 'Viewing as: Corporate marketing'));
  gen.onclick = async () => {
    gen.disabled = true;
    emailTitle.textContent = tag.value || K.tagline;
    brief.hidden = false; brief.innerHTML = '';
    brief.append(h('div.cp-bh', icon('spark'), h('b', 'Campaign brief'), h('span.badge.ok', 'Brand check passed')));
    for (const [a, b] of K.brief) { const row = h('div.cp-row', h('span', a), h('b', b)); brief.appendChild(row); if (!reduced()) gsap.from(row, { opacity: 0, x: -12, duration: .3 }); await sleep(260); }
    seq.hidden = false; seq.innerHTML = '';
    for (const [i, s] of K.sequence.entries()) { const li = h('li', icon(i === 1 ? 'clock' : i === 3 ? 'sms' : i === 4 ? 'user' : 'mail'), h('span', s)); seq.appendChild(li); if (!reduced()) gsap.from(li, { opacity: 0, y: 10, duration: .3 }); await sleep(220); }
    email.hidden = false; if (!reduced()) gsap.from(email, { opacity: 0, y: 20, duration: .5 });
    regionalBtn.hidden = false; sparkle(email, 20);
  };
  regionalBtn.onclick = () => {
    role.innerHTML = ''; role.append(h('span.badge.ok', 'Viewing as: Atlanta hub marketer'), h('span.muted.small', ' Locked blocks are corporate-approved. Personalize the rest.'));
    email.classList.add('regional'); picker.hidden = false; regionalBtn.hidden = true;
  };
  email.addEventListener('click', (e) => {
    const lk = e.target.closest('[data-lock]');
    if (lk && email.classList.contains('regional')) { lk.classList.remove('shake'); void lk.offsetWidth; lk.classList.add('shake'); toast(K.locked, 'lock'); }
  });
  picker.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    emailHero.innerHTML = sk(b.dataset.c); email.querySelector('.em-city').textContent = b.dataset.c + ' office';
    picker.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    sparkle(emailHero, 24); ctx.complete('campaign');
  });
  return present({
    title: 'Campaign once, scale everywhere · Take the wheel',
    body: h('div.cp',
      h('div.cp-left',
        h('div.cp-prompt.card', h('span.muted.small', 'Describe the goal in plain language'), h('p', '“' + K.prompt + '”'), h('label.cp-tag', K.taglineLabel, tag), gen),
        brief, seq),
      h('div.cp-right', role, email, regionalBtn, picker),
      h('p.w-foot', icon('alert'), 'Illustrative campaign experience based on the Dec 17 demo.'))
  }, opts.mount);
}
