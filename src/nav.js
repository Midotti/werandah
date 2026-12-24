// Menu plein écran sur mobile
const d = document.querySelector('.mnav'); document.querySelector('.burger').addEventListener('click', () => { d.showModal(); document.documentElement.classList.add('lock'); });
d.addEventListener('close', () => document.documentElement.classList.remove('lock')); d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.x,a')) d.close(); });
