import { h, s, reduced } from './dom.js';
import { icon } from './icons.js';
import { sparkle } from './fx.js';

/* One hub, every office: native port of the demo's data-model page (lead flow, what's in the hub, one funnel).
   Vendor names are kept generic. Requirement IDs show only when `showReqs` (private build). */

const OFFICES = [
  { name: 'Nashville', leads: 45, deals: 21, clients: 34, cbos: 13 },
  { name: 'Little Rock', leads: 26, deals: 15, clients: 20, cbos: 4 },
  { name: 'Tampa Bay', leads: 18, deals: 10, clients: 9, cbos: 21 },
  { name: 'Knoxville', leads: 16, deals: 8, clients: 8, cbos: 4 },
  { name: 'Denver', leads: 14, deals: 6, clients: 8, cbos: 4 },
  { name: 'Orange County', leads: 20, deals: 10, clients: 8, cbos: 4, api: true },
  { name: 'New York Metro', leads: 22, deals: 6, clients: 8, cbos: 4 },
  { name: '+103 more', ghost: true }
];
const NET = { leads: 162, deals: 76, clients: 95, cbos: 54 };
const AS = [['corp', 'Corporate', 'Sees every office'], ['Nashville', 'Nashville', 'Office owner'], ['Little Rock', 'Little Rock', 'Office owner'], ['Tampa Bay', 'Tampa Bay', 'Office owner']];
const SOURCES = [['Website + AI agent', 'Web forms and chat'], ['Phone', 'Calls and texts'], ['Events + referrals', 'Trade shows, referrals'], ['Agencies + search', 'Landing pages, listings']];
const OUTS = [['HQ dashboards', 'Every office, live', true], ['E-signature', 'Agreement signed'], ['Billing systems', 'Monthly billing'], ['Ad platforms', 'Conversions back to ads'], ['Data warehouse', 'Network analytics']];

const NODES = {
  clead: { ic: 'mail', t: 'Client lead', sf: 'Lead (Client record type)', p: 'Every client inquiry lands here first, from any source. It is checked against existing customers and other leads before it routes by ZIP.', f: ['Company', 'Contact, email, phone', 'Address and ZIP', 'Facility type, sq ft', 'Frequency wanted', 'Source and campaign', 'Received and first-call times', 'Lead score and why'], rel: ['zip', 'office', 'account'], req: ['DATA-03', 'DATA-06', 'LEAD-04'] },
  account: { ic: 'building', t: 'Company & site', sf: 'Account + Contacts', p: 'The business and its service location. The same account carries its whole history, from first inquiry through years of service.', f: ['Company and location', 'Site contacts', 'Facility type, sq ft', 'Franchise office', 'Customer status', 'Customer since'], rel: ['clead', 'opp', 'customer', 'office'], req: ['DATA-03', 'SF-07'] },
  opp: { ic: 'doc', t: 'Bid', sf: 'Opportunity (Client Cleaning)', p: 'The bid the office works. The rep prices it the way they always have. Corporate sees the monthly price, frequency and close date.', f: ['Stage', 'Monthly price', 'Frequency and scope', 'Site walk notes', 'Close date', 'Proposal sent date', 'Next step'], rel: ['account', 'close', 'offer'], req: ['SF-04', 'SF-05', 'SF-11'] },
  close: { ic: 'handshake', t: 'Agreement & handoff', sf: 'Opportunity close checklist', p: 'Contract signed means Closed Won. Then the office picks a CBO, does the walkthrough, and gets the Account Acceptance Agreement before service starts.', f: ['Contract signed date', 'CBO selected', 'Walkthrough date', 'Account Acceptance Agreement', 'Service start date'], rel: ['opp', 'offer', 'customer'], req: ['SF-06', 'ATTR-02'] },
  customer: { ic: 'star', t: 'Active customer', sf: 'Account (Current Customer)', p: 'Once service starts, the account becomes an active customer with its monthly value and assigned CBO.', f: ['Start date', 'Monthly value', 'Assigned CBO', 'Service schedule'], rel: ['account', 'close', 'service', 'cbo'], req: ['SF-07', 'SF-08'] },
  service: { ic: 'wrench', t: 'Service & quality', sf: 'Case + Opportunity', p: 'Service requests, one-time specials and quality issues stay on the customer’s record. A special request becomes a new deal for the office.', f: ['Request type', 'Due by', 'Resolution', 'Linked special-service deal'], rel: ['customer', 'office'], req: ['SF-08', 'AI-06'] },
  office: { ic: 'building', t: 'Franchise office', sf: 'Account (Franchise Office)', p: 'Every lead, deal, client and CBO belongs to one office. That is how each office sees only its own records while corporate sees all of them.', f: ['Region and states', 'Hours and time zone', 'Response-time target', 'Client demand vs CBO capacity'], rel: ['zip', 'users', 'clead', 'cblead', 'account', 'cbo'], req: ['DATA-01', 'SF-10'] },
  zip: { ic: 'pin', t: 'Territory ZIPs', sf: 'Territory Zip', p: 'Corporate owns the ZIP-to-office map. A ZIP without an assigned office routes to the nearest office and is flagged for corporate review.', f: ['ZIP code', 'City and state', 'Franchise office'], rel: ['office', 'clead', 'cblead'], req: ['DATA-07', 'SF-09', 'CBO-RT-04'] },
  users: { ic: 'user', t: 'People & roles', sf: 'Users, roles, permission sets', p: 'Roles decide what each person sees: corporate sees the network, an office owner sees their office, a rep sees their own work.', f: ['Corporate executive', 'Corporate marketing', 'Office owner', 'Sales manager and reps', 'Franchise sales'], rel: ['office', 'activity'], req: ['DATA-01', 'CMP-08'] },
  activity: { ic: 'phone', t: 'Activity & history', sf: 'Tasks, events, field history', p: 'Calls, emails and tasks on every record, plus a log of who changed a stage, owner or price and when.', f: ['Calls and emails', 'Tasks and meetings', 'Stage and owner changes', 'Gate overrides with a reason'], rel: ['users', 'clead', 'opp', 'cbopp'], req: ['DATA-10', 'SF-13', 'BR-03'] },
  cblead: { ic: 'mail', t: 'CBO candidate', sf: 'Lead (CBO record type)', p: 'Someone interested in owning a franchise. A different record type, pipeline and nurture from client leads, so the two never mix.', f: ['Name and contact', 'Market and ZIP', 'Investment range', 'Time commitment', 'Experience', 'Source'], rel: ['zip', 'office', 'cbopp'], req: ['DATA-04', 'CBO-RT-01'] },
  cbopp: { ic: 'doc', t: 'Franchise deal', sf: 'Opportunity (CBO Franchise)', p: 'The franchise sale: interview, disclosure, the required waiting period, then closing. It can’t close until the checklist, funds and training date are in.', f: ['FDD delivered date', 'Earliest sign date', 'Signature checklist', 'Funds received', 'Training date'], rel: ['cblead', 'cbo', 'activity'], req: ['BR-01', 'BR-07', 'CBO-RT-09'] },
  cbo: { ic: 'user', t: 'CBO business', sf: 'Account (CBO Business)', p: 'The independent cleaning business after the sale. History from the franchise deal stays attached.', f: ['Status', 'Crew size', 'Certifications', 'Active clients', 'Monthly book'], rel: ['cbopp', 'offer', 'customer', 'office'], req: ['BR-08', 'CBO-RT-09'] },
  offer: { ic: 'handshake', t: 'Work offers', sf: 'CBO Work Offer', p: 'When a client signs, the office offers the account to matched CBOs. Each CBO decides to accept or decline. It’s their business.', f: ['Client deal', 'CBO', 'Match score and reason', 'Monthly value', 'Accepted or declined'], rel: ['opp', 'close', 'cbo'], req: ['SF-06'] }
};
const LANES = [
  { cls: 'client', label: 'Client sales', sub: 'Businesses buying cleaning', arrow: '›', nodes: [['clead', 'Web, AI agent, phone, events'], ['account', 'Account, location, contacts'], ['opp', 'Site walk, scope, monthly price'], ['close', 'Contract, CBO, walkthrough'], ['customer', 'Start date, monthly billing'], ['service', 'Requests, specials, issues']] },
  { cls: 'core', label: 'Shared core', sub: 'Owned by corporate', arrow: '·', nodes: [['office', 'Region, hours, response time, balance'], ['zip', 'ZIP-to-office routing map'], ['users', 'Corporate, office owner, sales, CBO'], ['activity', 'Calls, emails, tasks, field changes']] },
  { cls: 'cbo', label: 'CBO franchise', sub: 'People buying a franchise', arrow: '›', nodes: [['cblead', 'Separate lead type and pipeline'], ['cbopp', 'Interview, disclosure, closing'], ['cbo', 'Status, crew, certifications'], ['offer', 'CBO accepts or declines']] }
];
const STAGES = [['Potential', 'Lead status Potential'], ['Lead', 'Lead status New, Engaged'], ['Qualified lead', 'Lead status Qualified, converted'], ['1st appointment', 'Deal stage 1st Appointment, Site Visit Complete'], ['Bidding / proposal', 'Deal stage Proposal, Follow-Up'], ['Close', 'Deal stage Closed Won or Lost'], ['Customer', 'Account Current Customer, start date'], ['Customer ongoing', 'Service requests, specials, quality']];
const CBO_STAGES = [['Potential', 'CBO lead Potential'], ['Lead', 'CBO lead New, Engaged'], ['Initial interview', 'Franchise deal stage'], ['Disclosure presentation', 'FDD delivered, then Decision Pending for the 16-day window'], ['Closing', 'Signature checklist, funds, training date'], ['CBO ongoing support', 'Certification, reviews, inspections']];
const EVENTS = [
  { s: [1, 2], h: 'Received', d: 'A timestamped, deduplicated lead routed to the right office.', src: [['auto', 'Routed time is stamped the moment the ZIP match sends it to an office']] },
  { s: [2], h: 'Contacted', d: 'The first time a person reaches the lead.', src: [['auto', 'First call or email logged stamps the first-response time and speed to lead']] },
  { s: [3, 4], h: 'Assessment booked', d: 'The site walk is on the calendar.', src: [['rep', 'Converting the lead creates the deal at 1st Appointment Scheduled']] },
  { s: [4], h: 'Assessment held', d: 'The site walk happened and the scope is captured.', src: [['rep', 'Site walk notes, by voice or typing, move the deal to Site Visit Complete']] },
  { s: [5], h: 'Proposal sent', d: 'Value and service lines are on the record.', src: [['auto', 'Presented date stamps itself when the stage moves'], ['int', 'Could also come from the e-signature tool when the proposal is sent']] },
  { s: [6, 7], h: 'Won or lost', d: 'Win: start date, monthly billing, service lines. Loss: a reason from a fixed list.', src: [['rep', 'Rep marks Closed Won with start date and monthly price, or Lost with a reason'], ['int', 'Signed agreement and first invoice can set this automatically']] }
];
const SRC_LABEL = { auto: 'Automatic', rep: 'Rep, one step', int: 'Integration' };

const txt = (parent, x, y, str, attrs = {}) => { const t = s('text', { x, y, 'text-anchor': 'middle', ...attrs }); t.textContent = str; parent.appendChild(t); return t; };

/* ---------------- 1. lead flow ---------------- */
function leadFlow(ctx) {
  const svg = s('svg', { viewBox: '0 0 1100 600', class: 'hb-svg', role: 'img', 'aria-label': 'Leads from every source land in the corporate hub, route by ZIP to an office, and results flow back to HQ' });
  const gL = s('g'), gN = s('g'), gP = s('g'); svg.append(gL, gN, gP);
  const HX = 550, HY = 300, R = 205, ANG = [-145, -105, -75, -35, 35, 75, 105, 145];
  txt(gL, 95, 40, 'Every source', { class: 'zone' });
  txt(gL, 1005, 30, 'Back to HQ', { class: 'zone hq' });
  txt(gL, 1005, 46, 'Results + insights', { class: 'zone sub' });
  const srcPts = SOURCES.map((l, i) => ({ x: 95, y: 120 + i * 120, l }));
  const outPts = OUTS.map((l, i) => ({ x: 1005, y: 96 + i * 102, l, live: !!l[2] }));
  const LJ = { x: 255, y: HY }, RJ = { x: 845, y: HY };
  srcPts.forEach((p) => gL.appendChild(s('path', { class: 'trunk', d: `M${p.x + 78} ${p.y} C ${p.x + 140} ${p.y}, ${LJ.x - 60} ${LJ.y}, ${LJ.x} ${LJ.y}` })));
  outPts.forEach((p) => gL.appendChild(s('path', { class: 'trunk hq', d: `M${RJ.x} ${RJ.y} C ${RJ.x + 60} ${RJ.y}, ${p.x - 140} ${p.y}, ${p.x - 78} ${p.y}`, 'stroke-dasharray': p.live ? null : '6 5' })));
  gL.append(s('line', { class: 'trunk', x1: LJ.x, y1: LJ.y, x2: HX - 96, y2: HY }), s('line', { class: 'trunk hq', x1: HX + 96, y1: HY, x2: RJ.x, y2: RJ.y }));
  const ext = (p, api, hq) => { const g = s('g', { class: 'ext' + (api ? ' api' : '') + (hq ? ' hq' : '') }); g.appendChild(s('rect', { x: p.x - 78, y: p.y - 26, width: 156, height: 52, rx: 10 })); txt(g, p.x, p.y - 3, p.l[0]); txt(g, p.x, p.y + 14, p.l[1], { class: 's' }); gN.appendChild(g); };
  srcPts.forEach((p) => ext(p, false)); outPts.forEach((p) => ext(p, !p.live, true));
  const offices = OFFICES.map((o) => ({ ...o }));
  let current = 'corp';
  offices.forEach((o, i) => {
    const a = ANG[i] * Math.PI / 180; o.x = HX + R * Math.cos(a); o.y = HY + R * Math.sin(a);
    o.spoke = s('line', { class: 'spoke', x1: HX, y1: HY, x2: o.x, y2: o.y, 'stroke-dasharray': o.ghost ? '5 4' : null }); gL.appendChild(o.spoke);
    const g = s('g', { class: 'office' + (o.ghost ? ' ghost' : '') });
    g.appendChild(s('circle', { class: 'o', cx: o.x, cy: o.y, r: 44 }));
    const parts = o.name.split(' '); const two = parts.length > 1 && o.name.length > 11;
    if (two) { txt(g, o.x, o.y - 2, parts.slice(0, -1).join(' '), { class: 'on' }); txt(g, o.x, o.y + 12, parts[parts.length - 1], { class: 'on' }); }
    else txt(g, o.x, o.y + (o.ghost ? 4 : 0), o.name, { class: 'on' + (o.ghost ? ' gh' : '') });
    if (!o.ghost) txt(g, o.x, o.y + (two ? 26 : 16), o.leads + ' leads', { class: 'os' });
    const chk = s('g', { class: 'check' }, s('circle', { cx: o.x + 32, cy: o.y - 32, r: 11 }), s('path', { d: `M${o.x + 27} ${o.y - 32} l4 4 l7 -8` }));
    g.appendChild(chk); o.g = g; o.chk = chk; gN.appendChild(g);
    if (!o.ghost) { g.style.cursor = 'pointer'; g.addEventListener('click', () => setAs(current === o.name ? 'corp' : o.name)); }
    if (o.api) {
      const ax = o.x + 4, ay = o.y + 112;
      gL.appendChild(s('line', { x1: o.x, y1: o.y + 44, x2: ax, y2: ay - 22, class: 'apiline' }));
      const ag = s('g', { class: 'ext api' }); ag.appendChild(s('rect', { x: ax - 82, y: ay - 22, width: 164, height: 44, rx: 10 }));
      txt(ag, ax, ay - 3, 'Office’s own CRM'); txt(ag, ax, ay + 12, 'connected via API', { class: 's' }); gN.appendChild(ag);
    }
  });
  const hubG = s('g', { class: 'hubc' });
  const ring = s('circle', { class: 'ring', cx: HX, cy: HY, r: 96 });
  hubG.append(ring, s('circle', { cx: HX, cy: HY, r: 104, class: 'halo' }), s('circle', { cx: HX, cy: HY, r: 92, class: 'core' }));
  txt(hubG, HX, HY - 30, 'CORPORATE HUB', { class: 'k' }); txt(hubG, HX, HY - 6, 'One record', { class: 'b' }); txt(hubG, HX, HY + 15, 'of truth', { class: 'b' });
  const hubSub = txt(hubG, HX, HY + 40, 'Deduped · routed by ZIP', { class: 'hs' });
  gN.appendChild(hubG);

  // side
  const counts = {}; const cnt = (k, l) => { counts[k] = h('div.v', '0'); return h('div.count', counts[k], h('div.k', l)); };
  const scopeH = h('h3'); const scopeTxt = h('p.scope'); const lock = h('div');
  const segBtns = AS.map(([id, l, sub]) => h('button', { type: 'button', 'data-as': id, onclick: () => setAs(id) }, l, h('small', sub)));
  const side = h('div.hb-side',
    h('div.hb-card', h('h3', 'Viewing as'), h('div.hb-seg', segBtns)),
    h('div.hb-card', scopeH, h('div.hb-counts', cnt('leads', 'Open leads'), cnt('deals', 'Open deals'), cnt('clients', 'Client accounts'), cnt('cbos', 'CBOs')), scopeTxt, lock),
    h('div.hb-card', h('h3', 'Who controls what'), h('div.hb-split',
      h('div', h('b', 'Corporate'), h('ul', ['Fields and picklists', 'Lead sources', 'ZIP routing map', 'Stages and templates', 'Network dashboards'].map((x) => h('li', x)))),
      h('div', h('b', 'Each office'), h('ul', ['Who works the lead', 'Local relationships', 'Its own pipeline', 'Its own reports', 'Its CBO network'].map((x) => h('li', x)))))));
  const animNum = (node, to) => {
    const from = parseInt(node.textContent, 10) || 0; if (reduced()) { node.textContent = to; return; }
    const t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / 450); node.textContent = Math.round(from + (to - from) * k); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
  };
  function setAs(as) {
    current = as;
    segBtns.forEach((b) => b.classList.toggle('on', b.dataset.as === as));
    const o = offices.find((x) => x.name === as); const d = o || NET;
    for (const k of ['leads', 'deals', 'clients', 'cbos']) animNum(counts[k], d[k]);
    offices.forEach((x) => { const dim = !!o && x !== o; x.g.classList.toggle('dim', dim); x.g.classList.toggle('sel', x === o); x.spoke.classList.toggle('dim', dim); x.spoke.classList.toggle('sel', x === o); });
    lock.innerHTML = '';
    if (o) { scopeH.textContent = `What ${as} sees`; scopeTxt.innerHTML = `Only <b>${as}</b> leads, deals, clients and CBOs. Same screens and fields as every other office.`; lock.append(h('span.hb-lock', icon('lock'), 'Other offices’ leads are hidden')); hubSub.textContent = as + ' view'; }
    else { scopeH.textContent = 'What corporate sees'; scopeTxt.innerHTML = '<b>Every office</b> in one place: the whole network’s leads, pipeline, clients and CBOs. Corporate decides what each office can see.'; hubSub.textContent = 'Deduped · routed by ZIP'; }
    if (as !== 'corp') ctx.complete('hub');
  }
  setAs('corp');

  // packets
  const travel = (pts, cls, ms, done) => {
    const dot = s('circle', { r: 7, class: 'pk ' + cls }); gP.appendChild(dot);
    const lens = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); lens.push(l); total += l; }
    const t0 = performance.now();
    const f = (t) => {
      const k = Math.min(1, (t - t0) / ms); let d = k * total, j = 0;
      while (j < lens.length - 1 && d > lens[j]) { d -= lens[j]; j++; }
      const q = lens[j] ? Math.min(1, d / lens[j]) : 1;
      dot.setAttribute('cx', pts[j].x + (pts[j + 1].x - pts[j].x) * q); dot.setAttribute('cy', pts[j].y + (pts[j + 1].y - pts[j].y) * q);
      if (k < 1) requestAnimationFrame(f); else { dot.remove(); done && done(); }
    };
    requestAnimationFrame(f);
  };
  const real = offices.filter((o) => !o.ghost); let tick = 0;
  const sendLead = () => {
    const sp = srcPts[tick % srcPts.length];
    const target = current === 'corp' ? real[(tick * 3) % real.length] : real.find((o) => o.name === current);
    tick++;
    const hubPt = { x: HX, y: HY };
    travel([{ x: sp.x + 78, y: sp.y }, LJ, hubPt, { x: target.x, y: target.y }], 'in', 2100, () => {
      target.g.classList.add('hit'); setTimeout(() => target.g.classList.remove('hit'), 500);
      if (tick % 2 === 0) setTimeout(() => { const out = outPts[(tick / 2) % outPts.length]; travel([{ x: target.x, y: target.y }, hubPt, { x: HX + 96, y: HY }, RJ, { x: out.x - 78, y: out.y }], 'out', 1900); }, 300);
    });
  };
  const legend = h('div.hb-legend', h('span', h('i.d'), 'New lead routing to an office'), h('span', h('i.d.g'), 'Results back to HQ'), h('span', h('i.dash'), 'Connects through the API'));
  const el = h('div.hb-pane.flow', h('div.hb-stage', h('h3.hb-h', 'Every lead lands in the hub first, then goes to the right office'), h('p.hb-sub', 'Leads come in once, get cleaned up and checked for duplicates, then route by ZIP. Results flow back to HQ: won deals and monthly value, live on HQ dashboards.'), svg, legend), side);
  let iv = null;
  return {
    el,
    start() { if (iv || reduced()) return; sendLead(); iv = setInterval(sendLead, 1500); },
    stop() { clearInterval(iv); iv = null; },
    push() {
      offices.forEach((o) => { o.chk.classList.remove('on'); });
      ring.classList.remove('go'); void ring.getBoundingClientRect(); ring.classList.add('go');
      offices.forEach((o, i) => setTimeout(() => o.chk.classList.add('on'), 400 + i * 120));
      setTimeout(() => offices.forEach((o) => o.chk.classList.remove('on')), 7000);
    }
  };
}

/* ---------------- 2. what's in the hub ---------------- */
function model(showReqs) {
  const detail = h('div.hb-card.hb-detail', { role: 'status', 'aria-live': 'polite' });
  const nodeEls = [];
  const wrap = h('div.hb-model');
  LANES.forEach((ln) => {
    const chain = h('div.hb-chain');
    ln.nodes.forEach(([k, sub], i) => {
      if (i) chain.appendChild(h('span.hb-arr', ln.arrow));
      const n = NODES[k];
      const b = h('button.hb-node', { type: 'button', 'data-n': k }, h('span.ic', icon(n.ic)), h('b', n.t), h('span', sub));
      b.addEventListener('click', (e) => { e.stopPropagation(); if (b.classList.contains('sel')) clear(); else select(k); });
      nodeEls.push(b); chain.appendChild(b);
    });
    wrap.appendChild(h('div.hb-lane', { class: ln.cls }, h('div.hb-ll', h('b', ln.label), h('small', ln.sub)), chain));
  });
  wrap.appendChild(h('div.hb-bridge', h('span', 'A ', h('b', 'work offer'), ' links a won bid to a CBO business'), h('span', 'A ', h('b', 'CBO'), ' serves many active customers'), h('span', h('b', 'Every record'), ' carries its franchise office')));
  const chips = (arr, cls = '') => h('div.hb-chips', arr.map((x) => h('span.hb-chip' + cls, x)));
  function select(k) {
    const n = NODES[k];
    wrap.classList.add('focus');
    nodeEls.forEach((e) => { e.classList.toggle('sel', e.dataset.n === k); e.classList.toggle('rel', n.rel.includes(e.dataset.n)); });
    detail.innerHTML = '';
    detail.append(...[h('div.hb-dt', h('span.ic', icon(n.ic)), h('div', h('b', n.t), h('small', 'In Salesforce: ' + n.sf))), h('p', n.p), h('h4', 'What it holds'), chips(n.f),
      h('dl.hb-who', h('dt', 'Corporate'), h('dd', 'Sees every office'), h('dt', 'An office'), h('dd', 'Sees its own')),
      showReqs ? h('h4', 'Your requirements') : null, showReqs ? chips(n.req, '.req') : null].filter(Boolean));
  }
  function clear() {
    wrap.classList.remove('focus'); nodeEls.forEach((e) => e.classList.remove('sel', 'rel'));
    detail.innerHTML = '';
    detail.append(h('h3', 'One shared data model'), h('p', 'Separate records for leads, companies, sites, bids, customers and CBO candidates, all in one place. Click any box to see what it holds and how it connects.'));
  }
  clear();
  const el = h('div.hb-pane.model', { onclick: (e) => { if (!e.target.closest('.hb-node, .hb-side')) clear(); } },
    h('div.hb-stage', h('h3.hb-h', 'What’s in the hub'), h('p.hb-sub', 'Two journeys with separate records: clients buying cleaning, and CBOs buying a franchise. The franchise office and its ZIPs tie them together.'), wrap),
    h('div.hb-side', detail));
  return { el, select };
}

/* ---------------- 3. one funnel ---------------- */
function funnel(showReqs) {
  const stageEls = STAGES.map(([b, sp], i) => h('div.hb-stg', h('span.n', i + 1), h('b', b), h('span', sp)));
  const stages = h('div.hb-stages.c8', stageEls);
  const arrows = s('svg', { class: 'hb-maps', preserveAspectRatio: 'none' });
  const arrowsWrap = h('div.hb-mapwrap', arrows);
  const capture = h('div.hb-card.hb-capture', { role: 'status', 'aria-live': 'polite' });
  let sel = null;
  const evEls = EVENTS.map((e, i) => { const b = h('button.hb-ev', { type: 'button' }, h('span.n', i + 1), h('b', e.h)); b.addEventListener('click', () => (sel === i ? clear() : select(i))); return b; });
  const events = h('div.hb-events', evEls);
  const cbo = h('div.hb-stages.c6.cbo', CBO_STAGES.map(([b, sp], i) => h('div.hb-stg', h('span.n', i + 1), h('b', b), h('span', sp))));
  function draw() {
    const box = arrowsWrap.getBoundingClientRect(); if (!box.width) return;
    arrows.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`); arrows.innerHTML = '';
    const cx = (e) => { const r = e.getBoundingClientRect(); return r.left - box.left + r.width / 2; };
    EVENTS.forEach((e, k) => e.s.forEach((si) => {
      const x1 = cx(stageEls[si - 1]), x2 = cx(evEls[k]);
      arrows.appendChild(s('path', { d: `M${x1} 0 C ${x1} ${box.height / 2}, ${x2} ${box.height / 2}, ${x2} ${box.height}`, class: sel === k ? 'on' : '' }));
    }));
  }
  function select(k) {
    sel = k; const e = EVENTS[k];
    [stages, events, arrowsWrap].forEach((x) => x.classList.add('focus'));
    stageEls.forEach((x, i) => x.classList.toggle('on', e.s.includes(i + 1)));
    evEls.forEach((b, i) => b.classList.toggle('on', i === k));
    draw();
    capture.innerHTML = '';
    capture.append(h('h4', `Outcome ${k + 1} of 6`), h('b.hb-ct', e.h), h('p', e.d), h('h4', 'How it gets captured'), ...e.src.map(([t, d]) => h('div.hb-src', h('span.hb-badge', { class: t }, SRC_LABEL[t]), h('span', d))));
  }
  function clear() {
    sel = null; [stages, events, arrowsWrap].forEach((x) => x.classList.remove('focus'));
    stageEls.forEach((x) => x.classList.remove('on')); evEls.forEach((b) => b.classList.remove('on')); draw();
    capture.innerHTML = '';
    capture.append(...[h('h3', 'Same six outcomes, every office'), h('p', 'Offices keep the stages they work every day. Each stage rolls up to one of six outcomes, so corporate compares every office, and every agency, the same way.'),
      ...Object.entries(SRC_LABEL).map(([t, l]) => h('div.hb-src', h('span.hb-badge', { class: t }, l), h('span', { auto: 'Stamped by the system', rep: 'Part of the work the rep already does', int: 'From e-signature or billing' }[t]))),
      showReqs ? h('div.hb-chips', ['ATTR-01', 'SF-01', 'BR-01'].map((x) => h('span.hb-chip.req', x))) : null].filter(Boolean));
  }
  clear();
  const el = h('div.hb-pane.funnel',
    h('div.hb-stage', h('h3.hb-h', 'Eight sales stages roll up to the six outcomes corporate measures'), h('p.hb-sub', 'Offices work the stages they know. Corporate gets the same six outcomes from every office. Click an outcome to see where it comes from.'),
      h('div.hb-rowh', 'Client sales stages', h('span.hb-tag', 'How the office works')), stages, arrowsWrap,
      h('div.hb-rowh', 'Six corporate outcomes', h('span.hb-tag.navy', 'What corporate measures')), events,
      h('div.hb-rowh', 'CBO franchise stages', h('span.hb-tag.green', 'Separate pipeline, never in client nurture')), cbo),
    h('div.hb-side', capture));
  return { el, draw };
}

/** Build the hub. Returns { el, start, stop, push }. */
export function buildHub(ctx, { showReqs = false } = {}) {
  const flow = leadFlow(ctx), mdl = model(showReqs), fnl = funnel(showReqs);
  const panes = { flow, model: mdl, funnel: fnl };
  const tabsDef = [['flow', 'Lead flow'], ['model', 'What’s in the hub'], ['funnel', 'One funnel']];
  let cur = 'flow', active = false;
  const tabs = tabsDef.map(([id, l], i) => h('button', { type: 'button', role: 'tab', 'data-t': id, onclick: (e) => { show(id); sparkle(e.currentTarget, 10); } }, h('span.n', i + 1), l));
  const body = h('div.hb-body');
  function show(id) {
    cur = id; tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.t === id)));
    body.innerHTML = ''; body.appendChild(panes[id].el);
    if (id === 'flow' && active) flow.start(); else flow.stop();
    if (id === 'funnel') requestAnimationFrame(() => fnl.draw());
  }
  const el = h('div.hbx', { 'data-noswipe': '' }, h('div.hb-top', h('b.hb-title', 'One hub. Every office. One record of truth.'), h('div.hb-tabs', { role: 'tablist' }, tabs)), body);
  show('flow');
  addEventListener('resize', () => { if (cur === 'funnel') fnl.draw(); });
  return {
    el,
    start() { active = true; if (cur === 'flow') flow.start(); },
    stop() { active = false; flow.stop(); },
    push() { show('flow'); flow.push(); }
  };
}
