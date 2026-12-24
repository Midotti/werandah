import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import * as T from './textures.js';
import { MONO, WORD } from '../logo.js';

const V2 = (a) => a.map(([x, y]) => new THREE.Vector2(x, y));
export const lathe = (pts, seg = 48) => new THREE.LatheGeometry(V2(pts), seg);
const std = (o) => new THREE.MeshStandardMaterial(o);
export const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; return o; };
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function materials() {
  const bump = T.noiseBump();
  const velvet = (color, sheen) => new THREE.MeshPhysicalMaterial({ color, roughness: .82, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: .38, bumpMap: bump, bumpScale: .5, side: THREE.DoubleSide });
  return {
    velvet: velvet('#0f4a3d', '#5fb597'), velvetDark: velvet('#08332b', '#3f8f76'),
    black: std({ color: '#141617', roughness: .5, metalness: .35 }), brass: std({ color: '#d2a052', roughness: .24, metalness: 1 }),
    marble: new THREE.MeshPhysicalMaterial({ map: T.marble(), roughness: .24, metalness: 0, specularIntensity: .7, clearcoat: .35, clearcoatRoughness: .16 }),
    celadon: std({ color: '#5f8a80', roughness: .32 }), white: std({ color: '#f3efe6', roughness: .28 }), emerald: std({ color: '#0d6a37', roughness: .16 }),
    terracotta: std({ color: '#b75a30', roughness: .7 }), pot: std({ color: '#121414', roughness: .38 }), wood: std({ color: '#a8773f', roughness: .6 }),
    leaf: std({ color: '#4c9a43', roughness: .52, side: THREE.DoubleSide }), cactus: std({ color: '#5fa86b', roughness: .6 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .04, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide }),
  };
}

export function chairGeo({ rx = .25, rz = .25, top = .9, end = .47, cut = .2, A = 1.8, flare = .2, th = .045 } = {}) {
  const nu = 44, nv = 10, P = (a, v, inner) => {
    const s = Math.abs(a) / A, h1 = top - (top - end) * smooth(.38, 1, s), h0 = .42 + cut * (1 - smooth(.1, .46, s)), h = h0 + (h1 - h0) * v, k = (h - .42) * flare - (inner ? th : 0);
    return [Math.sin(a) * (rx + k), h, -Math.cos(a) * (rz + k * 1.15)];
  };
  const grid = (inner) => { const pos = [], uv = [], idx = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pos.push(...P(-A + 2 * A * i / nu, j / nv, inner)); uv.push(i / nu * 3, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; inner ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const rim = []; for (const v of [0, 1]) for (let i = 0; i <= nu; i++) rim.push([v, -A + 2 * A * i / nu]);
  const loop = []; for (let i = 0; i <= nu; i++) loop.push([-A + 2 * A * i / nu, 1]); for (let j = nv - 1; j > 0; j--) loop.push([A, j / nv]); for (let i = nu; i >= 0; i--) loop.push([-A + 2 * A * i / nu, 0]); for (let j = 1; j < nv; j++) loop.push([-A, j / nv]);
  const pts = loop.map(([a, v]) => { const o = P(a, v, false), n = P(a, v, true); return new THREE.Vector3((o[0] + n[0]) / 2, (o[1] + n[1]) / 2, (o[2] + n[2]) / 2); });
  const piping = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 180, th * .56, 8, true);
  return mergeGeometries([grid(false), grid(true), piping].map((g) => { const n = g.toNonIndexed(); return n; }));
}
export const seatGeo = (sx = 1, sz = 1) => { const g = lathe([[0, .37], [.21, .37], [.238, .385], [.246, .41], [.246, .455], [.235, .48], [.2, .492], [.1, .498], [0, .5]], 40); g.scale(sx, 1, sz); return g; };
export const legsGeo = (sx = .16, sz = .15, h = .38) => mergeGeometries([[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => { const g = new THREE.CylinderGeometry(.019, .011, h + .02, 10); g.rotateX(-z * .16); g.rotateZ(x * .14); g.translate(x * (sx + .02), h / 2, z * (sz + .02)); return g; }));

export function table(M, r = .42) {
  const g = new THREE.Group(); const top = mesh(new THREE.CylinderGeometry(r, r, .022, 72), M.marble, 0, .74, 0); g.add(top);
  g.add(mesh(lathe([[r - .004, .722], [r + .012, .724], [r + .015, .74], [r + .012, .755], [r - .004, .757], [r - .012, .7525]], 72), M.brass));
  g.add(mesh(lathe([[.05, .04], [.05, .1], [.026, .13], [.024, .3], [.036, .33], [.024, .36], [.024, .62], [.04, .66], [.028, .69], [.12, .722]], 24), M.black));
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .78, c = Math.cos(a), s = Math.sin(a); g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.03, .11], [.12, .12], [.2, .055], [.26, .02], [.29, .03]].map(([d, y]) => new THREE.Vector3(c * d, y, s * d))), 16, .017, 8), M.black)); }
  return g;
}

export function lampParts() {
  const cyl = (r, h, y) => { const g = new THREE.CylinderGeometry(r, r, h, 64, 1, true); g.translate(0, y, 0); return g; };
  const ring = (r, y) => { const g = new THREE.TorusGeometry(r, .0045, 6, 64); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; };
  return {
    cane: mergeGeometries([cyl(.235, .115, .095), cyl(.235, .125, -.115)]), green: cyl(.3, .15, .005), linen: cyl(.268, .13, -.005),
    trims: mergeGeometries([ring(.235, .152), ring(.3, .08), ring(.3, -.07), ring(.235, -.177), ring(.235, .038)]),
    bulb: lathe([[0, -.075], [.02, -.07], [.036, -.045], [.036, -.02], [.02, .015], [.014, .035]], 20), sock: new THREE.CylinderGeometry(.017, .02, .06, 16).translate(0, .06, 0),
    canopy: new THREE.CylinderGeometry(.055, .055, .025, 24),
  };
}

export function frondGeo(L = 1, n = 26, droop = .75) {
  const pos = [], nor = []; const P = (t) => [0, Math.sin(t * 1.5) * .62 * L - t * t * t * droop * L * .55, t * L * .82];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let i = 0; i < 20; i++) { const a = P(i / 20), b = P((i + 1) / 20), w = .008 * (1 - i / 24); tri([a[0] - w, a[1], a[2]], [a[0] + w, a[1], a[2]], [b[0], b[1], b[2]]); }
  for (let i = 3; i < n; i++) { const t = i / n, p = P(t), q = P(Math.min(1, t + .035)), len = L * .36 * Math.sin(Math.PI * Math.min(1, t * .82 + .16)) + .03; for (const s of [-1, 1]) { const tip = [s * len * .82, p[1] - len * .32, p[2] + len * .52], mid = [s * len * .42, (p[1] + tip[1]) / 2 + len * .13, (p[2] + tip[2]) / 2 + .012 * L]; tri(p, mid, q); tri(p, tip, mid); tri(q, mid, tip); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
export function plant(M, { h = .55, L = 1, n = 13, seed = 1, pot = 'pot', potR = .2 } = {}) {
  const g = new THREE.Group(), r = T.rng(seed); g.add(mesh(lathe([[0, 0], [potR * .72, 0], [potR * .8, .03], [potR, h * .9], [potR * 1.08, h * .93], [potR * 1.08, h], [potR * .92, h], [potR * .9, h * .9], [0, h * .88]], 40), M[pot]));
  const geo = frondGeo(L), fr = new THREE.InstancedMesh(geo, M.leaf, n), m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const s = .68 + r() * .45; e.set(-.5 * r() - .12 * (i % 3), i * 2.4 + r() * .5, 0, 'YXZ'); m.compose(new THREE.Vector3(0, h * .85, 0), q.setFromEuler(e), new THREE.Vector3(s, s, s)); fr.setMatrixAt(i, m); fr.setColorAt(i, c.setHSL(.29 + r() * .06, .42 + r() * .2, .32 + r() * .2)); }
  fr.castShadow = true; g.add(fr); return g;
}

// ——— La table du brunch ———
function croissant() {
  const nu = 90, nv = 20, pos = [], col = [], idx = [], c = new THREE.Color(), a1 = new THREE.Color('#f0b45c'), a2 = new THREE.Color('#9a4c14');
  for (let i = 0; i <= nu; i++) { const t = i / nu * 2 - 1, a = t * 1.45, seg = (Math.abs(t) * 4.2) % 1, r = .031 * Math.pow(Math.cos(t * 1.5), .62) * (1 + .2 * (1 - seg)) + .002; for (let j = 0; j <= nv; j++) { const b = j / nv * 6.283, R = .056 + Math.cos(b) * r; pos.push(Math.sin(a) * R, Math.max(0, .024 + Math.sin(b) * r * .92), Math.cos(a) * R - .03); c.copy(a1).lerp(a2, Math.min(1, seg * .75 + (Math.sin(b) > 0 ? .12 : .42))); col.push(c.r, c.g, c.b); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const plateGeo = (r) => lathe([[0, .004], [r * .6, .004], [r * .72, .008], [r, .02], [r * 1.005, .023], [r * .98, .025], [r * .72, .0135], [r * .62, .0095], [0, .0095]], 64);
const bowlGeo = (r) => lathe([[0, 0], [r * .5, 0], [r * .85, r * .35], [r, r * .8], [r * .95, r * .82], [r * .8, r * .42], [r * .45, r * .12], [0, r * .1]], 40);

export function cup(M) {
  const g = new THREE.Group(); g.add(mesh(plateGeo(.075), M.white)); g.add(mesh(lathe([[0, .012], [.024, .012], [.027, .02], [.041, .05], [.045, .078], [.042, .079], [.038, .052], [.022, .024], [0, .022]], 40), M.white));
  const h = mesh(new THREE.TorusGeometry(.017, .0045, 10, 24), M.white, .055, .05, 0); g.add(h); const top = mesh(new THREE.CircleGeometry(.0415, 40), std({ map: T.latte(), roughness: .45 }), 0, .072, 0, false); top.rotation.x = -Math.PI / 2; top.rotation.z = .6; g.add(top);
  const spoon = mesh(new THREE.CapsuleGeometry(.0035, .075, 4, 8), M.brass, -.05, .026, .03); spoon.rotation.set(Math.PI / 2, 0, .5); g.add(spoon); return g;
}
export function juice(M, color = '#f07c00', slice = '#ff9d1f') {
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(.031, .025, .115, 32), std({ color, roughness: .3, emissive: color, emissiveIntensity: .42 }), 0, .064, 0));
  const gl = mesh(lathe([[0, .002], [.027, .002], [.034, .14], [.0325, .14], [.026, .008]], 40), M.glass, 0, 0, 0, false); gl.renderOrder = 3; g.add(gl);
  const s = mesh(new THREE.CylinderGeometry(.028, .028, .005, 28), std({ color: slice, roughness: .4 }), .034, .14, 0); s.rotation.set(Math.PI / 2, 0, .3); g.add(s); const s2 = mesh(new THREE.TorusGeometry(.027, .003, 8, 28), std({ color: '#f07a10', roughness: .5 }), .034, .14, 0); s2.rotation.y = .02; g.add(s2);
  const st = mesh(new THREE.CylinderGeometry(.0032, .0032, .2, 8), std({ color: '#0f6a4c', roughness: .4 }), -.008, .115, .005); st.rotation.z = .17; g.add(st); return g;
}
export function brunch(M) {
  const g = new THREE.Group(), r = T.rng(2), amber = new THREE.MeshPhysicalMaterial({ color: '#d98608', roughness: .05, clearcoat: 1, emissive: '#7a3c00', emissiveIntensity: .25 });
  // pile de baghrir, beurre et miel
  const st = new THREE.Group(), side = std({ color: '#c98636', roughness: .75 }), face = std({ map: T.baghrir(), roughness: .72 }); st.add(mesh(plateGeo(.15), M.celadon));
  for (let i = 0; i < 7; i++) { const R = .098 - i * .0018 + r() * .003, d = mesh(new THREE.CylinderGeometry(R, R + .002, .0095, 48), [side, face, side], (r() - .5) * .012, .0145 + i * .0102, (r() - .5) * .012); d.rotation.y = r() * 6; st.add(d); }
  const honey = mesh(new THREE.SphereGeometry(.062, 40, 16, 0, 6.3, 0, Math.PI / 2), amber, 0, .081, 0); honey.scale.set(1, .075, .86); st.add(honey);
  honey.geometry = (() => { const n = 128, m = 26, pos = [], idx = []; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = j / n * 6.28319, dr = Math.pow(Math.max(0, Math.sin(a * 3.5 + Math.sin(a * 2) * .9)), 5), len = dr * (.022 + .036 * Math.abs(Math.sin(a * 1.7 + 1))), R0 = .078 + .012 * Math.sin(a * 5) + dr * .02, t = i / m; let R, y; if (t < .55) { const q = t / .55; R = R0 * q; y = .0035 * Math.sqrt(Math.max(0, 1 - q * q * .55)) + .0012; } else { const q = (t - .55) / .45; R = R0 + dr * .0085 * Math.sin(Math.min(1, q * 1.6) * 1.57) * (R0 > .088 ? 1 : 0) - (1 - dr) * .001 * q; y = .003 - q * (.003 + len); } pos.push(Math.cos(a) * R, y, Math.sin(a) * R); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })(); honey.scale.set(1, 1, 1); honey.position.y = .0805; amber.side = THREE.DoubleSide;
  const but = mesh(new RoundedBoxGeometry(.032, .015, .028, 3, .004), std({ color: '#ffe9a0', roughness: .4 }), 0, .092, 0); but.rotation.y = .5; st.add(but); g.add(st);
  // croissants
  const cp = new THREE.Group(); cp.add(mesh(plateGeo(.12), M.celadon)); const cg = croissant(), cm = std({ vertexColors: true, roughness: .45, side: THREE.DoubleSide }); const c1 = mesh(cg, cm, -.02, .012, -.02), c2 = mesh(cg, cm, .025, .012, .045); c1.scale.setScalar(1.15); c1.rotation.y = .5; c2.rotation.y = 2.6; cp.add(c1, c2); cp.position.set(-.27, 0, .08); g.add(cp);
  // bols : miel, olives, confiture, huile d’olive
  [['#d98608', .13, .2], ['#96151f', .2, .13], ['#a9a11d', .045, .225]].forEach(([col, x, z], i) => { const b = new THREE.Group(); b.add(mesh(bowlGeo(.036), i === 1 ? M.white : M.emerald)); const l = mesh(new THREE.CircleGeometry(.031, 32), new THREE.MeshPhysicalMaterial({ color: col, roughness: .08, clearcoat: 1 }), 0, .023, 0, false); l.rotation.x = -Math.PI / 2; b.add(l); b.position.set(x, 0, z); g.add(b); });
  const olives = new THREE.Group(); olives.add(mesh(bowlGeo(.046), M.emerald)); const og = new THREE.SphereGeometry(.0105, 16, 12); for (let i = 0; i < 15; i++) { const a = r() * 6.3, R = Math.sqrt(r()) * .031; const o = mesh(og, std({ color: ['#6d7a1c', '#3a2430', '#8f9a2f'][i % 3], roughness: .2 }), Math.cos(a) * R, .032 + r() * .012, Math.sin(a) * R); o.scale.set(1, .9, 1.25); o.rotation.y = r() * 6; olives.add(o); } olives.position.set(-.1, 0, .25); g.add(olives);
  const cu = cup(M); cu.position.set(.27, 0, .06); g.add(cu); const cu2 = cup(M); cu2.position.set(-.2, 0, -.21); cu2.rotation.y = 2; g.add(cu2); const j = juice(M); j.position.set(.2, 0, -.13); g.add(j); const j2 = juice(M, '#d9480a', '#ff9d1f'); j2.position.set(.29, 0, -.2); g.add(j2);
  // verre de thé à la menthe
  const te = new THREE.Group(); te.add(mesh(new THREE.CylinderGeometry(.024, .019, .06, 28), std({ color: '#b9821d', roughness: .2, transparent: true, opacity: .85, emissive: '#6b4a00', emissiveIntensity: .3 }), 0, .034, 0)); const tg = mesh(lathe([[0, .002], [.02, .002], [.027, .085], [.026, .085], [.019, .006]], 32), M.glass, 0, 0, 0, false); tg.renderOrder = 3; te.add(tg); const tr = mesh(new THREE.TorusGeometry(.0268, .0014, 8, 40), M.brass, 0, .08, 0); tr.rotation.x = Math.PI / 2; te.add(tr); const lg = new THREE.SphereGeometry(.013, 12, 8); for (let i = 0; i < 9; i++) { const l = mesh(lg, std({ color: i % 2 ? '#3f9a3c' : '#5dbb4a', roughness: .55 }), (r() - .5) * .024, .078 + i * .004, (r() - .5) * .024); l.scale.set(1, .16, .62); l.rotation.set(r() * 1.4 - .7, r() * 6, r() * 1.4 - .7); te.add(l); } te.position.set(-.02, 0, -.235); g.add(te);
  // couverts
  for (const [x, z, ro] of [[.02, .33, .1], [.05, .345, .14]]) { const k = mesh(new THREE.CapsuleGeometry(.004, .13, 4, 8), M.brass, x + .03, .004, z); k.rotation.set(0, ro, Math.PI / 2); k.scale.z = .45; g.add(k); }
  return g;
}
export function cactusPot(M) { const g = new THREE.Group(); g.add(mesh(lathe([[0, 0], [.03, 0], [.034, .006], [.036, .012], [.046, .02], [.05, .068], [.054, .072], [.054, .082], [.046, .082], [.044, .07], [0, .068]], 36), M.emerald)); for (let i = 0; i < 16; i++) { const a = i * 2.4, k = i / 16, l = mesh(new THREE.ConeGeometry(.011, .07 - k * .02, 8), M.cactus, Math.cos(a) * .022 * (1 - k * .8), .098 + k * .016, Math.sin(a) * .022 * (1 - k * .8)); l.rotation.set(Math.sin(a) * (1 - k) * .95, 0, -Math.cos(a) * (1 - k) * .95); g.add(l); } return g; }
export function shell(M) { const g = new THREE.Group(); for (let k = -4; k <= 4; k++) { const t = new THREE.Mesh(new THREE.CapsuleGeometry(.003, .055, 4, 8), M.brass); t.position.set(Math.sin(k * .3) * .03, .035 + Math.cos(k * .3) * .03 - .02, 0); t.rotation.z = -k * .3; g.add(t); } const a = mesh(new THREE.TorusGeometry(.062, .004, 8, 32, 2.6), M.brass, 0, .014, 0); a.rotation.z = .27; g.add(a); const n = mesh(new THREE.ConeGeometry(.05, .09, 3), M.white, 0, .045, -.012); n.scale.z = .25; g.add(n); return g; }

// ——— Tajine poulet-citron, couvercle qui se soulève ———
export function tajine(M) {
  const g = new THREE.Group(), r = T.rng(31), cl = new THREE.MeshPhysicalMaterial({ color: '#a84a22', roughness: .3, clearcoat: .7, clearcoatRoughness: .2 });
  g.add(mesh(lathe([[0, .006], [.1, .006], [.112, 0], [.12, .006], [.158, .05], [.168, .062], [.166, .068], [.152, .064], [.142, .046], [.1, .024], [0, .022]], 72), cl));
  const sauce = mesh(new THREE.CircleGeometry(.146, 56), new THREE.MeshPhysicalMaterial({ color: '#8f4a06', roughness: .16, clearcoat: 1 }), 0, .05, 0, false); sauce.rotation.x = -Math.PI / 2; g.add(sauce);
  const sph = new THREE.SphereGeometry(1, 28, 20), chick = [std({ color: '#b86d18', roughness: .42 }), std({ color: '#9a4f10', roughness: .42 }), std({ color: '#c98528', roughness: .42 })];
  { const p = sph.attributes.position, v = new THREE.Vector3(); const q = sph.clone(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + .1 * Math.sin(v.x * 5 + v.y * 3) + .07 * Math.sin(v.z * 8 + v.x * 4); q.attributes.position.setXYZ(i, v.x * n, v.y * n, v.z * n); } q.computeVertexNormals(); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, R = i ? .068 : 0; const c = mesh(q, chick[i % 3], Math.cos(a) * R, .068 + (i ? 0 : .02), Math.sin(a) * R); c.scale.set(.05, .032, .034); c.rotation.set(r(), a, r() * .5); g.add(c); } }
  const lem = std({ color: '#e8b400', roughness: .35 }), pulp = std({ color: '#f2cf3a', roughness: .3 }); const wedge = new THREE.SphereGeometry(.03, 20, 14, 0, Math.PI * .55); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .8, w = mesh(wedge, i % 2 ? lem : pulp, Math.cos(a) * .094, .064, Math.sin(a) * .094); w.material.side = THREE.DoubleSide; w.rotation.set(r() * .6, a * 2, .6 + r() * .6); w.scale.set(1, 1.15, .75); g.add(w); }
  const ol = new THREE.SphereGeometry(.0115, 14, 10); for (let i = 0; i < 24; i++) { const a = r() * 6.3, R = .03 + r() * .1, o = mesh(ol, std({ color: i % 3 ? '#7d8a22' : '#4d2338', roughness: .2 }), Math.cos(a) * R, .06 + r() * .02, Math.sin(a) * R); o.scale.z = 1.25; o.rotation.y = r() * 6; g.add(o); }
  const lf = std({ color: '#3e9437', roughness: .6 }); for (let i = 0; i < 26; i++) { const a = r() * 6.3, R = r() * .11, o = mesh(ol, lf, Math.cos(a) * R, .092 - R * .25, Math.sin(a) * R); o.scale.set(.6, .1, .38); o.rotation.set(r(), r() * 6, r()); g.add(o); }
  const lid = new THREE.Group(); const lg = lathe([[.146, 0], [.15, .006], [.143, .016], [.122, .05], [.092, .11], [.06, .172], [.034, .218], [.026, .234], [.03, .246], [.04, .258], [.042, .272], [.03, .285], [0, .288]], 80);
  const lt = T.tajineGlaze(); lid.add(mesh(lg, new THREE.MeshPhysicalMaterial({ map: lt, roughness: .28, clearcoat: .8, clearcoatRoughness: .16, side: THREE.DoubleSide }))); lid.position.y = .058; g.add(lid); g.userData.lid = lid; return g;
}

// ——— Le logo, extrudé depuis le PDF ———
export function logo3D(M, svgInner, depth = 14) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${svgInner}</svg>`), gs = [];
  for (const p of data.paths) for (const s of SVGLoader.createShapes(p)) gs.push(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .9, bevelThickness: 1.4, bevelSegments: 2, curveSegments: 14 }));
  const g = mergeGeometries(gs); g.computeBoundingBox(); return g;
}
export { MONO, WORD };
