import './nav.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const cats = $$('.cat'), links = $$('.cats a'), z = $('#zoom');
if (cats.length) {
  const btns = $$('.filters button'), count = $('.count'), apply = (f) => { let n = 0; cats.forEach((c, i) => { let k = 0; $$('li', c).forEach((li) => { const ok = !f || li.dataset.t.includes(f); li.hidden = !ok; k += ok; }); c.hidden = links[i].hidden = !k; n += k; }); $('.none').hidden = n > 0; $('.vnote').hidden = f !== 'v'; count.textContent = count.dataset.n.replace('{n}', n); btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.f === f)); };
  btns.forEach((b) => b.addEventListener('click', () => apply(b.dataset.f)));
  const bar = $('.cats'), io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((a, i) => { const on = cats[i] === e.target; if (on) { a.setAttribute('aria-current', 'true'); const r = a.getBoundingClientRect(), b = bar.getBoundingClientRect(); bar.scrollBy({ left: r.left + r.width / 2 - b.left - b.width / 2, behavior: 'smooth' }); } else a.removeAttribute('aria-current'); }); }), { rootMargin: '-22% 0px -70% 0px' }); cats.forEach((c) => io.observe(c));
  document.addEventListener('click', (e) => { const b = e.target.closest('.ph'); if (b) { const li = b.closest('li'); $('img', z).src = b.dataset.src; $('img', z).alt = $('h3', li).textContent; $('p', z).textContent = `${$('h3', li).textContent}, ${$('.px', li).textContent}`; z.showModal(); } else if (e.target === z || e.target.closest('#zoom button')) z.close(); });
}
