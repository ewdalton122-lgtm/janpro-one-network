import { gsap } from 'gsap';
import { h, s, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, trail, celebrate } from '../lib/fx.js';
import { openModal } from '../lib/modal.js';
import { buildMap, city, HQ, WEB, DEMO_OFFICES, cityNames, arcPath, pulseAlong } from '../lib/map.js';
import C from '../content.json';

const B = C.beatclock;
const LIFE = 9000;          // one "hour" on the game clock
const N = 12;

function schedule() {
  const pool = cityNames.filter((n) => n !== HQ);
  const picks = [];
  for (let i = 0; i < N; i++) picks.push({ i, name: i % 3 === 0 ? DEMO_OFFICES[(i / 3) % DEMO_OFFICES.length] : pool[(i * 7 + 3) % pool.length], at: 400 + i * 1500, weekend: i === 2 || i === 7 || i === 10 });
  return picks;
}

export function openBeatClock(ctx) {
  const map = buildMap({ cls: 'game-map' });
  const score = h('div.bc-score', h('b', '0'), h('span', ` / ${N} within the hour`));
  const status = h('div.bc-status', { role: 'status', 'aria-live': 'polite' }, B.intro);
  const startBtn = h('button.btn.green', { type: 'button' }, icon('clock'), B.start);
  const rule = h('p.bc-rule', B.todayRule);
  const stage = h('div.bc-stage', { 'data-noswipe': '' }, map.svg, h('div.bc-wipe'));
  const body = h('div.bc', h('div.bc-top', h('div', rule, status), score), stage, h('div.bc-actions', startBtn));
  const m = openModal({ title: B.title, body, cls: 'dark', onClose: () => { alive = false; } });
  let alive = true;
  const hub = city(HQ);
  map.g.nodes.appendChild(s('circle', { cx: hub[0], cy: hub[1], r: 11, class: 'bc-hub' }));
  let won = 0, busy = false, phase = 'today';

  function spawn(L) {
    const [x, y] = city(L.name);
    const r = 15, Cc = 2 * Math.PI * r;
    const fg = s('circle', { cx: x, cy: y, r, fill: 'none', stroke: '#78BE21', 'stroke-width': 5, 'stroke-dasharray': Cc, 'stroke-dashoffset': 0, transform: `rotate(-90 ${x} ${y})` });
    const core = s('circle', { cx: x, cy: y, r: 8, class: 'bc-lead' + (L.weekend && phase === 'today' ? ' wk' : '') });
    const g = s('g', { class: 'bc-g', tabindex: 0, role: 'button', 'aria-label': `Lead near ${L.name}` }, s('circle', { cx: x, cy: y, r, fill: 'rgba(0,0,0,.35)' }), fg, core);
    if (L.weekend && phase === 'today') { const t = s('text', { x: x + 20, y: y + 4, class: 'bc-wk' }); t.textContent = B.weekend; g.appendChild(t); }
    map.g.fx.appendChild(g);
    g.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
    L.g = g; L.fg = fg; L.C = Cc; L.born = performance.now(); L.state = 'open';
    const drain = fg.animate([{ strokeDashoffset: 0, stroke: '#78BE21' }, { stroke: '#E8892B', offset: .6 }, { strokeDashoffset: Cc, stroke: '#C23934' }], { duration: LIFE, fill: 'forwards' });
    L.drain = drain;
    drain.onfinish = () => { if (L.state === 'open') { L.state = 'missed'; core.setAttribute('class', 'bc-lead missed'); g.animate([{ opacity: 1 }, { opacity: .35 }], { duration: 500, fill: 'forwards' }); check(); } };
    if (phase === 'today') {
      const act = async () => {
        if (L.state !== 'open' || busy || (L.weekend)) return;
        busy = true; L.state = 'working'; status.textContent = B.lookup; stage.classList.add('busy');
        core.setAttribute('class', 'bc-lead working');
        await new Promise((r) => setTimeout(r, 1800));
        busy = false; stage.classList.remove('busy');
        if (!alive) return;
        if (L.drain.currentTime < LIFE) { L.state = 'won'; L.drain.pause(); won++; core.setAttribute('class', 'bc-lead won'); await pulseAlong(map.g.fx, arcPath(hub, [x, y]), { dur: 450 }); }
        else L.state = 'missed';
        score.querySelector('b').textContent = won; status.textContent = ''; check();
      };
      g.addEventListener('click', act); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    } else {
      setTimeout(async () => {
        if (!alive) return;
        await pulseAlong(map.g.fx, arcPath(WEB, hub, .18), { dur: 380, color: '#fff', r: 4 });
        await pulseAlong(map.g.fx, arcPath(hub, [x, y]), { dur: 420 });
        L.state = 'won'; L.drain.pause(); fg.style.stroke = '#78BE21'; won++;
        core.setAttribute('class', 'bc-lead won'); score.querySelector('b').textContent = won; check();
      }, 120);
    }
  }
  let leads = [];
  function check() {
    if (leads.length < N || leads.some((l) => l.state === 'open' || l.state === 'working' || !l.state)) return;
    if (phase === 'today') {
      status.innerHTML = ''; status.append(h('b', `${won} of ${N}`), ' ' + B.resultToday);
      startBtn.innerHTML = ''; startBtn.append(icon('squeegee'), B.tryTomorrow); startBtn.disabled = false;
      startBtn.onclick = tomorrow;
    } else {
      status.innerHTML = ''; status.append(h('b', `${won} of ${N}`), ' ' + B.resultTomorrow + '. ' + B.close);
      celebrate(); ctx.complete('beatclock');
      startBtn.innerHTML = ''; startBtn.append(icon('check'), 'Done'); startBtn.disabled = false; startBtn.onclick = () => m.close();
    }
  }
  function run() {
    won = 0; score.querySelector('b').textContent = '0';
    map.g.fx.innerHTML = '';
    leads = schedule();
    startBtn.disabled = true;
    leads.forEach((L) => { L.state = null; setTimeout(() => { if (alive) spawn(L); }, reduced() ? L.at / 4 : L.at); });
  }
  startBtn.onclick = () => { status.textContent = ''; run(); };
  function tomorrow() {
    phase = 'tomorrow'; rule.textContent = B.tomorrowRule; startBtn.disabled = true;
    const wipe = stage.querySelector('.bc-wipe');
    stage.classList.add('tm');
    const o = { p: 0 };
    gsap.to(o, { p: 1, duration: reduced() ? .01 : .9, ease: 'power2.inOut', onUpdate() { wipe.style.left = o.p * 100 + '%'; const r = stage.getBoundingClientRect(); trail(r.left + r.width * o.p, r.top + Math.random() * r.height); }, onComplete() { sparkle(stage, 24); run(); } });
  }
}
