// Réservation et contact : le message part sur WhatsApp ou par e-mail, rien n'est stocké sur le site
const $ = (s) => document.querySelector(s), f = $('#f'), T = JSON.parse(f.dataset.t), sp = T.lg === 'fr' ? ' ' : '', val = (i) => $('#f-' + i).value.trim(), tbl = $('.tbl');
const now = new Date(); $('#f-date').min = $('#f-date').value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const subject = () => f.querySelector('[name=sujet]:checked');
function text() {
  const s = subject(), withTable = !s || s.dataset.table, d = val('date') ? new Intl.DateTimeFormat(T.lg === 'en' ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(val('date') + 'T12:00')) : '';
  const rows = [[T.sujet, s?.value], ...(withTable ? [[T.l[0], d], [T.l[1], val('heure')], [T.l[2], val('pers')], [T.l[4], val('occ')]] : []), [T.l[3], val('nom')], [s ? T.texte : T.l[5], val('note')]];
  return [T.msg, ...rows.filter((r) => r[1]).map(([k, v]) => `${k}${sp}: ${v}`)].join('\n');
}
export function view() { $('#f-view').textContent = text(); }
f.addEventListener('input', () => { const s = subject(); if (s) { const on = !!s.dataset.table; tbl.hidden = !on; tbl.querySelectorAll('input,select').forEach((e) => { e.disabled = !on; }); $('#f-note').required = !on; } view(); }); view();
f.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (!b) return; const p = $('#f-pers'); p.value = Math.min(60, Math.max(1, (+p.value || 1) + +b.dataset.d)); view(); });
f.addEventListener('submit', (e) => { e.preventDefault(); if (e.submitter?.value === 'mail') { location.href = `mailto:${f.dataset.mail}?subject=${encodeURIComponent(T.objet)}&body=${encodeURIComponent(text())}`; return; } const u = `https://wa.me/${f.dataset.wa}?text=${encodeURIComponent(text())}`, w = window.open(u, '_blank'); if (w) w.opener = null; else location.href = u; });
