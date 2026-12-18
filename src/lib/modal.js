import { h } from './dom.js';
import { icon } from './icons.js';

let stack = [];
export function openModal({ title, body, cls = '', onClose, label }) {
  const root = document.getElementById('modal-root');
  const prev = document.activeElement;
  const closeBtn = h('button.mclose', { 'aria-label': 'Close' }, icon('close'));
  const panel = h('div.panel', { class: cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': label || title || 'Dialog' },
    title ? h('div.mhead', h('h2', title), closeBtn) : h('div.mhead', { style: { borderBottom: '0', position: 'absolute', right: '0', top: '0', background: 'transparent' } }, closeBtn),
    h('div.mbody', body));
  const scrim = h('div.scrim');
  const m = h('div.modal', scrim, panel);
  const close = () => {
    if (!m.isConnected) return;
    m.remove(); stack = stack.filter((x) => x !== api);
    document.removeEventListener('keydown', onKey, true);
    onClose && onClose();
    prev && prev.focus && prev.focus();
  };
  const onKey = (e) => {
    if (stack[stack.length - 1] !== api) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    if (e.key === 'Tab') {
      const f = Array.from(panel.querySelectorAll('button, [href], input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])')).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  closeBtn.addEventListener('click', close);
  scrim.addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  root.appendChild(m);
  const api = { close, panel, el: m };
  stack.push(api);
  setTimeout(() => closeBtn.focus(), 30);
  return api;
}
export const modalOpen = () => stack.length > 0;

/** Open as a modal, or mount inline into `mount` (used to run a wheel inside the device on the page). */
export function present({ title, body, cls = '', onClose, label }, mount) {
  if (!mount) return openModal({ title, body, cls, onClose, label });
  mount.innerHTML = ''; mount.appendChild(h('div.inline-wheel', body));
  return { close() { onClose && onClose(); }, panel: mount, el: mount };
}
