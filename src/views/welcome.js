import { gsap } from 'gsap';
import { h, asset, reduced } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { sparkle, trail, celebrate, toast } from '../lib/fx.js';
import { openModal } from '../lib/modal.js';
import { store } from '../lib/store.js';
import C from '../content.json';

const W = C.welcome;

export function playReel() {
  const v = h('video', { controls: true, autoplay: true, playsinline: true, preload: 'auto', poster: asset('assets/reel-poster.webp'), style: { width: '100%', display: 'block', background: '#000' } },
    h('source', { src: asset('video/janpro-one-network-reel.mp4'), type: 'video/mp4' }),
    h('track', { kind: 'captions', src: asset('video/janpro-one-network-reel.vtt'), srclang: 'en', label: 'English (captions also burned in)' }));
  openModal({ title: 'JAN-PRO, One Network · The reel', cls: 'media', body: v, onClose: () => v.pause() });
}

function gallery() {
  const grid = h('div.yt-grid', C.videos.map((v) => {
    const card = h('button.yt-card', { type: 'button', 'aria-label': 'Play ' + v.title },
      h('img', { src: asset(`assets/yt/${v.id}.webp`), alt: '', loading: 'lazy' }),
      h('span.yt-play', icon('play')), h('span.yt-title', v.title));
    card.addEventListener('click', () => {
      const f = h('iframe', { src: `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1`, title: v.title, allow: 'autoplay; encrypted-media; picture-in-picture', allowfullscreen: true, loading: 'lazy' });
      const wrap = h('div.yt-frame', f);
      card.replaceWith(wrap);
    });
    return card;
  }));
  openModal({ title: W.gallery, body: h('div', h('p.muted', { style: { marginBottom: '14px' } }, W.galleryNote), grid) });
}

function recap() {
  openModal({ title: W.recapChip, cls: 'narrow', body: h('ol.recap', W.recap.map((r) => h('li', r))) });
}

/* ---------- the clean-sweep opener ---------- */
function smudge(view, onDone) {
  const wrap = h('div.smudge', { 'data-noswipe': '' });
  const cv = h('canvas');
  const hint = h('div.smudge-hint',
    h('div.smudge-icon', icon('squeegee')),
    h('p', W.sweepHint),
    h('button.btn.green', { type: 'button' }, icon('spark'), W.sweepButton));
  wrap.append(cv, hint);
  view.appendChild(wrap);
  const ctx = cv.getContext('2d');
  let w, hh, dpr;
  function paint() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = wrap.clientWidth; hh = wrap.clientHeight;
    cv.width = w * dpr; cv.height = hh * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // base film
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(96, 90, 80, 0.88)'; ctx.fillRect(0, 0, w, hh);
    // grime blotches
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * w, y = Math.random() * hh, r = 40 + Math.random() * 180;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const a = .15 + Math.random() * .3;
      g.addColorStop(0, `rgba(${90 + Math.random() * 40}, ${85 + Math.random() * 30}, ${70 + Math.random() * 30}, ${a})`);
      g.addColorStop(1, 'rgba(80,80,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    // streaks
    ctx.strokeStyle = 'rgba(215, 205, 190, 0.06)'; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = 6 + Math.random() * 26; ctx.beginPath();
      const x = Math.random() * w, y = Math.random() * hh;
      ctx.moveTo(x, y); ctx.bezierCurveTo(x + 120, y + 40, x + 200, y - 50, x + 340 * Math.random(), y + 90 * Math.random());
      ctx.stroke();
    }
    // speckle
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = `rgba(30,30,35,${Math.random() * .25})`;
      ctx.fillRect(Math.random() * w, Math.random() * hh, 1.5, 1.5);
    }
  }
  let painted = false;
  const ro = new ResizeObserver(() => { if (!finished && wrap.clientWidth > 0) { paint(); painted = true; } });
  ro.observe(wrap);
  let down = false, last = null, finished = false, strokes = 0;
  const erase = (x, y) => {
    ctx.globalCompositeOperation = 'destination-out';
    const r = Math.max(70, Math.min(w, hh) * .09);
    if (last) {
      ctx.lineCap = 'round'; ctx.lineWidth = r * 1.6; ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(x, y); ctx.stroke();
    }
    const g = ctx.createRadialGradient(x, y, r * .4, x, y, r);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    last = { x, y };
  };
  const cleared = () => {
    const step = 24; let clear = 0, tot = 0;
    const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
    for (let y = 0; y < cv.height; y += step * dpr) for (let x = 0; x < cv.width; x += step * dpr) { tot++; if (data[(Math.floor(y) * cv.width + Math.floor(x)) * 4 + 3] < 40) clear++; }
    return clear / tot;
  };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, cx: e.clientX, cy: e.clientY }; };
  cv.addEventListener('pointerdown', (e) => { down = true; last = null; hint.classList.add('fade'); cv.setPointerCapture(e.pointerId); const p = pos(e); erase(p.x, p.y); });
  cv.addEventListener('pointermove', (e) => {
    if (!down || finished) return; const p = pos(e); erase(p.x, p.y);
    if (Math.random() > .5) trail(p.cx, p.cy);
    if (++strokes % 18 === 0 && cleared() > .5) finish();
  });
  const up = () => { down = false; last = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  hint.querySelector('button').addEventListener('click', finish);

  function finish() {
    if (finished) return; finished = true; hint.classList.add('fade');
    const blade = document.getElementById('blade');
    const r = wrap.getBoundingClientRect();
    if (reduced()) { ro.disconnect(); wrap.remove(); onDone(); return; }
    blade.style.display = 'block';
    const o = { p: 0 };
    gsap.to(o, {
      p: 1, duration: 1.0, ease: 'power2.inOut',
      onUpdate() {
        const x = r.left + r.width * o.p;
        ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, (x - r.left) + 10, hh);
        blade.style.transform = `translateX(${x - 40}px)`;
        trail(x - 20, r.top + Math.random() * r.height);
      },
      onComplete() { blade.style.display = 'none'; ro.disconnect(); wrap.remove(); celebrate(); onDone(); }
    });
  }
}

export default {
  id: 'welcome', label: 'Welcome', dark: true,
  build(el, ctx) {
    const lensRow = h('div.lens-row', h('span.lens-q', W.lensQ),
      C.lenses.map((l) => h('button.lens-pill', { type: 'button', 'data-lens': l.id, onclick: (e) => { ctx.setLens(l.id); markLens(); toast('Lens set: ' + l.label + '. The dock now leads with what matters to you.', 'eye'); sparkle(e.currentTarget, 16); } }, l.label)));
    const markLens = () => lensRow.querySelectorAll('.lens-pill').forEach((b) => b.classList.toggle('on', b.dataset.lens === store.get('lens')));
    markLens();
    const poster = h('button.reel-poster', { type: 'button', 'aria-label': W.play, onclick: playReel },
      h('img', { src: asset('assets/reel-poster.webp'), alt: '', onerror: (e) => { e.target.style.display = 'none'; } }),
      h('span.reel-play', icon('play')),
      h('span.reel-cap', h('b', 'The reel'), h('span', '90 seconds · captions on')));
    el.appendChild(h('div.view-inner.welcome',
      h('div.w-bg', h('div.w-orb.o1'), h('div.w-orb.o2'), h('div.w-grid')),
      h('div.w-main',
        h('div.w-copy',
          h('div.kicker', W.kicker),
          h('h1.h-xl.w-title', h('span', W.title[0]), h('span.accent', W.title[1])),
          h('p.w-tagline', W.tagline),
          h('p.lead', W.intro),
          h('div.w-ctas',
            h('button.btn.green', { type: 'button', onclick: playReel }, icon('play'), W.play),
            h('button.btn.ghost', { type: 'button', onclick: () => ctx.go('#/network') }, W.start, icon('arrow'))),
          h('div.w-chips',
            h('button.chip-dark', { type: 'button', onclick: recap }, icon('clock'), W.recapChip),
            h('button.chip-dark', { type: 'button', onclick: gallery }, icon('play'), W.gallery))),
        h('div.w-media', poster,
          h('div.w-shield', h('img', { src: asset('assets/brand/Green-Jan-Protected-Shield_RGB-01-1-optim.png'), alt: 'JAN Protected' }), h('span', 'Measurable Cleaning. Guaranteed Results®')))),
      lensRow));
    if (!sessionStorage.getItem('jp-swept')) {
      smudge(el, () => { sessionStorage.setItem('jp-swept', '1'); ctx.complete('sweep'); });
    }
  },
  enter() {}
};
