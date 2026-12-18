import { gsap } from 'gsap';
import { h, sleep, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { openModal } from '../lib/modal.js';
import { sparkle, toast } from '../lib/fx.js';
import C from '../content.json';

const L = C.wheel.leadwork;
// The demo org's nine lead-score factors (JP_ScoringService), with Frank Johnson's real values.
const FACTORS = [
  { l: 'Facility type', d: 'Dental Offices', p: 15, max: 15 },
  { l: 'Square footage', d: '4,200 sq ft', p: 10, max: 15 },
  { l: 'Served territory', d: 'ZIP routed to Nashville', p: 10, max: 10 },
  { l: 'Intake channel', d: 'AI Concierge', p: 10, max: 15 },
  { l: 'Pain points described', d: '“Our cleaner keeps skipping the operatories…”', p: 10, max: 10 },
  { l: 'Cleaning frequency chosen', d: '3x/wk', p: 5, max: 5 },
  { l: 'Current provider named', d: 'Local independent cleaner', p: 10, max: 10 },
  { l: 'Budget on file', d: '$1,150/mo today', p: 10, max: 10 },
  { l: 'Unhappy with current provider', d: 'No complaint keywords', p: 0, max: 10, off: true }
];
const grade = (sc) => (sc >= 60 ? 'A' : sc >= 45 ? 'B' : 'C');

function pathEl(steps, cur) {
  return h('ol.sf-path', steps.map((s, i) => h('li', { class: i < cur ? 'done' : i === cur ? 'cur' : '', 'data-i': i }, h('button', { type: 'button' }, i < cur ? icon('check') : s))));
}

export function openLeadwork(ctx) {
  let stage = 0, logged = false, secs = 31 * 60;
  const clock = h('strong.sf-clock', '31m');
  const clockCard = h('div.sf-stl.warn', h('span', 'Speed to Lead'), clock, h('em', 'Waiting · SLA is 60 min'));
  const toastBox = h('div.sf-toast', { role: 'alert', hidden: true });
  let path = pathEl(L.path, 0);
  const pathWrap = h('div.sf-pathwrap', path, h('button.sf-mark', { type: 'button' }, icon('check'), 'Mark Status as Complete'));
  const tick = setInterval(() => { if (!logged) { secs += 9; clock.textContent = Math.floor(secs / 60) + 'm'; } }, 1000);

  const tryAdvance = async (to) => {
    if (to !== stage + 1) return;
    if (stage === 0 && !logged) {
      toastBox.hidden = false; toastBox.innerHTML = '';
      toastBox.append(icon('alert'), h('div', h('b', 'We hit a snag.'), h('p', L.gate)));
      if (!reduced()) gsap.fromTo(pathWrap, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1, .3)' });
      return;
    }
    toastBox.hidden = true;
    stage = to;
    const np = pathEl(L.path, stage); path.replaceWith(np); path = np; bindPath();
    sparkle(np.children[stage], 26);
    if (stage === 1) { toast('Engaged. Somebody actually engaged.', 'check'); ctx.complete('leadwork'); }
  };
  const bindPath = () => path.querySelectorAll('li').forEach((li) => li.querySelector('button').addEventListener('click', () => tryAdvance(+li.dataset.i)));
  bindPath();
  pathWrap.querySelector('.sf-mark').addEventListener('click', () => tryAdvance(stage + 1));

  const callBtn = h('button.sf-btn', { type: 'button' }, icon('phone'), L.logCall);
  const composer = h('div.sf-composer', { hidden: true },
    h('label', 'Comments', h('textarea', { rows: 3 }, L.callNote)),
    h('div.sf-row', h('span.muted.small', 'Call · Connected · Today'), h('button.sf-btn.brand', { type: 'button' }, L.save)));
  callBtn.onclick = () => { composer.hidden = false; composer.querySelector('textarea').focus(); };
  composer.querySelector('.brand').onclick = () => {
    logged = true; composer.hidden = true; clearInterval(tick);
    clockCard.className = 'sf-stl ok'; clock.textContent = '38m'; clockCard.querySelector('em').textContent = L.responded;
    activity.prepend(h('li', icon('phone'), h('div', h('b', 'Call · Connected'), h('span', L.callNote))));
    sparkle(clockCard, 24); toast('Call logged. The response clock stopped.', 'clock');
  };
  const activity = h('ul.sf-activity', h('li', icon('clock'), h('div', h('b', 'After-hours lead · call by 8:00 AM'), h('span', 'Task · Marcus Reed'))));

  const guard = h('div.sf-record',
    h('div.sf-head', h('div.sf-ico.lead', icon('star')), h('div', h('span', 'Lead'), h('b', 'Marietta Dental Group')),
      h('div.sf-hl', [['Facility Type', 'Dental Offices'], ['Approx. Sq Ft', '4,200'], ['Franchise Office', 'Nashville'], ['Intake Channel', 'AI Concierge'], ['Lead Grade', 'A']].map(([a, b]) => h('div', h('span', a), h('b', b))))),
    pathWrap, toastBox,
    h('div.sf-cols',
      h('div.sf-col',
        h('div.sf-banner', icon('building'), h('b', 'CLIENT LEAD'), 'Wants commercial cleaning', h('span.sf-next', 'NEXT STEP · Book the site walk')),
        h('div.sf-newbiz', icon('check'), h('div', h('b', 'New business. No match found.'), h('span', 'Checked against every client account and open lead by email, phone, company and address.'))),
        h('blockquote.sf-quote', '“Booked a free walkthrough through the website chat. Our cleaner keeps skipping the operatories, and two patients mentioned dusty exam rooms last month.”')),
      h('div.sf-col.side', clockCard, h('div.sf-card', h('div.sf-tabs', h('b', 'Activity')), h('div.sf-acts', callBtn), composer, activity))));

  // score lab
  const scoreNum = h('strong', '80'); const gradeEl = h('span.grade', 'A');
  const bar = h('div.sl-bar', h('i'), h('em.ta', { style: { left: '60%' } }, 'A'), h('em.tb', { style: { left: '45%' } }, 'B'));
  let tuned = 0;
  const recompute = () => {
    const sc = Math.min(100, FACTORS.reduce((a, f) => a + (f.on ? f.p : 0), 0));
    scoreNum.textContent = sc; const g = grade(sc); gradeEl.textContent = g; gradeEl.className = 'grade g' + g;
    bar.querySelector('i').style.width = sc + '%';
  };
  FACTORS.forEach((f) => { f.on = !f.off; if (f.off) f.p = f.max; });
  FACTORS[8].p = 10; FACTORS[8].on = false;
  const lab = h('div.score-lab',
    h('div.sl-top', h('div.sl-score', h('span', 'Lead score'), scoreNum, gradeEl), bar),
    h('p.muted', L.scoreNote),
    h('ul.sl-list', FACTORS.map((f) => {
      const cb = h('input', { type: 'checkbox', checked: f.on });
      cb.addEventListener('change', () => { f.on = cb.checked; recompute(); if (++tuned === 2) ctx.complete('score'); });
      return h('li', h('label', cb, h('span.sl-l', h('b', f.l), h('em', f.d)), h('span.sl-p', `+${f.p}`, h('small', ` / ${f.max}`))));
    })));
  recompute();

  // identity
  const idPane = h('div.id-pane');
  const idList = h('div.id-list', L.identity.map((it, i) => h('button.id-item', { type: 'button', onclick: () => showId(i) }, h('b', it.who.split(' · ')[1]), h('span', it.who.split(' · ')[0]))));
  const showId = (i) => {
    idList.querySelectorAll('.id-item').forEach((b, k) => b.classList.toggle('on', k === i));
    const it = L.identity[i];
    idPane.innerHTML = '';
    const box = h('div.id-box', { class: it.kind }, icon(it.kind === 'new' ? 'check' : it.kind === 'customer' ? 'star' : 'merge'), h('div', h('b', it.title), h('p', it.body)));
    idPane.append(h('div.id-who', it.who), box);
    if (it.merge) {
      const recs = h('div.id-recs', h('div.id-rec', h('b', 'Priya Patel'), h('span', 'Hillsboro Pediatric Dental · Phone · today')), h('div.id-rec', h('b', 'Priya Patel'), h('span', 'Hillsboro Pediatric Dentistry · Web · 3 days ago')));
      const mb = h('button.btn.small', { type: 'button' }, icon('merge'), it.merge);
      mb.onclick = () => {
        const [a, b] = recs.children;
        if (!reduced()) { gsap.to(b, { y: -a.offsetHeight - 8, opacity: 0, duration: .5 }); }
        setTimeout(() => { b.remove(); a.classList.add('merged'); a.querySelector('span').textContent = 'One record of truth · all activity merged'; sparkle(a, 30); ctx.complete('identity'); }, reduced() ? 0 : 520);
        mb.remove();
      };
      idPane.append(recs, mb);
    }
  };
  showId(0);
  const ident = h('div.ident', idList, idPane);

  const panes = [guard, lab, ident];
  const tabs = h('div.w-tabs', { role: 'tablist' }, L.tabs.map((t, i) => h('button', { type: 'button', role: 'tab', 'aria-selected': i === 0 ? 'true' : 'false', onclick: () => sel(i) }, t)));
  const paneWrap = h('div.w-pane', guard);
  const sel = (i) => { tabs.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-selected', String(k === i))); paneWrap.innerHTML = ''; paneWrap.appendChild(panes[i]); };
  openModal({ title: 'Work the lead · Take the wheel', body: h('div.lw', tabs, paneWrap, h('p.w-foot', icon('shield'), 'Gate message and scoring factors taken from the JAN-PRO demo org. Illustrative demo data.')), onClose: () => clearInterval(tick) });
}
