import { gsap } from 'gsap';
import { h, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { openModal } from '../lib/modal.js';
import { sparkle, ring, toast } from '../lib/fx.js';
import C from '../content.json';

const K = C.wheel.cbo;
const WINDOW = 16; // the demo org's FDD decision window (days)

export function openCbo(ctx) {
  let day = 11; // receipt signed 11 days ago, like the demo record
  const done = new Set([0, 1, 8]); // application, FDD receipt, background check
  const r = ring(150, 12);
  const dayNum = h('strong', String(day));
  const left = h('span.cb-left');
  const slider = h('input', { type: 'range', min: 0, max: 20, value: day, 'aria-label': 'Days since the FDD receipt was signed', 'data-noswipe': '' });
  const msg = h('div.cb-msg', { role: 'alert' });
  const count = h('b');
  const list = h('ul.cb-list', K.checklist.map((item, i) => {
    const b = h('button.cb-item', { type: 'button', class: done.has(i) ? 'on' : '', 'aria-pressed': String(done.has(i)) }, h('span.cb-box', icon('check')), h('span', item), i === 7 ? h('em', 'Legal separation') : null);
    b.onclick = () => { if (done.has(i)) done.delete(i); else { done.add(i); sparkle(b, 10); } b.classList.toggle('on', done.has(i)); b.setAttribute('aria-pressed', String(done.has(i))); upd(); };
    return h('li', b);
  }));
  const path = h('ol.sf-path.cb-path', ['Application', 'Disclosure', 'Decision Pending', 'Closing', 'Closed'].map((s, i) => h('li', { class: i < 2 ? 'done' : i === 2 ? 'cur' : '' }, h('button', { type: 'button', tabindex: -1 }, i < 2 ? icon('check') : s))));
  const upd = () => {
    dayNum.textContent = day; r.set(Math.min(1, day / WINDOW), day >= WINDOW ? '#78BE21' : '#0D9DDB');
    left.textContent = day >= WINDOW ? 'Legal window passed' : `${WINDOW - day} days to the earliest sign date`;
    count.textContent = `${done.size} of ${K.checklist.length}`;
  };
  slider.addEventListener('input', () => { day = +slider.value; upd(); msg.textContent = ''; msg.className = 'cb-msg'; });
  const move = h('button.btn.small', { type: 'button' }, icon('arrow'), K.move);
  const over = h('button.btn.small.ghost', { type: 'button' }, icon('shield'), K.tryOverride);
  move.onclick = () => {
    if (day < WINDOW) { msg.className = 'cb-msg err'; msg.innerHTML = ''; msg.append(icon('alert'), h('span', K.legal)); if (!reduced()) gsap.fromTo(msg, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); return; }
    if (done.size < K.checklist.length) { msg.className = 'cb-msg err'; msg.innerHTML = ''; msg.append(icon('alert'), h('span', 'Complete the signing checklist before Closed Won: SSA, franchise agreement, guaranty, Restricted Party Joinder, promissory note or cash, Independent Business Acknowledgment and background check.')); return; }
    msg.className = 'cb-msg ok'; msg.innerHTML = ''; msg.append(icon('check'), h('span', K.ready));
    path.querySelectorAll('li').forEach((li, i) => { li.className = i <= 3 ? 'done' : 'cur'; });
    sparkle(path, 34); ctx.complete('cbo');
  };
  over.onclick = () => { msg.className = 'cb-msg err'; msg.innerHTML = ''; msg.append(icon('lock'), h('span', h('b', K.noOverride), ' Not even corporate can override this one.')); toast(K.noOverride, 'lock'); };
  upd();
  openModal({
    title: 'Franchise sales · Take the wheel',
    body: h('div.cb',
      h('div.cb-head', h('div.sf-ico.opp', icon('user')), h('div', h('span', 'Opportunity · CBO franchise'), h('b', K.title))), path,
      h('div.cb-grid',
        h('div.cb-window.card', h('h3.h-sm', K.window), h('div.cb-ring', r, h('div.cb-c', h('span', K.day), dayNum, h('em', `of ${WINDOW}`))), left,
          h('label.cb-slide', 'Fast-forward time', slider), h('p.muted.small', 'The earliest legal sign date is calculated from the signed FDD receipt, not remembered.')),
        h('div.cb-check.card', h('div.cb-ch', h('h3.h-sm', 'Signing checklist'), count), list),
        h('div.cb-act', move, over, msg)),
      h('p.w-foot', icon('shield'), 'Checklist and rule messages come from the JAN-PRO demo org. Illustrative demo data.'))
  });
}
