import { h, asset, sleep } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { openModal } from '../lib/modal.js';
import { sparkle, typeInto } from '../lib/fx.js';
import { buildMap, resolveZip } from '../lib/map.js';
import { routeOnMap } from '../views/network.js';
import { openAgent } from './agent.js';
import { openCampaign } from './campaign.js';
import { openLeadwork } from './leadwork.js';
import { openSitewalk } from './sitewalk.js';
import { openCbo } from './cbo.js';
import { openBalance } from '../games/balance.js';
import C from '../content.json';

function openZip(ctx) {
  const Z = C.wheel.zip, N = C.network;
  const map = buildMap({ cls: 'zip-map' });
  const input = h('input', { type: 'text', maxlength: 7, value: '37203', autocomplete: 'postal-code', 'aria-label': 'ZIP or postal code' });
  const out = h('div.zip-out', { role: 'status', 'aria-live': 'polite' });
  const form = h('form.zip-card', {
    onsubmit: async (e) => {
      e.preventDefault(); if (!input.value.trim()) { input.focus(); return; }
      const r = resolveZip(input.value);
      out.innerHTML = '';
      out.append(h('span.hit', icon('check'), `${r.input} → ${Z.routed} `, h('b', r.label), ` · ${r.place} · rep notified · 1-hour clock started`));
      await routeOnMap(map.g, r.office); sparkle(form, 26); ctx.complete('zip');
    }
  }, h('div.zc-row', input, h('button.btn.small.green', { type: 'submit' }, N.zipGo)), out, h('p.muted.small', 'Try any U.S. ZIP or Canadian postal code: your office, your home, a client site. Every one routes to an office.'));
  openModal({ title: Z.title, cls: 'dark', body: h('div.zip-wheel', form, h('div.zip-mapwrap', map.svg)) });
}

function openBrief(ctx) {
  const B = C.wheel.brief;
  const list = h('ol.brief-ans');
  const ask = h('button.btn.green', { type: 'button' }, icon('spark'), B.ask);
  const body = h('div.brief-w',
    h('div.brief-shot', h('img', { src: asset('assets/screens/home.webp'), alt: 'Nashville office command center in the demo org' })),
    h('div.brief-chat.card',
      h('div.bc-h', h('img', { src: asset('assets/brand/agentforce-icon.png'), alt: '' }), h('b', 'Agentforce'), h('span.badge.illus', 'Illustrative')),
      ask, list, h('p.muted.small', B.cite)));
  ask.onclick = async () => {
    ask.disabled = true;
    for (const a of B.answer) {
      const t = h('span'); const li = h('li', t, h('em', icon('link'), a.rec)); list.appendChild(li);
      await typeInto(t, a.t, 12); await sleep(150);
    }
    const go = h('button.btn.small', { type: 'button', onclick: () => { m.close(); ctx.go('#/journey/5'); } }, 'Call Marietta Dental Group', icon('arrow'));
    list.after(go); sparkle(go, 20); ctx.complete('brief');
  };
  const m = openModal({ title: 'The day, curated', body });
}

const MAPW = { agent: openAgent, campaign: openCampaign, zip: openZip, brief: openBrief, leadwork: openLeadwork, sitewalk: openSitewalk, cbo: openCbo, balance: openBalance };
export function openWheel(id, ctx) { (MAPW[id] || openZip)(ctx); }
