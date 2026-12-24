import './nav.js';
import './form.js';
// La carte Google ne se charge qu'à la demande : page plus rapide, pas de cookie imposé
const b = document.querySelector('[data-map]'); b.addEventListener('click', () => { const i = document.createElement('iframe'); i.src = b.dataset.map; i.title = 'Google Maps, Werandah Marrakech'; i.allowFullscreen = true; i.referrerPolicy = 'no-referrer-when-downgrade'; b.parentElement.replaceChildren(i); i.focus(); });
