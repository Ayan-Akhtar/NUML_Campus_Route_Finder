// DOM helpers, saved settings and toasts
import { SITE } from '../site.js';

export const $ = id => document.getElementById(id);
export const esc = s =>
  String(s).replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const status = f => {
  const pct = (f * 100).toFixed(0) + '%';
  $('lbar').style.width = pct;
  $('lpct').value = pct;
};
export const tick = () => new Promise(r => requestAnimationFrame(() => r()));
export const MOBILE = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
export const store = {
  get(k, d) {
    try {
      const v = JSON.parse(localStorage.getItem(SITE.storePrefix + k));
      return v ?? d;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(SITE.storePrefix + k, JSON.stringify(v));
    } catch (e) {}
  },
};
export const toast = m => {
  if (!toast.el) {
    toast.el = document.createElement('div');
    toast.el.className = 'ui';
    toast.el.setAttribute('role', 'status');
    toast.el.style.cssText = `left:50%;top:${innerWidth <= 700 ? 236 : 70}px;transform:translateX(-50%);width:max-content;padding:9px 16px;font-size:14px;z-index:9;max-width:calc(100vw - 32px);text-align:center;pointer-events:none`;
    document.body.appendChild(toast.el);
  }
  toast.el.textContent = m;
  toast.el.style.display = 'block';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => {
    toast.el.style.display = 'none';
  }, 5200);
};
