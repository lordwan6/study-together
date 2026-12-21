// Animasyon yardımcıları: sayfa geçişi, sayı sayma, konfeti, kutlama.
import { sticker } from './icons.js';

export const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const EASE = 'cubic-bezier(.22,.8,.24,1)';
export const SPRING = 'cubic-bezier(.34,1.56,.64,1)';

/* ---------- Sayfa geçişi ----------
   push: yeni sayfa sağdan gelir (alt sayfaya girerken)
   pop:  sayfa sağa çekilir (geri dönerken)
   fade: sekmeler arası yumuşak geçiş */
export function swapScreen(view, html, dir, fromX = 0) {
  const old = view.querySelector('.screen:not(.leaving)');
  const page = document.createElement('div');
  page.className = 'screen';
  page.innerHTML = html;

  if (!old || !dir || RM) {
    view.querySelectorAll('.screen').forEach((e) => e.remove());
    view.appendChild(page);
    window.scrollTo(0, 0);
    return page;
  }
  old.style.transform = '';
  old.style.boxShadow = '';
  const r = old.getBoundingClientRect();
  // Yapışkan üst/alt çubuklar sayfa sabitlenince kaymasın
  const sticky = [...old.querySelectorAll('.topbar, .savebar')].map((s) => [s, s.getBoundingClientRect().top - r.top]);
  sticky.forEach(([s, top]) => Object.assign(s.style, { position: 'absolute', top: `${top}px`, bottom: 'auto', left: '0', right: '0', margin: '0' }));
  old.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  old.classList.add('leaving');
  Object.assign(old.style, { position: 'fixed', top: `${r.top}px`, left: `${r.left}px`, width: `${r.width}px`, zIndex: dir === 'pop' ? 3 : 1 });
  view.appendChild(page);
  window.scrollTo(0, 0);

  const W = window.innerWidth;
  if (dir === 'push') {
    page.style.zIndex = 2;
    page.animate([{ transform: `translateX(${W}px)`, boxShadow: '-20px 0 40px rgba(20,30,70,0)' }, { transform: 'none', boxShadow: '-20px 0 40px rgba(20,30,70,.12)' }], { duration: 420, easing: EASE });
    old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-W * 0.3}px)`, opacity: 0.6 }], { duration: 420, easing: EASE, fill: 'forwards' });
  } else if (dir === 'pop') {
    old.animate([{ transform: `translateX(${fromX}px)` }, { transform: `translateX(${W}px)` }], { duration: fromX ? 260 : 380, easing: EASE, fill: 'forwards' });
    page.animate([{ transform: `translateX(${-W * 0.3 * (1 - fromX / W)}px)`, opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: fromX ? 260 : 380, easing: EASE });
  } else {
    page.animate([{ opacity: 0, transform: 'translateY(14px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE });
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' });
  }
  setTimeout(() => old.remove(), 440);
  return page;
}

/* ---------- Sayıyı sayarak göster ---------- */
export function countTo(el, to, fmt = (v) => Math.round(v), dur = 900) {
  if (!el) return;
  const from = +(el.dataset.v ?? 0);
  el.dataset.v = to;
  if (RM || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(from + (to - from) * e);
    if (p < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---------- Konfeti ---------- */
const COLORS = ['#FF8A1F', '#FFD23F', '#3B5BFD', '#F2508E', '#22B573', '#9C86FF', '#5CC4F5'];
export function confetti({ count = 120, y = 0.35 } = {}) {
  if (RM) return;
  const c = document.createElement('canvas');
  c.className = 'confetti';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  c.width = W * dpr; c.height = H * dpr;
  document.body.appendChild(c);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  const parts = Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    return {
      x: W / 2 + side * (Math.random() * W * 0.15),
      y: H * y,
      vx: side * (2 + Math.random() * 7) * (Math.random() < 0.25 ? -0.5 : 1),
      vy: -(8 + Math.random() * 9),
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 7,
      c: COLORS[i % COLORS.length],
      round: Math.random() < 0.3,
    };
  });
  const t0 = performance.now();
  const frame = (t) => {
    const age = t - t0;
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.38; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, age - 1600) / 600);
      ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.4, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.scale(1, Math.cos(age / 120 + p.r)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      ctx.restore();
    }
    if (age < 2200) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}

/* ---------- Kutlama ekranı ---------- */
export function celebrate({ sticker: st = 'trophy', title, sub = '', note = '' }) {
  const o = document.createElement('div');
  o.className = 'celebrate';
  o.innerHTML = `<div class="cel-card">
      <div class="cel-stk">${sticker(st)}</div>
      ${note ? `<p class="hand cel-note">${note}</p>` : ''}
      <h2 class="cel-title">${title}</h2>
      ${sub ? `<p class="cel-sub">${sub}</p>` : ''}
      <button class="btn primary">Devam</button>
    </div>`;
  document.body.appendChild(o);
  requestAnimationFrame(() => o.classList.add('on'));
  confetti();
  const close = () => { o.classList.remove('on'); setTimeout(() => o.remove(), 300); };
  o.onclick = close;
  setTimeout(() => o.isConnected && close(), 4200);
}

/* ---------- Küçük zıplama ---------- */
export function bump(el, scale = 1.12) {
  if (!el || RM) return;
  el.animate([{ transform: 'scale(1)' }, { transform: `scale(${scale})` }, { transform: 'scale(1)' }], { duration: 420, easing: SPRING });
}
