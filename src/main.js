import Lenis from 'lenis';
import './nav.js';
import { view } from './form.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mk = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':'); return { h: +p[0] + p[1] / 60, s: p.join(':') }; };

// ——— La journée en 3D ———
{
  const stage = $('.stage'), T = JSON.parse(stage.dataset.texts), chs = $$('.ch', stage), nav = $$('.slats a', stage), clock = $('.clock', stage), live = $('.live', stage), N = chs.length - 1;
  const tick = () => { const n = mk(); live.textContent = T.live[n.h < 8 ? 'avant' : n.h < 16 ? 'brunch' : 'apres'].replace('{h}', n.s); live.hidden = false; return n.h; }; let now = tick();
  let lenis = null; const gl = (() => { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch { return false; } })();
  if (!calm) { lenis = new Lenis({ lerp: .11, anchors: false }); const f = (t) => { lenis.raf(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
  const go = (y) => (lenis ? lenis.scrollTo(y) : scrollTo({ top: y }));
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href*="#"]'); if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return; const h = a.hash.slice(1), k = /^m(\d)$/.exec(h), el = document.getElementById(h); if (!el) return; e.preventDefault(); if (k && root.classList.contains('is-3d')) go(stage.offsetTop + k[1] / N * (stage.offsetHeight - innerHeight)); else { go(el.getBoundingClientRect().top + scrollY - (h === 'journee' ? 0 : 64)); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); history.replaceState(null, '', '#' + h); } });
  if (gl && !calm) {
    root.classList.add('is-3d'); let S = null, last = -1;
    const upd = () => { const p = clamp((scrollY - stage.offsetTop) / (stage.offsetHeight - innerHeight)), f = p * N; S?.setProgress(p); chs.forEach((c, i) => { const d = f - i, a = clamp(1.55 - Math.abs(d) * 3.4); c.style.opacity = a; c.style.transform = `translate3d(0,${(-d * 60).toFixed(1)}px,0)`; c.style.visibility = a < .02 ? 'hidden' : 'visible'; }); const k = Math.round(f); if (k !== last) { last = k; nav.forEach((n, i) => (i === k ? n.setAttribute('aria-current', 'step') : n.removeAttribute('aria-current'))); stage.dataset.k = k; } root.classList.toggle('past', scrollY > stage.offsetTop + stage.offsetHeight - innerHeight * .5); };
    addEventListener('scroll', upd, { passive: true }); upd();
    const boot = async () => {
      const { createScene } = await import('./three/scene.js'); const cv = $('canvas', stage), low = matchMedia('(pointer: coarse)').matches || innerWidth < 800; S = createScene(cv, { low });
      let w0 = 0; const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w === w0 && low && Math.abs(h - size.h) < 140) return; w0 = w; size.h = h; S.resize(w, h); }; size(); addEventListener('resize', () => { size(); upd(); });
      const fmt = (t) => { const m = Math.round(t * 12) * 5; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }, lampEl = $('.lamps', stage); S.on({ time: (t) => { const s = fmt(t); if (clock.textContent !== s) clock.textContent = s; }, lamps: (n) => { lampEl.textContent = T.lampes.replace('{n}', n); } });
      S.setNow(now); upd(); S.jump(clamp((scrollY - stage.offsetTop) / (stage.offsetHeight - innerHeight))); await S.warm(); root.classList.add('ready'); setInterval(() => { now = tick(); S.setNow(now); }, 30000);
      let seen = true; const run = () => (seen && !document.hidden ? S.start() : S.stop()); new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(stage); document.addEventListener('visibilitychange', run); run();
      cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); S.stop(); root.classList.remove('ready'); });
      const rel = (e) => [e.clientX / cv.clientWidth, e.clientY / cv.clientHeight]; addEventListener('pointermove', (e) => { if (!seen) return; S.pointer(...rel(e)); if (e.pointerType === 'mouse' && !e.target.closest('a,button')) stage.classList.toggle('grab', S.hover(...rel(e))); }, { passive: true }); $('.chapters', stage).addEventListener('click', (e) => { if (!e.target.closest('a')) S.tap(...rel(e)); }); window.__S = S;
    };
    const start = () => boot().catch((e) => { console.error(e); root.classList.remove('ready'); }); 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 900 }) : setTimeout(start, 200);
  }
}
// ——— Que manger maintenant ? ———
{
  const s = $('.envie'), map = JSON.parse(s.dataset.map), m = $('#env-m'), g = $('#env-g'), img = $('.disc img', s), base = img.src.replace(/\d+\.webp$/, ''), h = mk().h; let turn = 0; m.value = h < 11.5 && h > 4 ? 0 : h < 15 && h > 4 ? 1 : h < 18.5 && h > 4 ? 2 : 3;
  const show = (anim) => { const d = map[m.value][g.value]; $('h3', s).textContent = d.t; $('.x', s).textContent = d.x; $('.res .px', s).textContent = d.p + ' DH'; const src = `${base}${d.n}.webp`; if (anim && !calm) { turn += 360; const i = new Image(); i.onload = () => { img.src = src; }; i.src = src; img.style.setProperty('--r', turn + 'deg'); } else img.src = src; };
  m.onchange = g.onchange = () => show(true); show(false); $('#env-r').addEventListener('click', () => { const d = map[m.value][g.value]; $('#f-note').value = d.t; view(); });
}
// ——— Jour / soir ———
{ const s = $('.split'), r = $('input', s); r.addEventListener('input', () => s.style.setProperty('--x', r.value + '%')); }
// ——— Apparitions douces, seulement pour ce qui est encore hors écran ———
if (!calm) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('wait'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('.plate,.trio figure,.quotes blockquote').forEach((e) => { if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); io.observe(e); } }); }
