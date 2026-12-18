import { gsap } from 'gsap';
import { h, asset, sleep, reduced, fmtUsd } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { present } from '../lib/modal.js';
import { sparkle, toast, typeInto } from '../lib/fx.js';
import C from '../content.json';

const S = C.wheel.sitewalk;

/* Port of the demo org's JP_SiteWalkParser, extended for spoken numbers. */
const WORDN = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20 };
const DAYS = { monday: 'Mon', mon: 'Mon', tuesday: 'Tue', tues: 'Tue', tue: 'Tue', wednesday: 'Wed', wed: 'Wed', thursday: 'Thu', thur: 'Thu', thu: 'Thu', friday: 'Fri', fri: 'Fri', saturday: 'Sat', sat: 'Sat', sunday: 'Sun', sun: 'Sun' };
const ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SPECIAL = { janitorial: 'Janitorial', 'day porter': 'Day Porter', disinfect: 'Disinfecting', sanitiz: 'Disinfecting', 'carpet clean': 'Carpet Cleaning', 'floor clean': 'Floor Cleaning', 'green clean': 'Green Cleaning', 'tile and grout': 'Tile & Grout', 'tile & grout': 'Tile & Grout', strip: 'Floor Stripping & Waxing', wax: 'Floor Stripping & Waxing', 'post-construction': 'Post-Construction', 'post construction': 'Post-Construction', window: 'Window Cleaning', 'high dust': 'High Dusting' };
function spokenThousands(t) {
  return t.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\s+thousand\b/gi, (m, w) => String(WORDN[w.toLowerCase()] * 1000))
    .replace(/\b(\d+(?:\.\d+)?)\s*(k|thousand)\b/gi, (m, n) => String(Math.round(parseFloat(n) * 1000)));
}
export function parseWalk(raw) {
  const t = spokenThousands(raw);
  const lower = t.toLowerCase();
  const r = {};
  const sq = t.match(/([\d,]{3,7})\s*(?:sq\.?\s*ft\.?|square\s*f(?:ee|oo)t)/i); if (sq) r.sqft = parseInt(sq[1].replace(/,/g, ''), 10);
  const floors = ['Carpet', 'VCT', 'Hardwood', 'Tile', 'Concrete', 'Rubber'].filter((f) => lower.includes(f.toLowerCase())); if (floors.length) r.floors = floors;
  const num = '(\\d+|' + Object.keys(WORDN).join('|') + ')';
  const cnt = (kw) => { for (const k of kw) { const m = t.match(new RegExp(num + '\\s*' + k, 'i')); if (m) return WORDN[m[1].toLowerCase()] || parseInt(m[1], 10); } return null; };
  r.restrooms = cnt(['restrooms?', 'bathrooms?']); r.breakrooms = cnt(['kitchens?', 'break\\s*rooms?']);
  const cpw = t.match(new RegExp(num + '\\s*(?:x|times)\\s*(?:a|per)?\\s*week', 'i'));
  if (cpw) r.perWeek = WORDN[cpw[1].toLowerCase()] || parseInt(cpw[1], 10); else if (/\bdaily\b|\bevery\s*day\b/i.test(t)) r.perWeek = 7;
  const found = new Set();
  for (const k of Object.keys(DAYS)) if (new RegExp('\\b' + k + '\\b', 'i').test(lower)) found.add(DAYS[k]);
  const dp = Object.keys(DAYS).join('|');
  const rr = new RegExp('\\b(' + dp + ')\\s*(?:through|thru|to|-)\\s*(' + dp + ')\\b', 'gi'); let m;
  while ((m = rr.exec(lower))) { const a = ORDER.indexOf(DAYS[m[1]]), b = ORDER.indexOf(DAYS[m[2]]); for (let i = a; i <= b; i++) found.add(ORDER[i]); }
  if (/\bweek\s*(?:days|nights)\b/i.test(lower)) ORDER.slice(0, 5).forEach((d) => found.add(d));
  if (/weekends?/i.test(lower) && found.size === 0) { found.add('Sat'); found.add('Sun'); }
  const days = ORDER.filter((d) => found.has(d)); if (days.length) r.days = days;
  const w = t.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?\s*(?:to|-|until|and)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)/i);
  if (w) { const ap = (x) => x.replace(/\./g, '').toUpperCase(); r.window = `${w[1]}${w[2] ? ':' + w[2] : ''} ${ap(w[3] || w[6])} – ${w[4]}${w[5] ? ':' + w[5] : ''} ${ap(w[6])}`; }
  const sp = new Set(); for (const k of Object.keys(SPECIAL)) if (lower.includes(k)) sp.add(SPECIAL[k]); if (sp.size) r.special = [...sp];
  if (!r.perWeek && r.days) r.perWeek = r.days.filter((d) => d !== 'Sat' && d !== 'Sun').length || r.days.length;
  return r;
}

export function openSitewalk(ctx, opts = {}) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const log = h('div.fa-log', { role: 'log', 'aria-live': 'polite' });
  const bubble = (who, text) => { const b = h('div.fa-b', { class: who }, text || ''); log.appendChild(b); log.scrollTop = log.scrollHeight; return b; };
  bubble('bot', S.prompt);
  const input = h('textarea', { rows: 2, placeholder: 'Type or speak the walk-through…', 'aria-label': 'Describe the space' });
  const micBtn = h('button.fa-mic', { type: 'button', 'aria-label': 'Speak the walk-through' }, icon('mic'));
  const sendBtn = h('button.fa-send', { type: 'button', 'aria-label': 'Send' }, icon('arrow'));
  const playBtn = h('button.btn.small.green', { type: 'button' }, icon('play'), S.play);
  const live = h('div.fa-live', { hidden: true }, h('span.wave', h('i'), h('i'), h('i'), h('i'), h('i')), h('span.lt', 'Listening…'));

  const fieldsDef = [['sqft', 'Square footage', (v) => v.toLocaleString('en-US') + ' sq ft'], ['floors', 'Floors', (v) => v.join(', ')], ['restrooms', 'Restrooms', String], ['breakrooms', 'Break rooms', String], ['perWeek', 'Cleans per week', String], ['days', 'Service days', (v) => v.join(' · ')], ['window', 'Service window', String], ['special', 'Special services', (v) => v.join(', ')]];
  const fieldEls = {};
  const card = h('div.sw-card.card', h('div.sw-h', icon('building'), h('div', h('span', 'Opportunity'), h('b', 'Music Row Law Group · Cleaning Services'))),
    h('ol.sw-path', ['1st Appointment', 'Site Visit Complete', 'Proposal', 'Closed'].map((s2, i) => h('li', { class: i === 0 ? 'cur' : '' }, s2))),
    h('div.sw-fields', fieldsDef.map(([k, l]) => { const v = h('b', '—'); fieldEls[k] = v; return h('div.sw-f', h('span', l), v); })));
  const after = h('div.sw-after');
  let parsed = null;

  const handle = async (text) => {
    if (!text.trim()) return;
    bubble('me', '“' + text.trim() + '”');
    const t = h('div.fa-b.bot.typing', h('i'), h('i'), h('i')); log.appendChild(t); await sleep(700); t.remove();
    parsed = parseWalk(text);
    const got = fieldsDef.filter(([k]) => parsed[k] != null);
    if (got.length < 2) { bubble('bot', "I didn't catch much there. Try square footage, floors, restrooms, days and times."); return; }
    for (const [k, , f] of got) {
      fieldEls[k].textContent = f(parsed[k]); fieldEls[k].parentElement.classList.add('filled');
      if (!reduced()) gsap.fromTo(fieldEls[k].parentElement, { backgroundColor: '#EAF7DA' }, { backgroundColor: '#FFFFFF', duration: 1.4 });
      await sleep(160);
    }
    const p = card.querySelectorAll('.sw-path li'); p[0].className = 'done'; p[1].className = 'cur';
    const b = bubble('bot'); await typeInto(b, `Saved ${got.length} fields to Music Row Law Group. ${S.advance}. Ready to draft the proposal?`, 10);
    sparkle(card, 26); ctx.complete('sitewalk');
    proposalStep();
  };

  function proposalStep() {
    after.innerHTML = '';
    const price = h('input', { type: 'number', min: 100, step: 25, value: 1350, 'aria-label': S.price });
    const draft = h('button.btn.green.small', { type: 'button' }, icon('doc'), S.draft);
    after.append(h('div.sw-price.card', h('label', S.price, h('div.pr-in', h('span', '$'), price, h('span', '/mo'))), h('p.muted.small', S.priceNote), draft));
    draft.onclick = () => {
      const v = Math.max(100, parseFloat(price.value) || 1350);
      const sp = (parsed.special || []).map((x) => [x, 'Quoted per service']);
      const pr = h('div.proposal',
        h('div.pp-h', h('img', { src: asset('assets/brand/janpro-logo-color.png'), alt: 'JAN-PRO' }), h('div', h('b', S.proposalTitle), h('span', 'JAN-PRO of Nashville · Music Row Law Group'))),
        h('div.pp-scope', `${parsed.sqft ? parsed.sqft.toLocaleString('en-US') + ' sq ft' : 'Facility'} · ${parsed.floors ? parsed.floors.join(', ') : ''} · ${parsed.days ? parsed.days.join(' ') : ''} ${parsed.window || ''}`),
        h('table', h('tbody', h('tr', h('td', `Regular cleaning service (${parsed.perWeek || 5}x per week)`), h('td', fmtUsd(v) + '/mo')), sp.map(([a, b]) => h('tr', h('td', a), h('td', b))), h('tr.tot', h('td', 'Total monthly'), h('td', fmtUsd(v) + '/mo')))),
        h('p.pp-foot', 'Measurable Cleaning. Guaranteed Results® · Illustrative'));
      after.innerHTML = ''; after.appendChild(pr);
      if (!reduced()) gsap.from(pr, { y: 30, opacity: 0, rotate: -2, duration: .6, ease: 'back.out(1.6)' });
      const p = card.querySelectorAll('.sw-path li'); p[1].className = 'done'; p[2].className = 'cur';
      sparkle(pr, 30);
      const closeBtn = h('button.btn.small', { type: 'button' }, icon('check'), S.close);
      after.appendChild(closeBtn); closeBtn.onclick = () => { closeBtn.remove(); overrideStep(); };
    };
  }

  function overrideStep() {
    let role = 'rep';
    const msg = h('div.ov-msg', { role: 'alert' });
    const reason = h('input', { type: 'text', value: S.overrideReason, 'aria-label': S.overrideLabel });
    const reasonRow = h('label.ov-reason', { hidden: true }, S.overrideLabel, reason);
    const audit = h('ul.ov-audit');
    const toggle = h('div.ov-toggle', h('button', { type: 'button', 'aria-pressed': 'true', 'data-r': 'rep' }, icon('user'), S.rep), h('button', { type: 'button', 'aria-pressed': 'false', 'data-r': 'owner' }, icon('shield'), S.owner));
    const tryClose = h('button.btn.small', { type: 'button' }, 'Move to Closed Won');
    toggle.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; role = b.dataset.r;
      toggle.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      reasonRow.hidden = role !== 'owner'; msg.textContent = ''; msg.className = 'ov-msg';
    });
    tryClose.onclick = () => {
      if (role === 'rep') {
        msg.className = 'ov-msg err'; msg.innerHTML = ''; msg.append(icon('alert'), h('span', S.repBlock + ' ' + S.repNoOverride));
        if (!reduced()) gsap.fromTo(msg, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' });
        return;
      }
      if (!reason.value.trim()) { msg.className = 'ov-msg err'; msg.textContent = 'Enter a Gate Override Reason.'; return; }
      msg.className = 'ov-msg ok'; msg.innerHTML = ''; msg.append(icon('check'), h('span', 'Closed Won. Contract Signed stamped with today\'s date.'));
      const now = new Date();
      audit.innerHTML = '';
      audit.append(h('li', h('b', 'Who'), 'Dana Whitfield · Office owner'), h('li', h('b', 'What'), 'Stage: Proposal Presented → Closed Won'), h('li', h('b', 'When'), now.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })), h('li', h('b', 'Why'), reason.value));
      const p = card.querySelectorAll('.sw-path li'); p.forEach((li) => li.className = 'done');
      sparkle(audit, 30); toast(S.logged, 'shield'); ctx.complete('override'); tryClose.disabled = true;
    };
    after.appendChild(h('div.ov.card', h('div.ov-h', h('b', 'Guardrails with an audit trail'), h('span.muted.small', 'Try it as a rep, then as the office owner.')), toggle, reasonRow, tryClose, msg, audit));
  }

  let rec = null, listening = false;
  const startMic = () => {
    if (!SR) { bubble('bot', S.micOff); return runScript(); }
    if (listening) { rec && rec.stop(); return; }
    rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = true;
    let finalText = '';
    rec.onresult = (e) => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) finalText += r[0].transcript + ' '; else interim += r[0].transcript; } input.value = (finalText + interim).trim(); };
    rec.onerror = () => { stop(); bubble('bot', S.micOff); runScript(); };
    rec.onend = () => { const was = listening; stop(); if (was && input.value.trim()) { const t = input.value; input.value = ''; handle(t); } };
    try { rec.start(); listening = true; micBtn.classList.add('on'); live.hidden = false; live.querySelector('.lt').textContent = 'Listening… tap the mic again when you\'re done'; } catch { runScript(); }
  };
  const stop = () => { listening = false; micBtn.classList.remove('on'); live.hidden = true; };
  const runScript = async () => {
    playBtn.disabled = true; live.hidden = false; live.querySelector('.lt').textContent = 'Playing the Music Row walk…';
    input.value = '';
    const words = S.script.split(' ');
    for (const w of words) { input.value += (input.value ? ' ' : '') + w; await sleep(70); }
    live.hidden = true; const t = input.value; input.value = ''; handle(t);
  };
  micBtn.onclick = startMic; playBtn.onclick = runScript;
  sendBtn.onclick = () => { const t = input.value; input.value = ''; handle(t); };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendBtn.click(); } });

  const phone = h('div.phone.fa-phone', h('div.screen',
    h('div.fa-top', h('img', { src: asset('assets/brand/agentforce-icon.png'), alt: '' }), h('b', S.assistant), h('span', 'Music Row Law Group')),
    log, live, h('div.fa-input', input, micBtn, sendBtn)));
  return present({
    title: 'Site walk to proposal · Take the wheel',
    body: h('div.sw',
      h('div.sw-left', phone, h('div.sw-opts', playBtn, h('span.muted.small', SR ? 'Or tap the mic and describe your own building.' : S.micOff))),
      h('div.sw-right', card, after),
      h('p.w-foot', icon('shield'), 'Parsing logic and stage-gate messages come from the JAN-PRO demo org. Prices are always the rep\'s number. Illustrative demo data.')),
    onClose: () => { try { rec && rec.abort(); } catch { /* noop */ } }
  }, opts.mount);
}
