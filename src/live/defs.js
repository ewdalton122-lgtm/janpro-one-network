import { h, sleep } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, typeInto } from '../lib/fx.js';
import { resolveZip } from '../lib/map.js';

/* Live screens for the journey. Pixels are real demo-org captures (1600 x 1000 space). Every number on screen is demo data. */

const SCORE = [
  ['Facility type', 'Dental Offices', 15, 15], ['Square footage', '4,200 sq ft', 10, 15], ['Served territory', 'ZIP routed to Nashville', 10, 10],
  ['Intake channel', 'AI Concierge', 10, 15], ['Pain points described', 'Skipped operatories', 10, 10], ['Cleaning frequency', '3x a week', 5, 5],
  ['Current provider named', 'Local independent cleaner', 10, 10], ['Budget on file', '$1,150/mo today', 10, 10], ['Unhappy with provider', 'No complaint keywords', 0, 10]
];
const closeX = (el) => h('button.lo-x', { type: 'button', 'aria-label': 'Close', onclick: () => el.remove() }, icon('close'));

/* ---------------- shared overlays ---------------- */
function scorePanel(api, { at, grade, sub }) {
  const el = h('div.lo-pop.lo-score');
  el.append(h('div.lo-h', h('span.lo-ai', icon('spark')), h('div', h('b', grade), h('span', sub)), closeX(el)),
    h('ul', SCORE.map(([l, d, p, m]) => h('li', { class: p ? '' : 'off' }, h('div.lo-sl', h('b', l), h('span', d)), h('div.lo-bar', h('i', { style: { width: (p / m) * 100 + '%' } })), h('em', `${p}/${m}`)))),
    h('p.lo-foot', 'Nine factors, all from fields on the lead. Corporate tunes the weights once; every office gets the same grade.'));
  return api.place(el, at);
}

/* ---------------- stop 3: lead lands ---------------- */
const stop3 = {
  start: 'frank',
  guide: [['frank', 'bell'], ['frank', 'newbiz'], ['frank', 'clock'], ['frank', 'grade']],
  states: {
    frank: {
      img: 'assets/live/s3_frank.webp', alt: 'Marietta Dental Group lead record in the demo org',
      regions: [
        { id: 'bell', r: [1494, 6, 36, 36], t: 'A new lead, assigned', b: 'The rep is notified the moment the ZIP match routes the lead to Nashville.', act: { ov: 'notif' }, cta: 'Click to open notifications' },
        { id: 'head', r: [24, 112, 400, 66], t: 'One lead, one record', b: 'Frank Johnson at Marietta Dental Group, captured once by the website agent at 9:47 PM.' },
        { id: 'office', r: [332, 198, 120, 44], t: 'Routed by ZIP', b: 'ZIP 37201 belongs to the Nashville office in the corporate routing map, so the lead lands there automatically.' },
        { id: 'channel', r: [493, 198, 124, 44], t: 'Known source', b: 'Intake channel: AI Concierge. Every lead carries its source, so marketing sees what drives appointments.' },
        { id: 'path', r: [72, 278, 1238, 34], t: 'One path for every office', b: 'New, Engaged, Qualified, Converted. Corporate owns the stages; each office works them the same way.' },
        { id: 'mark', r: [1333, 278, 238, 32], t: 'Stage gates hold', b: 'Try to qualify before the basics are confirmed.', act: { toast: ['error', 'To move to Qualified, confirm authority, budget, timing and two-way interest, plus Facility Type, Approx. Sq Ft and Desired Frequency.'] }, cta: 'Click to try to move it forward' },
        { id: 'keys', r: [26, 322, 750, 306], t: 'Key fields for this stage', b: 'The path shows exactly what this stage needs, so reps don’t guess and reports stay clean.' },
        { id: 'nextstep', r: [823, 668, 228, 26], t: 'Next step, suggested', b: 'Book the site walk. The record tells the rep what to do next.' },
        { id: 'newbiz', r: [33, 713, 1018, 88], t: 'New business, checked', b: 'Checked against 95 client accounts and 116 open leads by email, phone, company and address before anyone dials.' },
        { id: 'clock', r: [1079, 659, 505, 99], t: 'The response clock', b: 'Speed to lead is measured on every lead against a 60-minute SLA and rolls up by office. This after-hours lead shows its true response time.' },
        { id: 'grade', r: [1079, 768, 505, 121], t: 'Explainable grade', b: 'Grade A, 80 of 100, with a suggested opener. Every factor behind the grade is one click away.', ai: true, act: { ov: 'score' }, cta: 'Click to see why it’s an A' },
        { id: 'loc', r: [33, 849, 332, 95], t: 'Territory', b: 'Nashville, TN 37201 sits inside JAN-PRO of Nashville’s territory.' },
        { id: 'found', r: [375, 849, 332, 95], t: 'How they found us', b: 'AI Concierge, routed in about a minute, after hours.' },
        { id: 'today', r: [717, 849, 334, 95], t: 'What they have today', b: 'A local independent cleaner at $1,150 a month, wanting to start January 7.' }
      ]
    }
  },
  overlays: {
    notif: (api) => {
      const el = h('div.lo-pop.lo-notif');
      const item = h('button.lo-ni', { type: 'button' }, h('span.lo-nav', icon('star')),
        h('div', h('b', 'New lead assigned to you: Frank Johnson'), h('span', 'Marietta Dental Group · Grade A · routed by ZIP 37201 to Nashville'), h('em', 'Just now')));
      item.onclick = () => { el.remove(); api.toast('success', 'Opened. The response clock is visible on the record.'); };
      el.append(h('div.lo-h', h('b', 'Notifications'), h('span.lo-pill', '2 new'), closeX(el)), item,
        h('div.lo-ni.read', h('span.lo-nav.clk', icon('clock')), h('div', h('b', 'Response clock started · 60-minute SLA'), h('span', 'Speed to lead is tracked on every lead and reported by office'), h('em', 'Just now'))));
      return api.place(el, [1150, 46, 420]);
    },
    score: (api) => scorePanel(api, { at: [700, 300, 370], grade: 'Grade A · 80/100', sub: 'Why this lead scored an A' })
  }
};

/* ---------------- stop 4: the day, curated ---------------- */
const stop4 = {
  start: 'home',
  guide: [['home', 'brief'], ['home', 'speed'], ['home', 'toggle'], ['net', 'brief']],
  states: {
    home: {
      img: 'assets/live/s4_home.webp', alt: 'Nashville Office Command Center in the demo org',
      regions: [
        { id: 'brief', r: [37, 226, 1527, 174], t: 'Agentforce daily brief', b: 'Written from live Nashville data. Every line cites a real record, so the rep knows what to do first.', ai: true },
        { id: 'b1', r: [58, 302, 366, 56], t: 'Contact Lakeview Chiropractic', b: 'The highest-scored waiting lead, 1 day 6 hours without a response.', act: (api) => api.ctx.go('#/journey/5'), cta: 'Click to work this lead' },
        { id: 'b2', r: [432, 302, 366, 56], t: 'A stalled deal', b: 'Cool Springs Auto Plaza: $2,200 a month proposal, 7 days without movement.' },
        { id: 'b3', r: [806, 302, 366, 56], t: 'A proposal to present', b: 'Gulch Dental at $617 a month, generated 45 days ago.' },
        { id: 'b4', r: [1180, 302, 366, 56], t: 'Leads past SLA', b: 'Two client leads still waiting for a first response.' },
        { id: 'toggle', r: [1109, 140, 216, 34], t: 'Office or network', b: 'The same command center, scoped to one office or the whole network, based on who you are.', act: { goto: 'net' }, cta: 'Click Network' },
        { id: 'picker', r: [1332, 140, 192, 34], t: 'Pick an office', b: 'Owners see their office. Corporate can look at any office, or all of them.' },
        { id: 'new', r: [37, 416, 372, 126], t: 'New client leads', b: '6 in the last 7 days, up 500%. Counted the same way in every office.' },
        { id: 'waiting', r: [422, 416, 372, 126], t: 'Leads waiting', b: 'Two leads past the 60-minute SLA. Nothing slips quietly.' },
        { id: 'speed', r: [807, 416, 372, 126], t: 'Speed to lead, measured', b: 'Average 1h 34m against a 60-minute SLA. Today this number arrives weeks late in a spreadsheet; here it’s live.' },
        { id: 'walks', r: [1192, 416, 372, 126], t: 'Site walks today', b: 'Booked walks show up here and on the phone.' },
        { id: 'props', r: [37, 554, 372, 126], t: 'Proposals to present', b: '3 proposals worth $1,540 a month, ready to go.' },
        { id: 'risk', r: [422, 554, 372, 126], t: 'Deals at risk', b: '5 deals stalled, $4,753 a month exposed. The brief points at the biggest one first.' },
        { id: 'pipe', r: [807, 554, 372, 126], t: 'Open pipeline', b: '$13.2K in monthly recurring value across 15 deals.' },
        { id: 'won', r: [1192, 554, 372, 126], t: 'Closed won this month', b: '$9,018 in new monthly recurring revenue from 7 new clients.' },
        { id: 'pipechart', r: [37, 696, 486, 264], t: 'Client pipeline', b: 'Open deals by stage, the same stages in every office.' },
        { id: 'quality', r: [536, 696, 397, 264], t: 'Lead quality', b: 'AI grades on every open lead: 37% A-grade in Nashville.', ai: true },
        { id: 'trend', r: [946, 696, 618, 264], t: 'Speed to lead, 12 weeks', b: 'The trend against the SLA line, week by week.' }
      ]
    },
    net: {
      img: 'assets/live/s4_network.webp', alt: 'Network Command Center, all regions, in the demo org',
      regions: [
        { id: 'toggle', r: [1109, 140, 98, 34], t: 'Back to the office view', b: 'One click between one office and the whole network.', act: { goto: 'home' }, cta: 'Click Office' },
        { id: 'brief', r: [37, 226, 1527, 192], t: 'The network brief', b: 'Now Agentforce reviews every region: deals at risk, offices short on CBOs, an office missing its SLA.', ai: true },
        { id: 'k1', r: [37, 434, 372, 126], t: 'Every office, one number', b: '38 new client leads across the network in 30 days.' },
        { id: 'k2', r: [422, 434, 372, 126], t: 'Network speed to lead', b: '1h 37m on average against the 60-minute SLA.' },
        { id: 'k3', r: [807, 434, 372, 126], t: 'Leads within SLA', b: '61% of responded leads were reached inside the hour.' },
        { id: 'k8', r: [1192, 572, 372, 126], t: 'Offices needing CBOs', b: 'Where client demand is outrunning CBO capacity.' }
      ]
    }
  },
  overlays: {}
};

/* ---------------- stop 5: work the lead ---------------- */
function composer(api) {
  const el = h('div.lo-pop.lo-comp');
  const ta = h('textarea', { rows: 4, 'aria-label': 'Comments' });
  const save = h('button.lo-btn.brand', { type: 'button' }, 'Save');
  save.onclick = () => {
    api.flags.called = true; el.remove();
    api.toast('success', 'Call logged. The response clock stopped and the lead can move to Engaged.');
    const clk = h('div.lo-clock', h('span', 'Speed to Lead'), h('b', '30h 14m'), h('em', icon('check'), 'Responded · clock stopped'));
    api.add(clk, [1079, 550, 505, 98]);
    sparkle(clk, 24);
  };
  el.append(h('div.lo-h.dock', h('span.lo-ci', icon('phone')), h('b', 'Log a Call'), closeX(el)),
    h('label.lo-f', h('span', 'Subject'), h('input', { type: 'text', value: 'Call', 'aria-label': 'Subject' })),
    h('label.lo-f', h('span', 'Comments'), ta),
    h('div.lo-row', h('span.lo-mute', 'Name: Elizabeth Garcia · Related to: Lakeview Chiropractic'), save));
  typeInto(ta, 'Spoke with Elizabeth. Second clinic opening in East Nashville in February; she wants the same crew standard. Site walk booked for Tuesday.', 6);
  el.auto = async () => { await sleep(1200); save.click(); };
  return api.place(el, [1000, 470, 560]);
}
const stop5 = {
  start: 'lake',
  guide: [['lake', 'existing'], ['lake', 'clock'], ['lake', 'mark'], ['lake', 'call'], ['lake', 'mark']],
  states: {
    lake: {
      img: 'assets/live/s5_lakeview.webp', alt: 'Lakeview Chiropractic lead record in the demo org',
      regions: [
        { id: 'dupe', r: [478, 96, 646, 50], t: 'Duplicate rules', b: 'Salesforce flags a possible match the moment the record opens.' },
        { id: 'path', r: [72, 278, 1238, 34], t: 'Where the lead stands', b: 'New. To move to Engaged, the rep has to actually reach the lead.' },
        { id: 'mark', r: [1333, 278, 238, 32], t: 'Mark Status as Complete', b: 'Try to move the lead to Engaged.', act: (api) => {
          if (!api.flags.called) { api.toast('error', 'Log a call, email or text with this lead first. A lead is Engaged only after real contact, and logging it stops the response clock.'); return; }
          if (api.flags.engaged) return;
          api.flags.engaged = true;
          const p = h('div.lo-path', h('span.done', icon('check')), h('span.cur', 'Engaged'));
          api.add(p, [280, 279, 412, 32]);
          api.toast('success', 'Status changed to Engaged. Somebody actually engaged.'); sparkle(p, 26); api.ctx.complete('leadwork');
        }, cta: 'Click to move it forward' },
        { id: 'guide', r: [794, 324, 780, 82], t: 'Guidance for success', b: 'Call or text within the SLA window. Logging the call stops the response clock.' },
        { id: 'existing', r: [33, 604, 1018, 152], t: 'Recognized: existing customer', b: 'Same email and company as a current Nashville client. This is a cross-sell for the account owner, not a cold lead.' },
        { id: 'nextstep', r: [668, 558, 382, 26], t: 'Next step', b: 'Call now. The response clock is running.' },
        { id: 'clock', r: [1079, 550, 505, 99], t: 'Still waiting', b: '30 hours and counting against a 60-minute SLA. This is exactly the lead the morning brief put first.' },
        { id: 'grade', r: [1079, 660, 505, 102], t: 'Grade B · 55/100', b: 'Medical facility, strong fit, with a suggested opener for the call.', ai: true },
        { id: 'call', r: [1100, 840, 92, 34], t: 'Log a Call', b: 'Log the conversation in two clicks.', act: { ov: 'composer' }, cta: 'Click to log the call' },
        { id: 'priya', r: [758, 52, 146, 36], t: 'Next lead: Hillsboro Pediatric Dental', b: 'A possible duplicate is waiting in the next tab.', act: { goto: 'hills' }, cta: 'Click the tab' }
      ]
    },
    hills: {
      img: 'assets/live/s5_hillsboro.webp', alt: 'Hillsboro Pediatric Dental lead record in the demo org',
      regions: [
        { id: 'frankTab', r: [608, 52, 146, 36], t: 'Back to the previous lead', b: 'Console tabs keep the rep’s work in one place.', act: { goto: 'lake' }, cta: 'Click the tab' },
        { id: 'dup', r: [33, 604, 1018, 152], t: 'Possible duplicate', b: 'Same phone number as a lead from 4 days ago. Merge them so there is one record of truth before anyone calls.', act: { ov: 'merge' }, cta: 'Click to merge' },
        { id: 'view', r: [928, 108, 148, 24], t: 'View duplicates', b: 'The matching rule found Priya Patel · Hillsboro Pediatric Dentistry.', act: { ov: 'merge' }, cta: 'Click to compare' },
        { id: 'clock', r: [1079, 550, 505, 99], t: 'Clock running', b: 'Still waiting, 28 hours against a 60-minute SLA.' }
      ]
    }
  },
  overlays: {
    composer,
    merge: (api) => {
      const el = h('div.lo-modal');
      const cols = [['Hillsboro Pediatric Dental', 'Phone', 'New', 'Unassigned', '4 days later'], ['Hillsboro Pediatric Dentistry', 'Main Website', 'Engaged', 'Marcus Reed', 'First in, 4 days ago']];
      const go = h('button.lo-btn.brand', { type: 'button' }, 'Merge');
      go.onclick = () => { el.remove(); api.toast('success', 'Merged. One record of truth, owned by Marcus Reed, with both histories.'); api.ctx.complete('identity'); };
      el.append(h('div.lo-mh', h('b', 'Merge Leads'), closeX(el)),
        h('p.lo-mute', 'Pick the master record. Field values and activity from both are kept.'),
        h('div.lo-cmp', cols.map((c, i) => h('div.lo-col', { class: i === 1 ? 'master' : '' }, h('span.lo-tag', i === 1 ? 'Master record' : 'Duplicate'), h('b', c[0]), h('dl', h('dt', 'Source'), h('dd', c[1]), h('dt', 'Status'), h('dd', c[2]), h('dt', 'Owner'), h('dd', c[3]), h('dt', 'Created'), h('dd', c[4]))))),
        h('div.lo-row', h('button.lo-btn', { type: 'button', onclick: () => el.remove() }, 'Cancel'), go));
      el.auto = async () => { await sleep(1400); go.click(); };
      return api.place(el, [430, 200, 740]);
    }
  }
};

/* ---------------- stop 7: franchise sales ---------------- */
const gate7 = 'You can’t move to Closing until the earliest sign date, Dec 22, 2026. The 16-day legal window after the FDD receipt is enforced for every office.';
const stop7 = {
  start: 'moreno',
  guide: [['moreno', 'fit'], ['moreno', 'window'], ['moreno', 'mark'], ['moreno', 'closing']],
  states: {
    moreno: {
      img: 'assets/live/s7_moreno.webp', alt: 'Luis & Ana Moreno CBO franchise opportunity in the demo org',
      regions: [
        { id: 'head', r: [24, 112, 400, 66], t: 'A franchise deal, first-class', b: 'CBO candidates run on their own pipeline, next to client sales, never in client nurture.' },
        { id: 'stage', r: [570, 280, 248, 34], t: 'Decision Pending', b: 'The 16-day legal window after the FDD receipt.' },
        { id: 'closing', r: [820, 280, 244, 34], t: 'Look ahead: Closing', b: 'See what signing day requires.', act: { goto: 'closing' }, cta: 'Click the Closing stage' },
        { id: 'mark', r: [1338, 280, 233, 32], t: 'Mark Stage as Complete', b: 'Try to jump to Closing early.', act: { toast: ['error', gate7] }, cta: 'Click to try it' },
        { id: 'guide', r: [794, 326, 780, 82], t: 'Guidance for success', b: 'What to do in this stage and what it takes to move on, written by corporate once.' },
        { id: 'esd', r: [26, 358, 750, 54], t: 'Earliest sign date', b: 'Calculated from the FDD receipt, so no office signs early.' },
        { id: 'fit', r: [33, 548, 1018, 83], t: 'Candidate fit, scored', b: 'Fit C, with the reasons: no cleaning-industry experience, no start date, down payment not received, training not scheduled.', ai: true },
        { id: 'window', r: [33, 640, 1018, 44], t: 'The legal window, counting down', b: 'Earliest sign date in 4 days. The bar fills as the window runs.' },
        { id: 'dp', r: [32, 781, 190, 22], t: 'Signing checklist', b: 'Application, down payment, drug test, training date. Closing waits until every box is checked.', act: (api) => {
          if (api.flags.dp) return; api.flags.dp = true;
          api.add(h('span.lo-check', icon('check')), [33, 784, 16, 16]);
          api.toast('info', 'Down payment received is checked. Training date is still needed before Closing.');
        }, cta: 'Click to check it' }
      ]
    },
    closing: {
      img: 'assets/live/s7_closing.webp', alt: 'Closing stage guidance in the demo org',
      regions: [
        { id: 'back', r: [570, 280, 248, 34], t: 'Back to Decision Pending', b: 'The deal stays here until the window has run.', act: { goto: 'moreno' }, cta: 'Click to go back' },
        { id: 'guide', r: [794, 326, 780, 62], t: 'Signing day', b: 'To close, every item on the signing checklist, the down payment and a training date are in.' },
        { id: 'keys', r: [26, 358, 750, 140], t: 'What Closing needs', b: 'Down payment, training date, note terms and legal business owner: the same checklist in every office.' },
        { id: 'mark', r: [1338, 280, 233, 32], t: 'Mark as Current Stage', b: 'Still blocked until the window has run.', act: { toast: ['error', gate7] }, cta: 'Click to try it' }
      ]
    }
  },
  overlays: {}
};

/* ---------------- stop 8: corporate, live ---------------- */
const corpTabs = (self) => [
  self !== 'corp' ? { id: 'tabHome', r: [272, 50, 66, 40], t: 'Home', b: 'The network command center.', act: { goto: 'corp' }, cta: 'Click Home' } : null,
  self !== 'perf' ? { id: 'tabPerf', r: [340, 50, 166, 40], t: 'Network Performance', b: 'Office balance: client demand against CBO capacity.', act: { goto: 'perf' }, cta: 'Click the tab' } : null,
  self !== 'terr' ? { id: 'tabTerr', r: [508, 50, 146, 40], t: 'Territory Coverage', b: 'Every ZIP routes to one office.', act: { goto: 'terr' }, cta: 'Click the tab' } : null
].filter(Boolean);
const stop8 = {
  start: 'corp',
  guide: [['corp', 'brief'], ['corp', 'needcbo'], ['perf', 'nash'], ['perf', 'tabTerr'], ['terr', 'zip']],
  states: {
    corp: {
      img: 'assets/live/s8_corp.webp', alt: 'JAN-PRO Corporate network command center in the demo org',
      regions: [
        ...corpTabs('corp'),
        { id: 'brief', r: [37, 226, 1527, 192], t: 'The network, briefed', b: 'Agentforce reviews every office overnight and cites the records behind each line.', ai: true },
        { id: 'k1', r: [37, 434, 372, 126], t: 'New client leads', b: '38 in 30 days, up 90%, counted the same way in every office.' },
        { id: 'k2', r: [422, 434, 372, 126], t: 'Speed to lead, network-wide', b: 'Live, not 50 days late. 1h 37m against the 60-minute SLA.' },
        { id: 'k3', r: [807, 434, 372, 126], t: 'Leads within SLA', b: '61% of responded leads were reached inside the hour.' },
        { id: 'k4', r: [1192, 434, 372, 126], t: 'Win rate', b: '83% over 180 days: 40 won, 8 lost.' },
        { id: 'k5', r: [37, 572, 372, 126], t: 'Open pipeline', b: '$34.0K in monthly recurring value across 50 deals.' },
        { id: 'k6', r: [422, 572, 372, 126], t: 'Closed won this month', b: '$12.6K in new monthly recurring revenue, up 59%.' },
        { id: 'k7', r: [807, 572, 372, 126], t: 'Deals at risk', b: '18 stalled deals, $14.3K a month exposed.' },
        { id: 'needcbo', r: [1192, 572, 372, 126], t: 'Offices needing CBOs', b: 'Where client demand is outrunning CBO capacity.', act: { goto: 'perf' }, cta: 'Click to drill in' },
        { id: 'pipechart', r: [37, 714, 486, 246], t: 'Client pipeline, every office', b: 'The same stages roll up from every office.' },
        { id: 'trend', r: [946, 714, 618, 246], t: 'Speed to lead, 12 weeks', b: 'Network response time against the SLA, week by week.' }
      ]
    },
    perf: {
      img: 'assets/live/s8_perf.webp', alt: 'Office Balance in the demo org',
      regions: [
        ...corpTabs('perf'),
        { id: 'legend', r: [30, 236, 1540, 24], t: 'Balance index', b: 'Open client demand against available CBO capacity. About 100 is balanced; above 150 needs CBOs; below 50 needs clients.' },
        { id: 'nash', r: [33, 466, 496, 184], t: 'Nashville: need more CBOs', b: 'Index 391: $19,551 a month of open demand on 5 working CBOs. Recruit owners here first.' },
        { id: 'tampa', r: [33, 662, 496, 186], t: 'Tampa Bay: need more clients', b: 'Index 43: 13 CBOs with room to grow. Point marketing here.' },
        { id: 'lr', r: [1072, 269, 496, 184], t: 'Little Rock: need more CBOs', b: 'Index 221 on 4 working CBOs.' },
        { id: 'denver', r: [33, 269, 496, 184], t: 'Denver: balanced', b: 'Index 58, comfortably inside the band.' }
      ]
    },
    terr: {
      img: 'assets/live/s8_territory.webp', alt: 'Territory Coverage in the demo org',
      regions: [
        ...corpTabs('terr'),
        { id: 'zip', r: [1270, 266, 290, 32], t: 'Which office covers a ZIP?', b: 'Type any ZIP and see where its leads go.', act: { ov: 'zip' }, cta: 'Click to try a ZIP' },
        { id: 'kpis', r: [806, 337, 372, 87], t: 'Open leads routed', b: '140 open leads routed by ZIP; 1 waiting in the corporate queue for review.' },
        { id: 'office', r: [396, 456, 1146, 56], t: 'Nashville office', b: '20 ZIPs, 41 open leads, 17 clients, a $15,579 monthly book and 13 CBOs.' },
        { id: 'grid', r: [396, 634, 1146, 124], t: 'Every ZIP, one office', b: 'Darker tiles hold more open leads. Corporate owns this map; offices see their own.' },
        { id: 'list', r: [41, 744, 320, 94], t: 'Offices at a glance', b: 'ZIPs, leads, clients, CBOs and balance for each office.' }
      ]
    }
  },
  overlays: {
    zip: (api) => {
      const el = h('div.lo-pop.lo-zip');
      const input = h('input', { type: 'text', value: '37203', maxlength: 7, 'aria-label': 'ZIP or postal code' });
      const out = h('div.lo-zout', { role: 'status' });
      const run = () => { const r = resolveZip(input.value); out.innerHTML = ''; out.append(icon('check'), h('span', `${r.input} → `, h('b', r.label), ` · ${r.place}`)); sparkle(out, 14); api.ctx.complete('zip'); };
      el.append(h('div.lo-h', h('b', 'Which office covers a ZIP?'), closeX(el)), h('form.lo-zf', { onsubmit: (e) => { e.preventDefault(); run(); } }, input, h('button.lo-btn.brand', { type: 'submit' }, 'Find')), out, h('p.lo-mute', 'Try 33606, 10001 or your own ZIP.'));
      setTimeout(() => input.select(), 50);
      el.auto = async () => { await sleep(600); run(); };
      return api.place(el, [1150, 300, 410]);
    }
  }
};

export const LIVE = { 3: stop3, 4: stop4, 5: stop5, 7: stop7, 8: stop8 };
