// Génère les pages HTML (fr, en) depuis src/i18n.js et src/menu-data.js
import fs from 'fs';
import { L, INFO, EMBED, SIGNATURES, ENVIES, AVIS } from '../src/i18n.js';
import { MENU } from '../src/menu-data.js';
import { MONO, MONO_VB, WORD, WORD_VB } from '../src/logo.js';
const SITE = (process.env.SITE_URL || '').replace(/\/$/, ''); // ex. https://werandahmarrakech.com — vide = version d'essai, non indexée
const TRY = !SITE || !!process.env.ESSAI; // ESSAI=1 : en ligne mais non indexé par Google
const LG = ['fr', 'en'], PAGES = ['', 'menu', 'brunch', 'contact'];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
const all = MENU.flatMap((c) => c.i.map((d) => ({ d, c }))), dish = (n) => all.find((x) => x.d[0] === n), path = (l, p) => (l === 'fr' ? '' : l + '/') + (p ? p + '/' : '');
const mono = `<svg class="mono" viewBox="${MONO_VB}" aria-hidden="true">${MONO}</svg>`, word = `<svg class="word" viewBox="${WORD_VB}" aria-hidden="true">${WORD}</svg>`;
const palms = (...k) => `<div class="palms" aria-hidden="true">${k.map((x) => `<i class="${x}"></i>`).join('')}</div>`;
const wa = (t) => `https://wa.me/${INFO.wa}?text=${encodeURIComponent(t)}`;
const waI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.25-.12-1.46-.72-1.69-.8s-.39-.13-.55.12-.63.8-.78.97-.29.18-.53.06a6.7 6.7 0 0 1-3.35-2.93c-.25-.43.25-.4.72-1.33a.45.45 0 0 0-.02-.43c-.06-.12-.55-1.33-.76-1.82s-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3 2.74 2.74 0 0 0-.85 2.03 4.75 4.75 0 0 0 1 2.52 10.9 10.9 0 0 0 4.18 3.69c1.55.67 2.16.73 2.94.61a2.5 2.5 0 0 0 1.65-1.16 2 2 0 0 0 .14-1.16c-.06-.1-.22-.16-.47-.29Z"/></svg>';
const priced = (d, t) => (d[1] == null ? `<span class="px soft">${t.carte.prix}</span>` : `<span class="px">${d[1]} DH</span>`);
const faq = (q) => q.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join('');
const faqLd = (q) => ({ '@type': 'FAQPage', mainEntity: q.map(([a, b]) => ({ '@type': 'Question', name: a, acceptedAnswer: { '@type': 'Answer', text: b } })) });

function shell(l, p, { title, desc, body, cls, script, head = '', ld = [], og = 'og.jpg' }) {
  const t = L[l], i = LG.indexOf(l), up = '../'.repeat(path(l, p).split('/').length - 1) || './', to = (q) => up + path(l, q), abs = (x, q = p) => `${SITE}/${path(x, q)}`, id = (SITE || '') + '/#restaurant', cur = (q) => (q === p ? ' aria-current="page"' : '');
  const resto = { '@type': ['Restaurant', 'CafeOrCoffeeShop'], '@id': id, name: 'Werandah Marrakech', alternateName: 'Werandah', description: t.desc, telephone: INFO.tel, email: INFO.mail, priceRange: '15–210 MAD', currenciesAccepted: 'MAD', servesCuisine: ['Moroccan', 'International', 'Brunch', 'Breakfast'], address: { '@type': 'PostalAddress', streetAddress: INFO.rue, addressLocality: 'Marrakech', addressRegion: 'Marrakech-Safi', postalCode: '40000', addressCountry: 'MA' }, hasMap: INFO.maps, contactPoint: { '@type': 'ContactPoint', telephone: INFO.tel, email: INFO.mail, contactType: 'reservations', availableLanguage: ['fr', 'en'] }, ...(SITE && { url: SITE + '/', logo: SITE + '/favicon.svg', image: [SITE + '/og.jpg', SITE + '/img/lieu/facade-nuit-1600.webp', SITE + '/img/lieu/veranda-matin-1600.webp'], hasMenu: abs(l, 'menu') }) };
  const crumb = p && SITE ? [{ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Werandah', item: abs(l, '') }, { '@type': 'ListItem', position: 2, name: title.split('|')[0].trim(), item: abs(l) }] }] : [];
  const nav = [['menu', t.nav.carte], ['brunch', t.nav.brunch]].map(([q, n]) => `<a href="${to(q)}"${cur(q)}>${n}</a>`).join('') + `<a href="${to('')}#lieu">${t.nav.lieu}</a><a href="${to('contact')}"${cur('contact')}>${t.nav.contact}</a>`;
  const langs = LG.map((x) => `<a href="${up + path(x, p)}" lang="${x}" hreflang="${x}" aria-label="${L[x].nom}"${x === l ? ' aria-current="true"' : ''}>${x === 'fr' ? 'Fr' : 'En'}</a>`).join('');
  return `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#0b1110">
<meta name="format-detection" content="telephone=no">
${!TRY ? `<meta name="robots" content="index,follow,max-image-preview:large">\n<link rel="canonical" href="${abs(l)}">\n${LG.map((x) => `<link rel="alternate" hreflang="${x}" href="${abs(x)}">`).join('\n')}\n<link rel="alternate" hreflang="x-default" href="${abs('fr')}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="${p ? 'website' : 'restaurant.restaurant'}"><meta property="og:site_name" content="Werandah Marrakech"><meta property="og:locale" content="${l === 'fr' ? 'fr_FR' : 'en_GB'}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta name="twitter:card" content="summary_large_image">${SITE ? `<meta property="og:image" content="${SITE}/${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${abs(l)}">` : ''}
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}src/style.css">${head}
<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': [resto, ...crumb, ...ld.map((f) => f(id))] })}</script>
</head>
<body class="${cls}">
<a class="skip" href="#contenu">${t.nav.skip}</a>
<header class="top">
<a class="brand" href="${to('')}" aria-label="Werandah Marrakech, ${t.retour}">${mono}${word}</a>
<nav aria-label="${l === 'fr' ? 'Navigation principale' : 'Main navigation'}">${nav}</nav>
<div class="langs" role="group" aria-label="${t.nav.langue}">${langs}</div>
<a class="btn brass" href="${to('')}#reserver">${t.nav.resa}</a>
<button type="button" class="burger" aria-label="${t.nav.menu}" aria-haspopup="dialog"><i></i><i></i><i></i></button>
</header>
<dialog class="mnav" aria-label="${t.nav.menu}">${palms('hg', 'bd')}<button type="button" class="x" aria-label="${t.nav.ferme}">×</button><nav><a href="${to('')}"${cur('')}>${t.retour}</a>${nav}</nav><p>${INFO.rue}<br>Guéliz, Marrakech</p><p class="acts"><a class="btn brass" href="${wa(t.contact.bonjour + ' ')}" target="_blank" rel="noopener">${waI}WhatsApp</a><a class="btn line" href="tel:${INFO.tel}">${INFO.telAff}</a></p></dialog>
<main id="contenu">
${body(up, to)}
</main>
<footer>${palms('bd')}<div class="wrap"><a class="brand" href="${to('')}" aria-label="Werandah Marrakech, ${t.retour}">${mono}${word}</a><nav aria-label="${l === 'fr' ? 'Pied de page' : 'Footer'}">${nav}</nav><address>${INFO.rue}<br>Guéliz, 40000 Marrakech</address><p><a href="tel:${INFO.tel}">${INFO.telAff}</a><br><a href="mailto:${INFO.mail}">${INFO.mail}</a></p><p>${LG.map((x) => `<a href="${up + path(x, p)}" lang="${x}" hreflang="${x}">${L[x].nom}</a>`).join('<br>')}</p></div></footer>
<div class="dock"><a href="${to('menu')}">${t.nav.carte}</a><a href="tel:${INFO.tel}">${t.nav.appel}</a><a class="on" href="${to('')}#reserver">${t.nav.resa}</a></div>
<script type="module" src="${up}src/${script}"></script>
</body>
</html>
`;
}
// Formulaire partagé : réservation (accueil) et contact
function form(l, contact) {
  const t = L[l], r = t.resa, c = t.contact, data = { msg: contact ? c.bonjour : r.msg, l: r.l, lg: l, sujet: c.sujet, texte: c.msg, objet: c.objet };
  return `<form id="f" data-wa="${INFO.wa}" data-mail="${INFO.mail}" data-t="${esc(JSON.stringify(data))}"><h2>${contact ? c.fh : r.h}</h2><p>${contact ? c.fp : r.p}</p>
${contact ? `<fieldset class="chips"><legend>${c.sujet}</legend>${c.sujets.map((s, k) => `<label><input type="radio" name="sujet" value="${esc(s)}" data-table="${k < 2 ? 1 : ''}"${k ? '' : ' checked'}><span>${s}</span></label>`).join('')}</fieldset>` : ''}
<div class="tbl"><div class="row"><p><label for="f-date">${r.date}</label><input type="date" id="f-date" required></p><p><label for="f-heure">${r.heure}</label><input type="time" id="f-heure" step="900" value="12:30" required></p></div>
<div class="row"><div class="step"><label for="f-pers">${r.pers}</label><span><button type="button" data-d="-1" aria-label="${r.moins}">−</button><input type="number" id="f-pers" min="1" max="60" value="2" inputmode="numeric" required><button type="button" data-d="1" aria-label="${r.plus}">+</button></span></div><p><label for="f-occ">${r.occ}</label><select id="f-occ">${r.o.map((o, k) => `<option value="${k ? esc(o) : ''}">${o}</option>`).join('')}</select></p></div></div>
<p><label for="f-nom">${r.nom}</label><input id="f-nom" autocomplete="name" required></p><p><label for="f-note">${contact ? c.msg : r.note}</label><textarea id="f-note" rows="${contact ? 4 : 2}"></textarea></p>
<p class="send"><button class="btn brass big" type="submit">${waI}${r.envoi}</button>${contact ? `<button class="btn line big" type="submit" value="mail">${c.envoiM}</button>` : `<span class="or">${r.ou} <a href="tel:${INFO.tel}">${INFO.telAff}</a></span>`}</p></form>`;
}
const pick = (dir) => `<script>(()=>{const h=+new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Casablanca",hour:"2-digit",hourCycle:"h23"}).format(new Date()),i=document.getElementById("poster");i.src="${dir}img/scene-"+(h>=7&&h<18?"jour":"nuit")+(innerWidth<innerHeight*.85?"-m":"")+".webp"})()</script>`;

function home(l) {
  const t = L[l], i = LG.indexOf(l), alt = (n) => `${dish(n).d[2][i]}, Werandah Marrakech`;
  return shell(l, '', { title: t.titre, desc: t.desc, cls: 'home', script: 'main.js', ld: [() => ({ '@type': 'WebSite', name: 'Werandah Marrakech', inLanguage: l, ...(SITE && { url: SITE + '/' }) })],
    body: (up, to) => `<section class="stage" id="journee" data-texts="${esc(JSON.stringify({ live: t.live, lampes: t.lampes }))}">
<div class="sky"><img id="poster" class="poster" alt="" width="1600" height="1000" fetchpriority="high">${pick(up)}<noscript><img class="poster" src="${up}img/scene-jour.webp" alt="" width="1600" height="1000"></noscript><canvas aria-hidden="true"></canvas><div class="veil"></div></div>
<div class="chapters">
${t.ch.map((c, k) => `<article class="ch c${k}" id="m${k}">${k ? `<h2>${c.h}</h2>` : `<h1>${c.h}</h1>`}<p>${c.p}</p>${k === 0 ? `<p class="live" hidden></p>` : ''}${k === 0 || k === 6 ? `<p class="acts"><a class="btn brass" href="#reserver">${t.nav.resa}</a><a class="btn line" href="${to('menu')}">${t.nav.carte}</a></p>` : c.a ? `<p class="acts"><a class="btn line" href="${c.a[1] === '#brunch' ? to('brunch') : to('menu') + c.a[1]}">${c.a[0]}</a></p>` : k === 4 ? `<p class="lamps" role="status"></p>` : ''}</article>`).join('\n')}
</div>
<nav class="slats" aria-label="${t.nav.etapes}">${t.ch.map((c, k) => `<a href="#m${k}" data-k="${k}" aria-label="${c.k}"><i></i><span>${c.k}</span></a>`).join('')}<output class="clock" aria-hidden="true"></output></nav>
<p class="hint" aria-hidden="true">${t.defile}</p>
</section>
<section class="sig"><div class="wrap head"><h2>${t.sig.h}</h2><p>${t.sig.p}</p></div>
<div class="plates">${SIGNATURES.map((n) => { const { d, c } = dish(n); return `<a class="plate" href="${n === 6 ? to('brunch') : to('menu') + '#' + c.id}"><img src="${up}img/plats/${n}.webp" alt="${esc(alt(n))}" loading="lazy" width="720" height="540"><h3>${n === 6 ? ['Brunch Beldi', 'Beldi brunch'][i] : d[2][i]}</h3>${priced(d, t)}</a>`; }).join('')}</div>
<p class="wrap"><a class="btn brass" href="${to('menu')}">${t.sig.a}</a></p></section>
<section class="envie" data-map="${esc(JSON.stringify(ENVIES.map((r) => r.map((n) => { const { d } = dish(n); return { n, t: d[2][i], p: d[1], x: d[3] ? d[3][i] : '' }; }))))}">${palms('bg')}<div class="wrap duo"><div><h2>${t.envie.h}</h2><p class="phrase"><label for="env-m">${t.envie.a}</label> <select id="env-m">${t.envie.m.map((m, k) => `<option value="${k}">${m}</option>`).join('')}</select><label for="env-g">, ${t.envie.b}</label> <select id="env-g">${t.envie.g.map((m, k) => `<option value="${k}">${m}</option>`).join('')}</select></p>
<div class="res" aria-live="polite"><h3></h3><p class="x"></p><p class="px"></p></div><a class="btn brass" id="env-r" href="#reserver">${t.envie.r}</a></div><div class="disc"><img alt="" src="${up}img/plats/${ENVIES[0][0]}.webp" width="720" height="540" loading="lazy"></div></div></section>
<section class="lieu" id="lieu">${palms('hd')}<div class="wrap head"><h2>${t.lieu.h}</h2><p>${t.lieu.p}</p></div>
<div class="split" style="--x:50%"><img src="${up}img/lieu/veranda-nuit-1600.webp" srcset="${up}img/lieu/veranda-nuit-800.webp 800w, ${up}img/lieu/veranda-nuit-1600.webp 1600w" sizes="(max-width:800px) 160vw, 100vw" alt="${l === 'fr' ? 'La salle de Werandah le soir, lampes en cannage allumées' : 'Werandah dining room in the evening, cane lamps lit'}" loading="lazy" width="1600" height="1093"><div class="cut"><img src="${up}img/lieu/veranda-matin-1600.webp" srcset="${up}img/lieu/veranda-matin-800.webp 800w, ${up}img/lieu/veranda-matin-1600.webp 1600w" sizes="(max-width:800px) 160vw, 100vw" alt="${l === 'fr' ? 'La véranda de Werandah en journée, fauteuils en velours vert sous la pergola' : 'Werandah veranda in daylight, green velvet chairs under the pergola'}" loading="lazy" width="1600" height="1200"></div><span class="tag a">${t.lieu.jour}</span><span class="tag b">${t.lieu.soir}</span><input type="range" min="0" max="100" value="50" aria-label="${t.lieu.jour} / ${t.lieu.soir}"><b class="bar" aria-hidden="true"></b></div>
<div class="wrap trio">${['petit-dejeuner', 'service', 'facade-nuit'].map((n, k) => `<figure><img src="${up}img/lieu/${n}-800.webp" alt="${esc(t.lieu.c[k])}, Werandah" loading="lazy" width="800" height="${k ? 600 : 1199}"><figcaption>${t.lieu.c[k]}</figcaption></figure>`).join('')}</div></section>
<section class="avis"><div class="wrap"><h2>${t.avis.h}</h2><div class="quotes">${AVIS.map(([q, n, a]) => `<blockquote lang="${a}"><p>${a === 'fr' ? '« ' + q + ' »' : '“' + q + '”'}</p><cite>${n}</cite></blockquote>`).join('')}</div><a class="btn dark" href="${INFO.maps}" target="_blank" rel="noopener">${t.avis.a}</a></div></section>
<section class="resa" id="reserver"><div class="wrap duo">${form(l, false)}
<aside class="ticket"><h3>${t.resa.apercu}</h3><p id="f-view"></p></aside></div></section>
<section class="acces" id="acces"><img src="${up}img/lieu/facade-nuit-1600.webp" srcset="${up}img/lieu/facade-nuit-800.webp 800w, ${up}img/lieu/facade-nuit-1600.webp 1600w" sizes="(max-width:800px) 170vw, 100vw" alt="${esc(t.contact.alt)}" loading="lazy" width="1600" height="1200"><div class="wrap"><h2>${t.acces.h}</h2><address class="adr">${INFO.rue}<br>Guéliz, 40000 Marrakech</address><p>${t.acces.p}</p><p class="acts"><a class="btn brass" href="${INFO.maps}" target="_blank" rel="noopener">${t.acces.a}</a><a class="btn line" href="${to('contact')}">${t.acces.b}</a></p></div></section>` });
}
function carte(l) {
  const t = L[l], i = LG.indexOf(l), F = ['', 'm', 'v', 'k', 'p'];
  const ld = (id) => ({ '@type': 'Menu', name: t.carte.h, inLanguage: l, provider: { '@id': id }, hasMenuSection: MENU.map((c) => ({ '@type': 'MenuSection', name: c.t[i], hasMenuItem: c.i.map((d) => ({ '@type': 'MenuItem', name: d[2][i], ...(d[3] && { description: d[3][i] }), ...(d[1] != null && { offers: { '@type': 'Offer', price: d[1], priceCurrency: 'MAD' } }) })) })) });
  return shell(l, 'menu', { title: t.carte.t, desc: t.carte.d, cls: 'carte', script: 'menu.js', ld: [ld], body: (up) => `<div class="wrap chead">${palms('hd', 'bd')}<h1>${t.carte.h}</h1><p>${t.carte.p}</p>
<div class="filters" role="group">${t.carte.f.map((f, k) => `<button type="button" data-f="${F[k]}" aria-pressed="${!k}">${f}</button>`).join('')}</div><p class="count" role="status" data-n="${esc(t.carte.n)}">${t.carte.n.replace('{n}', all.length)}</p><p class="vnote" hidden>${t.carte.v}</p></div>
<nav class="cats" aria-label="${t.carte.cat}">${MENU.map((c) => `<a href="#${c.id}">${c.t[i]}</a>`).join('')}</nav>
<div class="wrap">${MENU.map((c) => `<section class="cat" id="${c.id}"><header><h2>${c.t[i]}</h2>${c.n ? `<p>${c.n[i]}</p>` : ''}</header><ul class="${c.i.some((d) => d[0]) ? 'pic' : 'txt'}">${c.i.map((d) => `<li data-t="${d[4]}${d[1] != null && d[1] < 80 ? 'p' : ''}">${d[0] ? `<button type="button" class="ph" data-src="${up}img/plats/${d[0]}.webp" aria-label="${t.carte.zoom} : ${esc(d[2][i])}"><img src="${up}img/plats/${d[0]}-s.webp" alt="${esc(d[2][i])}" loading="lazy" width="300" height="225"></button>` : ''}<div><h3>${d[2][i]}</h3>${d[3] ? `<p>${d[3][i]}</p>` : ''}</div>${priced(d, t)}</li>`).join('')}</ul></section>`).join('\n')}<p class="none" hidden>${t.carte.vide}</p></div>
<dialog id="zoom"><img alt=""><p></p><button type="button" class="btn brass">${t.carte.ferme}</button></dialog>` });
}
function brunch(l) {
  const t = L[l], b = t.brunch, i = LG.indexOf(l), list = (id, im) => MENU.find((c) => c.id === id).i.map((d) => `<li><img src="UP/img/plats/${d[0]}.webp" alt="${esc(im.replace('{n}', d[2][i]))}" loading="lazy" width="720" height="540"><div><h3>${d[2][i]}</h3>${priced(d, t)}<p>${d[3][i]}</p></div></li>`).join('');
  return shell(l, 'brunch', { title: b.t, desc: b.d, cls: 'carte bru', script: 'menu.js', ld: [() => faqLd(b.q)], body: (up, to) => `<div class="wrap chead">${palms('hd', 'bd')}<h1>${b.h}</h1><p>${b.p}</p><p class="acts"><a class="btn brass" href="${to('')}#reserver">${b.r}</a><a class="btn line" href="${INFO.maps}" target="_blank" rel="noopener">${t.acces.a}</a></p></div>
<section class="wrap forms"><h2>${b.h2a}</h2><ul class="big4">${list('brunch', b.img).replaceAll('UP/', up)}</ul><h2>${b.h2b}</h2><ul class="big4 three">${list('petits-dejeuners', b.imgp).replaceAll('UP/', up)}</ul><p><a class="btn dark" href="${to('menu')}#omelettes">${b.plus}</a></p></section>
<section class="faq">${palms('hd')}<div class="wrap"><h2>${b.qh}</h2><div>${faq(b.q)}</div></div></section>` });
}
function contact(l) {
  const t = L[l], c = t.contact;
  return shell(l, 'contact', { title: c.t, desc: c.d, cls: 'carte con', script: 'contact.js', ld: [(id) => ({ '@type': 'ContactPage', name: c.h, about: { '@id': id } }), () => faqLd(c.q)], body: (up) => `<div class="wrap chead">${palms('hd', 'bd')}<h1>${c.h}</h1><p>${c.p}</p>
<ul class="ways"><li><a href="${wa(c.bonjour + ' ')}" target="_blank" rel="noopener"><b>${c.wa}</b><span>${c.waT}</span></a></li><li><a href="tel:${INFO.tel}"><b>${c.tel}</b><span>${INFO.telAff}</span></a></li><li><a href="mailto:${INFO.mail}"><b>${c.mail}</b><span>${c.waT}</span></a></li><li><a href="${INFO.maps}" target="_blank" rel="noopener"><b>${t.acces.a}</b><span>${INFO.rue}</span></a></li></ul></div>
<section class="resa" id="message"><div class="wrap duo">${form(l, true)}<aside class="ticket"><h3>${t.resa.apercu}</h3><p id="f-view"></p></aside></div></section>
<section class="trouver"><div class="wrap duo"><div class="map"><img src="${up}img/lieu/facade-nuit-800.webp" alt="${esc(c.alt)}" loading="lazy" width="800" height="600"><button type="button" class="btn brass" data-map="${esc(EMBED)}">${c.carteB}</button></div><div><h2>${c.lieuH}</h2><p>${c.lieuP}</p><dl><dt>${c.adr}</dt><dd><address>${INFO.rue}<br>Guéliz, 40000 Marrakech</address></dd><dt>${c.heures}</dt><dd>${c.heuresP}</dd><dt>${c.tel}</dt><dd><a href="tel:${INFO.tel}">${INFO.telAff}</a></dd><dt>${c.mail}</dt><dd><a href="mailto:${INFO.mail}">${INFO.mail.replace('@', '@<wbr>')}</a></dd></dl><p class="acts"><a class="btn dark" href="${INFO.maps}" target="_blank" rel="noopener">${t.acces.a}</a></p><p class="small">${c.carteN}</p></div></div></section>
<section class="faq">${palms('hd')}<div class="wrap"><h2>${c.qh}</h2><div>${faq(c.q)}</div></div></section>` });
}
const w = (f, s) => { fs.mkdirSync(f.split('/').slice(0, -1).join('/') || '.', { recursive: true }); fs.writeFileSync(f, s); };
for (const l of LG) for (const [p, f] of [['', home], ['menu', carte], ['brunch', brunch], ['contact', contact]]) w(path(l, p) + 'index.html', f(l));
w('404.html', shell('fr', '', { title: 'Page introuvable | Werandah Marrakech', desc: L.fr.desc, cls: 'carte', script: 'menu.js', body: (up) => `<div class="wrap chead">${palms('hd', 'bd')}<h1>${L.fr.p404[0]}</h1><p class="acts"><a class="btn brass" href="${up}">${L.fr.p404[1]}</a></p></div>` }).replace(/<link rel="canonical"[^>]*>\n|<link rel="alternate"[^>]*>\n?/g, '').replace(/content="index,follow[^"]*"/, 'content="noindex"'));
w('public/robots.txt', !TRY ? `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
const day = new Date().toISOString().slice(0, 10);
if (!TRY) w('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${LG.flatMap((l) => PAGES.map((p) => `<url><loc>${SITE}/${path(l, p)}</loc><lastmod>${day}</lastmod>${LG.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${SITE}/${path(x, p)}"/>`).join('')}</url>`)).join('\n')}\n</urlset>\n`); else fs.rmSync('public/sitemap.xml', { force: true });
console.log('Pages générées', SITE ? `pour ${SITE}` : '', TRY ? '(version d’essai, non indexée)' : '');
