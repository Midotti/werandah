import * as THREE from 'three';

// Toutes les matières sont peintes en canvas : aucune image à télécharger pour la 3D.
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, { srgb = true, rx = 1, ry = 1, aniso = 8 } = {}) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

export function herringbone(size = 2048) {
  const [c, g] = cv(size), r = rng(7), N = 16, u = size / N;
  const tones = ['#8f6d4d', '#7a593d', '#a5835f', '#694c36', '#87694f', '#b2936f', '#5f4838', '#977654'];
  const plank = (x, y, w, h) => {
    const base = tones[(r() * tones.length) | 0], horiz = w > h, len = Math.max(w, h), thick = Math.min(w, h), lines = [];
    for (let i = 0; i < 46; i++) lines.push([r() * thick, r() * len, len * (.1 + r() * .6), .5 + r() * 2.4, r() < .55 ? `rgba(58,38,24,${.05 + r() * .2})` : `rgba(240,225,203,${.05 + r() * .22})`]);
    for (const ox of [0, -size]) for (const oy of [0, -size]) {
      const X = x + ox, Y = y + oy; if (X + w < 0 || Y + h < 0 || X > size || Y > size) continue;
      g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.fillStyle = base; g.fillRect(X, Y, w, h);
      for (const [o, s, l, t, col] of lines) { g.fillStyle = col; horiz ? g.fillRect(X + s, Y + o, l, t) : g.fillRect(X + o, Y + s, t, l); }
      g.strokeStyle = 'rgba(35,22,14,.75)'; g.lineWidth = 3; g.strokeRect(X, Y, w, h); g.restore();
    }
  };
  for (let a = 0; a < N; a++) for (let k = 0; k < 2; k++) { plank(((a + k * 8) % N) * u, a * u, 4 * u, u); plank(a * u, ((a + 1 + k * 8) % N) * u, u, 4 * u); }
  return tex(c, { aniso: 16 });
}

export function cane() {
  const S = 128, [c, g] = cv(S); g.lineCap = 'butt';
  const line = (x1, y1, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  for (const [o, w] of [[1, 'rgba(120,84,44,.95)'], [0, '#e7cb98']]) {
    const t = o ? 13 : 9;
    line(0, 0, S, S, t, w); line(S, 0, 0, S, t, w);
    for (const p of [54, 74]) { line(p, 0, p, S, t, w); line(0, p, S, p, t, w); }
    line(-S / 2, S / 2, S / 2, S * 1.5, t, w); line(S / 2, -S / 2, S * 1.5, S / 2, t, w);
  }
  return tex(c, { rx: 44, ry: 4 });
}

export function weave(base, dark, light, rep = 6) {
  const S = 256, [c, g] = cv(S), r = rng(3); g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < S; i += 2) { g.globalAlpha = .06 + r() * .2; g.fillStyle = r() < .5 ? dark : light; g.fillRect(i, 0, 1, S); g.fillStyle = r() < .5 ? dark : light; g.fillRect(0, i, S, 1); }
  return tex(c, { rx: rep, ry: 1 });
}

export function marble() {
  const S = 1024, [c, g] = cv(S), r = rng(21); g.fillStyle = '#0c1012'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, R = 60 + r() * 240, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${40 + r() * 20},${50 + r() * 20},${54 + r() * 20},.16)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
  for (let i = 0; i < 24; i++) { let x = r() * S, y = r() * S, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 40; k++) { a += (r() - .5) * .75; x += Math.cos(a) * 20; y += Math.sin(a) * 20; g.lineTo(x, y); } g.strokeStyle = `rgba(226,214,190,${.12 + r() * .42})`; g.lineWidth = .6 + r() * 2; g.stroke(); }
  return tex(c);
}

export function noiseBump(S = 256, rep = 4, amp = 70) {
  const [c, g] = cv(S), r = rng(11), im = g.createImageData(S, S);
  for (let i = 0; i < S * S; i++) { const v = 128 + (r() - .5) * amp; im.data.set([v, v, v, 255], i * 4); }
  g.putImageData(im, 0, 0); return tex(c, { srgb: false, rx: rep, ry: rep });
}

export function palmRelief() { // colonnes : papier peint gris à palmes
  const S = 512, [c, g] = cv(S), r = rng(5); g.fillStyle = '#b9aea6'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { const x = r() * S, y = r() * S, a = r() * 6.28; for (const ox of [0, S, -S]) for (const oy of [0, S, -S]) { g.save(); g.translate(x + ox, y + oy); g.rotate(a); for (let k = -9; k <= 9; k++) { g.save(); g.rotate(k * .13); g.strokeStyle = k % 2 ? 'rgba(240,234,228,.55)' : 'rgba(112,100,94,.4)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(26, k * .8, 60 - Math.abs(k) * 2, k * 2); g.stroke(); g.restore(); } g.restore(); } }
  return tex(c, { rx: 1, ry: 5 });
}

export function baghrir() {
  const S = 512, [c, g] = cv(S), r = rng(9); g.fillStyle = '#e9b968'; g.fillRect(0, 0, S, S);
  const gr = g.createRadialGradient(256, 256, 60, 256, 256, 256); gr.addColorStop(0, 'rgba(250,216,146,.9)'); gr.addColorStop(1, 'rgba(196,128,52,.75)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1500; i++) { const x = r() * S, y = r() * S, R = 1.4 + r() * 4.6; g.fillStyle = `rgba(146,84,28,${.35 + r() * .4})`; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.fillStyle = 'rgba(255,232,178,.55)'; g.beginPath(); g.arc(x + R * .5, y + R * .5, R * .5, 0, 7); g.fill(); }
  return tex(c);
}

export function latte() {
  const S = 256, [c, g] = cv(S); const gr = g.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, '#c98d55'); gr.addColorStop(1, '#7a4522'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.fillStyle = '#fbeeda'; for (let k = 0; k < 5; k++) { const y = 66 + k * 24, w = 24 + k * 10; g.beginPath(); g.moveTo(128, y + 26); g.quadraticCurveTo(128 - w, y + 8, 128 - w, y - 6); g.quadraticCurveTo(128 - w * .5, y + 2, 128, y + 14); g.quadraticCurveTo(128 + w * .5, y + 2, 128 + w, y - 6); g.quadraticCurveTo(128 + w, y + 8, 128, y + 26); g.fill(); } g.fillRect(126, 60, 4, 150);
  return tex(c);
}

export function tajineGlaze() {
  const W = 1024, H = 512, [c, g] = cv(W, H); g.fillStyle = '#a94a22'; g.fillRect(0, 0, W, H);
  const r = rng(4); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '70,24,8' : '226,128,74'},${r() * .1})`; g.fillRect(r() * W, r() * H, 20 + r() * 70, 1 + r() * 3); }
  const band = (y, h, col) => { g.fillStyle = col; g.fillRect(0, y, W, h); }; const ink = '#3d1608', cream = '#efc98d';
  band(300, 5, ink); band(410, 5, ink); band(286, 3, cream); band(424, 3, cream);
  const n = 16; for (let i = 0; i < n; i++) { const x = (i + .5) * W / n, y = 357, s = 27; g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - 42); g.lineTo(x + s, y); g.lineTo(x, y + 42); g.closePath(); g.stroke(); g.fillStyle = cream; g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x, y - 18); g.lineTo(x + 11, y); g.lineTo(x, y + 18); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(x + W / n / 2, y - 30, 5, 0, 7); g.arc(x + W / n / 2, y + 30, 5, 0, 7); g.fill(); }
  return tex(c);
}

export function glow(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') { const [c, g] = cv(128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return tex(c); }

// L'avenue Mohammed V : façades ocre, orangers, palmiers. Même dessin de jour et de nuit.
export function avenue(night, W = 4096, H = 1024) {
  const [c, g] = cv(W, H), r = rng(42), ground = H * .74;
  const sky = g.createLinearGradient(0, 0, 0, ground);
  (night ? [[0, '#060b1c'], [.6, '#131c3d'], [1, '#33305a']] : [[0, '#7fbfe6'], [.65, '#c8e4ef'], [1, '#f7ead2']]).forEach(([o, k]) => sky.addColorStop(o, k)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (night) for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,255,255,${r() * .7})`; g.fillRect(r() * W, r() * H * .4, 2, 2); }
  const pal = night ? ['#3d2433', '#472a37', '#33202f', '#4c2d35'] : ['#e59067', '#d97c5b', '#eba77d', '#cf6d52'], q = rng(8);
  let x = -60; while (x < W) {
    const w = 330 + q() * 300, h = 330 + q() * 210, y = ground - h; g.fillStyle = pal[(q() * 4) | 0]; g.fillRect(x, y, w, h);
    g.fillStyle = night ? 'rgba(0,0,0,.3)' : 'rgba(120,40,30,.35)'; g.fillRect(x, y, w, 12); g.fillRect(x + w - 14, y, 14, h); g.fillStyle = night ? 'rgba(255,190,130,.08)' : 'rgba(255,236,208,.5)'; g.fillRect(x, y + 14, w, 7);
    const cols = Math.floor(w / 78), rows = Math.floor((h - 120) / 82);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const wx = x + 22 + i * (w - 24) / cols, wy = y + 38 + j * 82, lit = q() < .42; g.fillStyle = night ? 'rgba(0,0,0,.35)' : 'rgba(255,226,190,.7)'; g.fillRect(wx - 5, wy - 5, 50, 58);
      g.fillStyle = night ? (lit ? ['#ffcf7d', '#ffb558', '#ffe0a8'][(q() * 3) | 0] : '#17182b') : '#5d6f78'; g.fillRect(wx, wy, 40, 48); if (!night) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(wx, wy, 40, 15); } g.fillStyle = night ? '#1b1220' : '#7d4836'; g.fillRect(wx + 18, wy, 4, 48);
    }
    g.fillStyle = night ? '#2a1c22' : '#54463f'; g.fillRect(x + 14, ground - 76, w - 34, 76); if (night) for (let k = 0; k < w - 90; k += 74) if (q() < .5) { g.fillStyle = ['#e79a4a', '#d9813c', '#f0b566'][(q() * 3) | 0]; g.fillRect(x + 30 + k, ground - 62, 52, 44); } for (let k = 0; k < w - 50; k += 74) { g.fillStyle = night ? '#6b3a2c' : '#89604b'; g.fillRect(x + 18 + k, ground - 64, 8, 64); } g.fillStyle = night ? '#0e3b30' : ['#1d5f4c', '#a94c38', '#c9a05a'][(q() * 3) | 0]; g.fillRect(x + 8, ground - 96, w - 24, 26); x += w + (q() < .3 ? 60 : 4);
  }
  g.fillStyle = night ? '#1a1826' : '#bcae9d'; g.fillRect(0, ground, W, H - ground); g.fillStyle = night ? '#25222f' : '#d7c4ad'; g.fillRect(0, ground, W, 26); g.fillStyle = night ? '#0f0f1a' : '#83817f'; g.fillRect(0, ground + 60, W, 110);
  const palm = (px, s) => { g.strokeStyle = night ? '#1c1618' : '#8d6b4c'; g.lineWidth = 20 * s; g.beginPath(); g.moveTo(px, ground + 10); g.quadraticCurveTo(px + 10 * s, ground - 230 * s, px - 4 * s, ground - 400 * s); g.stroke(); for (let k = 0; k < 17; k++) { const a = -Math.PI * (.02 + k / 16 * .96) + (r() - .5) * .1, L = (125 + r() * 45) * s, tx = px + Math.cos(a) * L, ty = ground - 400 * s + Math.sin(a) * L * .6 + 52 * s; g.strokeStyle = night ? ['#122a22', '#0f221f'][k % 2] : ['#3f8a48', '#2f7440', '#5fa04f'][k % 3]; g.lineWidth = 10 * s; g.beginPath(); g.moveTo(px, ground - 400 * s); g.quadraticCurveTo(px + Math.cos(a) * L * .6, ground - 400 * s + Math.sin(a) * L - 24 * s, tx, ty); g.stroke(); } };
  const orange = (px, s) => { g.fillStyle = night ? '#191317' : '#6f4e37'; g.fillRect(px - 8 * s, ground - 100 * s, 16 * s, 120 * s); for (let k = 0; k < 620; k++) { const a = r() * 6.28, R = Math.sqrt(r()) * 74 * s, cx = px + Math.cos(a) * R * 1.1, cy = ground - 150 * s + Math.sin(a) * R * .72, up = (ground - 150 * s - cy) / (56 * s) + (r() - .5) * .7; g.fillStyle = night ? (up > .3 ? '#1f4632' : up > -.2 ? '#143024' : '#0c1c18') : (up > .55 ? '#9ac257' : up > .1 ? '#6a9f41' : up > -.4 ? '#3f7434' : '#254d29'); g.beginPath(); g.ellipse(cx, cy, (5 + r() * 9) * s, (3 + r() * 5) * s, r() * 3, 0, 7); g.fill(); } if (!night) for (let k = 0; k < 9; k++) { g.fillStyle = '#f28a1e'; g.beginPath(); g.arc(px + (r() - .5) * 130 * s, ground - 150 * s + (r() - .5) * 90 * s, 5.5 * s, 0, 7); g.fill(); } };
  for (let i = 0; i < 9; i++) palm(150 + i * 470 + r() * 120, .85 + r() * .45); for (let i = 0; i < 19; i++) orange(60 + i * 218 + r() * 50, .9 + r() * .35);
  for (let i = 0; i < 8; i++) { const px = 200 + i * 540; g.fillStyle = night ? '#0b0b10' : '#2a2a2a'; g.fillRect(px, ground - 270, 7, 290); g.fillStyle = '#c79a4b'; g.fillRect(px - 3, ground - 120, 13, 10); const gl = g.createRadialGradient(px + 3, ground - 285, 2, px + 3, ground - 285, night ? 95 : 16); gl.addColorStop(0, night ? 'rgba(255,228,170,1)' : '#fff6e0'); gl.addColorStop(.16, night ? 'rgba(255,196,110,.7)' : '#ffe9bd'); gl.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gl; g.fillRect(px - 100, ground - 390, 210, 210); }
  for (let i = 0; i < 9; i++) { const px = r() * W, col = i % 2 ? '#dcae45' : '#e9e6df', y = ground + 66; g.fillStyle = night ? '#2c2835' : col; g.beginPath(); g.roundRect(px, y, 180, 42, 14); g.fill(); g.beginPath(); g.roundRect(px + 34, y - 30, 104, 44, 16); g.fill(); g.fillStyle = night ? '#0d0d18' : '#3e4d55'; g.beginPath(); g.roundRect(px + 44, y - 23, 84, 25, 8); g.fill(); g.fillStyle = '#17171b'; for (const o of [40, 140]) { g.beginPath(); g.arc(px + o, y + 42, 15, 0, 7); g.fill(); } if (night) { g.fillStyle = '#ffe6ab'; g.fillRect(px + 172, y + 12, 9, 10); g.fillStyle = '#ff4a35'; g.fillRect(px - 1, y + 12, 7, 10); } }
  const t = tex(c, { aniso: 4 }); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
