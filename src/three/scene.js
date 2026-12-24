import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';
import * as P from './props.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

const A = V(.7, 0, 1.3), B = V(-2.5, 0, -1.5); // table du brunch, table du dîner
// Un plan par chapitre : position, cible, heure, décalage du sujet à l'écran [x, y] (paysage)
export const SHOTS = [
  { p: V(.35, 1.3, 5.5), l: V(-.15, 1.92, -2), t: 9, s: [.0, 0] },
  { p: V(-3.9, 1.5, 4.9), l: V(.9, 1.72, -1.6), t: 9.2, s: [.05, 0], fov: 54 },
  { p: V(A.x + .5, 1.3, A.z + .78), l: V(A.x, .77, A.z), t: 10.5, s: [.17, 0], fov: 38 },
  { p: V(3.7, 1.22, 2.7), l: V(-1.6, .98, -3.2), t: 16.4, s: [.1, 0] },
  { p: V(2.1, 1.62, .3), l: V(.35, 2.32, -2.4), t: 19.4, s: [.13, 0], back: .5 },
  { p: V(B.x + .58, 1.2, B.z + .84), l: V(B.x, .88, B.z), t: 20.8, s: [.17, 0], fov: 38 },
  { p: V(0, 1.5, 12.6), l: V(0, 2.12, 6), t: 22, s: [0, 0] },
];
// Ambiance selon l'heure
const K = [
  { t: 0, d: [-.4, .8, .3], sc: '#6f8fd6', si: .35, sky: '#26376b', gr: '#150f14', hi: .5, env: .1, open: .0, night: 1, tint: '#ffffff', ex: 1.05 },
  { t: 6.5, d: [-.7, .22, -.55], sc: '#ffb38a', si: 1.2, sky: '#7a88b8', gr: '#4a3a34', hi: .8, env: .2, open: .05, night: .55, tint: '#ffd9c8', ex: 1.0 },
  { t: 8, d: [-.55, .55, -.62], sc: '#ffd9a4', si: 4.6, sky: '#b9d3ea', gr: '#96704f', hi: .55, env: .2, open: .5, night: 0, tint: '#fff1dd', ex: .92 },
  { t: 9.2, d: [-.42, .8, -.45], sc: '#ffe2b6', si: 5.6, sky: '#bfd8ec', gr: '#a88260', hi: .55, env: .22, open: 1, night: 0, tint: '#ffffff', ex: .88 },
  { t: 13, d: [-.1, 1, -.22], sc: '#fff3dc', si: 5.4, sky: '#cfe2f0', gr: '#ad8866', hi: .6, env: .24, open: 1, night: 0, tint: '#ffffff', ex: .92 },
  { t: 16.4, d: [-.72, .5, -.4], sc: '#ffcf92', si: 5.8, sky: '#c4cfdc', gr: '#a4784f', hi: .5, env: .2, open: .85, night: 0, tint: '#ffeacb', ex: .92 },
  { t: 18.4, d: [-.9, .24, -.36], sc: '#ff9a52', si: 5, sky: '#a98d9a', gr: '#5e3828', hi: .5, env: .17, open: .45, night: .12, tint: '#ffbd8c', ex: 1 },
  { t: 19.4, d: [-.92, .1, -.34], sc: '#ff6f3c', si: 1.6, sky: '#655a8c', gr: '#38221f', hi: .45, env: .14, open: .1, night: .62, tint: '#ffb09a', ex: 1.04 },
  { t: 20.8, d: [-.4, .8, .3], sc: '#6f8fd6', si: .35, sky: '#2b3c74', gr: '#1a1216', hi: .5, env: .13, open: 0, night: 1, tint: '#ffffff', ex: 1.08 },
  { t: 24, d: [-.4, .8, .3], sc: '#6f8fd6', si: .35, sky: '#26376b', gr: '#150f14', hi: .5, env: .1, open: 0, night: 1, tint: '#ffffff', ex: 1.05 },
];
for (const k of K) { k.d = V(...k.d).normalize(); for (const c of ['sc', 'sky', 'gr', 'tint']) k[c] = C(k[c]); }

export function createScene(canvas, { low = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: low, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]capture/.test(location.search) });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .05, 80);
  scene.background = C('#a9d4e8'); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
  const M = P.materials(), { mesh, lathe } = P, std = (o) => new THREE.MeshStandardMaterial(o), box = (w, h, d, m, x, y, z, sh = true) => { const o = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, sh); scene.add(o); return o; };

  // — Sol —
  const fl = T.herringbone(low ? 1024 : 2048); fl.repeat.set(14 / 2.7, 12 / 2.7); fl.rotation = Math.PI / 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), std({ map: fl, roughness: .58, metalness: .02, bumpMap: fl, bumpScale: .6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const street = new THREE.Mesh(new THREE.CircleGeometry(23, 48), std({ color: '#a38f7e', roughness: .8 })); street.rotation.x = -Math.PI / 2; street.position.y = -.05; street.receiveShadow = true; scene.add(street);

  // — Décor : l'avenue —
  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { d: { value: T.avenue(false, low ? 2048 : 4096, low ? 512 : 1024) }, n: { value: T.avenue(true, low ? 2048 : 4096, low ? 512 : 1024) }, k: { value: 0 }, tint: { value: C('#fff') }, b: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D d,n; uniform float k,b; uniform vec3 tint; varying vec2 u; void main(){ vec2 q=vec2(u.x*2.,u.y); vec3 c=mix(texture2D(d,q,${low ? '2.6' : '3.9'}).rgb*tint*1.04, texture2D(n,q,${low ? '2.1' : '3.2'}).rgb*1.0, k)*b; gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(22, 22, 19, 64, 1, true), sky); drum.position.y = 4.55; drum.rotation.y = 1.1; scene.add(drum);

  // — Structure : poteaux, poutres, bandeaux crème, vitrages —
  const cream = std({ color: '#e6d6b8', roughness: .75 }), beam = M.black, H = 3.3;
  for (const x of [-7, -2.33, 2.33, 7]) box(.17, .24, 12, beam, x, H - .1, 0);
  for (const z of [-6, 0, 6]) box(14.2, .24, .17, beam, 0, H - .1, z);
  for (const x of [-7, -2.33, 2.33, 7]) { box(.18, H, .18, beam, x, H / 2, -6); box(.18, H, .18, beam, x, H / 2, 6); } box(.18, H, .18, beam, -7, H / 2, 0);
  box(14, .5, .1, cream, 0, 2.86, -6); box(.1, .5, 12, cream, -7, 2.86, 0);
  const roll = std({ color: '#f1ece2', roughness: .6 }); { const r1 = mesh(new THREE.CylinderGeometry(.07, .07, 13.8, 16), roll, 0, 2.6, -5.94); r1.rotation.z = Math.PI / 2; const r2 = mesh(new THREE.CylinderGeometry(.07, .07, 11.8, 16), roll, -6.94, 2.6, 0); r2.rotation.x = Math.PI / 2; scene.add(r1, r2); }
  for (const y of [.62, 1.72]) { box(14, .05, .06, beam, 0, y, -6); box(.06, .05, 12, beam, -7, y, 0); } for (const x of [-4.66, 0, 4.66]) box(.06, 2.6, .06, beam, x, 1.3, -6); for (const z of [-3, 3]) box(.06, 2.6, .06, beam, -7, 1.3, z);
  // mur de droite, panneaux cannelés et étagère laiton
  const wall = std({ color: '#ece5d8', roughness: .85 }); box(.12, H, 12, wall, 7, H / 2, 0);
  { const fl2 = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .035, 3.1, 8), wall, 86), m = new THREE.Matrix4(); for (let i = 0; i < 86; i++) fl2.setMatrixAt(i, m.makeTranslation(6.94, 1.55, -5.9 + i * .07)); fl2.receiveShadow = true; scene.add(fl2); }
  for (let j = 0; j < 5; j++) box(.36, .035, 2.6, M.wood, 6.72, .5 + j * .52, 2.6); for (const z of [1.3, 2.1, 3.1, 3.9]) box(.36, 2.2, .03, M.wood, 6.72, 1.5, z); { const r = T.rng(12); for (let i = 0; i < 14; i++) { const o = i % 3 ? mesh(lathe([[0, 0], [.05, 0], [.07, .06], [.045, .13], [.03, .17], [.036, .18]], 20), [M.brass, M.emerald, M.pot][i % 3], 6.7, .52 + (i % 4) * .52, 1.5 + r() * 2.3) : P.cactusPot(M); if (!(i % 3)) o.position.set(6.7, .52 + (i % 4) * .52, 1.5 + r() * 2.3); scene.add(o); } }
  // colonnes à palmes
  const relief = T.palmRelief(), colM = std({ map: relief, bumpMap: relief, bumpScale: 1.4, roughness: .82 }); for (const [x, z] of [[-2.33, -3.4], [2.9, -1.4]]) { box(.34, H, .34, colM, x, H / 2, z); box(.38, .12, .38, M.wood, x, .06, z); }

  // — Pergola : les lames pivotent avec l'heure —
  const slatM = std({ color: '#f0dcb2', roughness: .55 }), NZ = 56, slats = new THREE.InstancedMesh(new RoundedBoxGeometry(4.46, .022, .222, 2, .008), slatM, NZ * 3); slats.castShadow = slats.receiveShadow = true; slats.frustumCulled = false; scene.add(slats);
  let lastOpen = -1; const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), ax = V(1, 0, 0), one = V(1, 1, 1), pv = V(0, 0, 0);
  const setSlats = (o) => { if (Math.abs(o - lastOpen) < .0005) return; lastOpen = o; let i = 0; for (let b = 0; b < 3; b++) for (let z = 0; z < NZ; z++) { const w = clamp(o * 1.35 - .35 * Math.abs(z - NZ / 2) / (NZ / 2)), a = w * (b === 1 ? 1.28 : 1.0); slats.setMatrixAt(i++, m4.compose(pv.set((b - 1) * 4.665, H + .06, -5.85 + z * .2105), qq.setFromAxisAngle(ax, a), one)); } slats.instanceMatrix.needsUpdate = true; };

  // — Façade et enseigne —
  const fascia = std({ color: '#0a4636', roughness: .55 }); box(14.6, 1.06, .3, fascia, 0, 3.22, 6.2); box(4.6, .1, .5, M.pot, 0, -.0, 6.3); 
  for (const sx of [-1, 1]) { box(4.5, .06, .06, beam, sx * 4.66, .95, 6); box(4.5, .06, .06, beam, sx * 4.66, 2.62, 6); box(4.5, .5, .1, fascia, sx * 4.66, .25, 6.02); for (let k = 0; k < 2; k++) { const d = new THREE.Group(); d.add(mesh(new THREE.BoxGeometry(.05, 2.55, .06), beam, 0, 1.3, 0), mesh(new THREE.BoxGeometry(.05, 2.55, .06), beam, 0, 1.3, .6), mesh(new THREE.BoxGeometry(.05, .06, .6), beam, 0, 2.55, .3), mesh(new THREE.BoxGeometry(.05, .06, .6), beam, 0, .9, .3), mesh(new THREE.BoxGeometry(.05, .06, .6), beam, 0, .06, .3)); d.position.set(sx * (2.2 - k * .1), 0, 6.05); d.rotation.y = sx * (.12 + k * .1); scene.add(d); } }
  // l'immeuble au-dessus de la véranda (vu seulement de l'avenue)
  { const up = std({ color: '#8f4a38', roughness: .9 }), W2 = new THREE.Group(); const w0 = new THREE.Mesh(new THREE.PlaneGeometry(40, 9), up); w0.position.set(0, 8.2, 5.6); W2.add(w0); const g0 = new THREE.PlaneGeometry(1.15, 1.5), fr = new THREE.PlaneGeometry(1.4, 1.75), r0 = T.rng(6); for (let j = 0; j < 2; j++) for (let i = -7; i <= 7; i++) { const lit = r0() < .3, a = new THREE.Mesh(fr, std({ color: '#5e2f27', roughness: .9 })), b = new THREE.Mesh(g0, std({ color: '#141a24', roughness: .15, metalness: .3, emissive: lit ? '#ff9d46' : '#000', emissiveIntensity: .45 })); a.position.set(i * 2.35, 5.4 + j * 2.7, 5.62); b.position.set(i * 2.35, 5.4 + j * 2.7, 5.64); W2.add(a, b); } scene.add(W2); }
  const sG = P.logo3D(M, P.MONO + P.WORD, 10), S = .0034, sign = new THREE.Group(), signM = std({ color: '#d6a35c', roughness: .22, metalness: 1 }); { const l = new THREE.Mesh(sG, signM); l.scale.set(S, -S, S); l.position.set(-535.7 * S, 540 * S, 0); sign.add(l); signM.side = THREE.DoubleSide; }
  const haloC = document.createElement('canvas'); haloC.width = 2048; haloC.height = 900; { const g = haloC.getContext('2d'), k = 1.9; g.setTransform(k, 0, 0, k, 1024 - 535.7 * k, 450 - 540 * k); g.shadowColor = '#3ff5dc'; g.fillStyle = '#7dffee'; const d = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${P.MONO}${P.WORD}</svg>`, 'image/svg+xml'); for (const b of [46, 20, 9]) { g.shadowBlur = b; for (const p of d.querySelectorAll('path')) { const tr = /translate\(([\d.]+) ([\d.]+)\)/.exec(p.getAttribute('transform') || ''); g.save(); if (tr) g.translate(+tr[1], +tr[2]); g.fill(new Path2D(p.getAttribute('d'))); g.restore(); } } }
  const haloT = new THREE.CanvasTexture(haloC); haloT.colorSpace = THREE.SRGBColorSpace; const haloM = new THREE.MeshBasicMaterial({ map: haloT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }); const halo = new THREE.Mesh(new THREE.PlaneGeometry(2048 / 1.9 * S, 900 / 1.9 * S), haloM); halo.position.z = .012; sign.add(halo); sign.position.set(0, 3.22, 6.36); scene.add(sign);
  const signL = new THREE.PointLight('#48f0da', 0, 7, 2); signL.position.set(0, 2.5, 7.0); scene.add(signL);

  // — Mobilier —
  const tables = [[A.x, A.z, .46, 0], [B.x, B.z, .46, 1], [3.9, .3, .4, 2], [-4.9, 1.9, .4, 3], [.4, -3.7, .4, 4], [4.6, -3.9, .4, 5], [-5.2, -4.2, .4, 6], [-2.9, 3.6, .4, 7]].slice(0, low ? 7 : 8), chairs = [];
  tables.forEach(([x, z, r, i]) => { const t = P.table(M, r); t.position.set(x, 0, z); t.rotation.y = i; scene.add(t); const n = i > 1 ? 3 : 3, a0 = i === 0 ? 2.75 : i === 1 ? 2.7 : i * 1.7; for (let k = 0; k < n; k++) { const a = a0 + (i < 2 ? (k - 0) * 1.25 : k * 2.09), R = r + (i < 2 ? .3 : .27); chairs.push([x + Math.sin(a) * R, z + Math.cos(a) * R, a + Math.PI + (k - 1) * .07]); } if (i > 1) { const c = P.cactusPot(M); c.position.set(x, .752, z); scene.add(c); const s = P.shell(M); s.position.set(x + .14, .752, z + .1); s.rotation.y = i; scene.add(s); } });
  const inst = (g, m, list) => { const o = new THREE.InstancedMesh(g, m, list.length); list.forEach(([x, z, a], i) => o.setMatrixAt(i, m4.compose(pv.set(x, 0, z), qq.setFromAxisAngle(V(0, 1, 0), a), one))); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); };
  inst(P.chairGeo(), M.velvet, chairs); inst(P.seatGeo(), M.velvet, chairs); inst(P.legsGeo(), M.black, chairs);
  const sofas = [[-5.95, .2, 1.57], [2.6, -4.9, .25], [5.6, 1.9, -1.8]]; inst(P.chairGeo({ rx: .66, rz: .36, top: .86, end: .6, cut: 0, A: 1.95, flare: .12, th: .07 }), M.velvetDark, sofas); inst(P.seatGeo(2.7, 1.45), M.velvetDark, sofas); inst(P.legsGeo(.5, .26), M.black, sofas);
  // plantes
  for (const [x, z, o] of [[-6.2, -5.3, { L: 1.25, seed: 2 }], [6.1, -5.2, { L: 1.3, seed: 5, pot: 'terracotta', h: .7, potR: .27 }], [-6.2, 4.9, { L: 1.15, seed: 8, pot: 'emerald' }], [2.35, 4.6, { L: 1.05, seed: 3, h: .62 }], [-2.9, -3.0, { L: .8, seed: 13, h: .5 }], [-3.1, 6.7, { L: 1.1, seed: 21, pot: 'emerald' }], [3.1, 6.75, { L: 1.1, seed: 22, pot: 'emerald' }]]) { const p = P.plant(M, o); p.position.set(x, 0, z); scene.add(p); }
  // les tables servies
  const br = P.brunch(M); br.position.set(A.x, .752, A.z); br.rotation.y = .5; scene.add(br); { const c = P.cactusPot(M); c.position.set(A.x - .12, .752, A.z - .36); scene.add(c); }
  const tj = P.tajine(M); tj.position.set(B.x, .752, B.z); scene.add(tj); const lid = tj.userData.lid; { const j = P.juice(M, '#f7a11b'); j.position.set(B.x + .25, .752, B.z - .17); scene.add(j); const s = P.shell(M); s.position.set(B.x - .3, .752, B.z - .1); s.rotation.y = .5; scene.add(s); const c = P.cup(M); c.position.set(B.x - .24, .752, B.z + .2); scene.add(c); }

  // — Lampes en cannage —
  const LP = P.lampParts(), caneT = T.cane(), greenT = T.weave('#0c5744', '#063528', '#3a8f77'), linenT = T.weave('#d9c39a', '#a98a58', '#f3e3c0'), warm = C('#ff9d3a');
  const spots = [[.35, 2.32, -2.4], [-.75, 2.5, -1.25], [1.45, 2.52, -3.6], [-1.6, 2.36, 1.1], [1.75, 2.44, 1.9], [-4.2, 2.4, -.4], [B.x, 2.28, B.z], [4.3, 2.4, -.6], [-3.6, 2.5, 3.6], [4.2, 2.5, 3.6], [-4.8, 2.5, -3.9], [4.6, 2.36, -4.0], [.1, 2.56, 4.0]];
  const lamps = spots.map(([x, y, z], i) => {
    const piv = new THREE.Group(); piv.position.set(x, H, z); const g = new THREE.Group(); g.position.y = y - H; piv.add(g); const s = [1.05, .92, 1, .95, 1.08][i % 5]; g.scale.setScalar(s);
    const cane = std({ map: caneT, transparent: true, alphaTest: .12, side: THREE.DoubleSide, roughness: .7, emissive: warm, emissiveMap: caneT, emissiveIntensity: 0 }), green = std({ map: greenT, side: THREE.DoubleSide, roughness: .85, emissive: C('#5c7a2e'), emissiveIntensity: 0 }), linen = std({ map: linenT, side: THREE.DoubleSide, roughness: .8, emissive: warm, emissiveIntensity: 0 }), bulb = new THREE.MeshStandardMaterial({ color: '#ffdf9e', emissive: '#ffb648', emissiveIntensity: 0, roughness: .2 });
    g.add(mesh(LP.cane, cane), mesh(LP.green, green), mesh(LP.linen, linen), mesh(LP.trims, M.black, 0, 0, 0, false), mesh(LP.bulb, bulb, 0, 0, 0, false), mesh(LP.sock, M.black, 0, 0, 0, false)); const L = H - y; const cab = mesh(new THREE.CylinderGeometry(.004, .004, L, 6), M.black, 0, -L / 2 + .05, 0, false); piv.add(cab, mesh(LP.canopy, M.black, 0, -.02, 0, false)); scene.add(piv);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(.4, 10, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.i = i; g.add(hit);
    return { piv, g, cane, green, linen, bulb, hit, on: 0, user: null, ax: 0, az: 0, vx: 0, vz: 0, ph: i * 1.7, at: 18.55 + (i * 5 % 13) * .1 };
  });
  const pl = (low ? [[0, -2], [-2.4, 1.6], [2.6, 1.4]] : [[.2, -2.4], [-1.7, 1.5], [2.4, 2.2], [-4.6, -1.8], [4.5, -2.4]]).map(([x, z]) => { const l = new THREE.PointLight('#ffac5c', 0, 9, 1.7); l.position.set(x, 2.15, z); scene.add(l); return l; });
  const dine = new THREE.SpotLight('#ffbe78', 0, 5, .75, .75, 1.6); dine.position.set(B.x + .05, 2.25, B.z + .05); dine.target.position.set(B.x, .75, B.z); dine.castShadow = !low; dine.shadow.mapSize.set(1024, 1024); dine.shadow.bias = -.0006; dine.shadow.camera.near = .3; dine.shadow.radius = 4; scene.add(dine, dine.target);
  const rimL = new THREE.PointLight('#ffb469', 0, 2.4, 2); rimL.position.set(B.x - .55, 1.35, B.z - .5); scene.add(rimL);

  // — Soleil, ciel, poussière, vapeur —
  const sun = new THREE.DirectionalLight('#fff', 5); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 1, far: 40 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 2.2; scene.add(sun, sun.target); sun.target.position.set(0, 1, 0);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(hemi);
  // Rayons : des nappes de lumière très légères entre les lames
  const shT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(.75, 'rgba(255,255,255,.35)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 128); g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.18, '#000'); h.addColorStop(.82, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 128); return new THREE.CanvasTexture(c); })();
  const NS = low ? 12 : 26, shM = new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0, color: '#ffdca6' }), shafts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), shM, NS); shafts.frustumCulled = false; scene.add(shafts); const bx = V(0, 0, 0), by = V(0, 0, 0), bz = V(0, 0, 0), sR = T.rng(19), sP = Array.from({ length: NS }, (_, i) => [(sR() - .5) * 5, -4.6 + i * 9 / NS + sR() * .2, 2 + sR() * 2.4]);
  const setShafts = (d, o) => { shM.opacity = o; shafts.visible = o > .002; if (!shafts.visible) return; const L = H / Math.max(.25, d.y); sP.forEach(([x, z, w], i) => { bx.set(w, 0, 0); by.copy(d).multiplyScalar(L); bz.crossVectors(bx, by).normalize(); m4.makeBasis(bx, by, bz).setPosition(x - d.x * L / 2, H / 2, z - d.z * L / 2); shafts.setMatrixAt(i, m4); }); shafts.instanceMatrix.needsUpdate = true; };
  const gl = T.glow(), nD = low ? 160 : 420, dg = new THREE.BufferGeometry(), dp = new Float32Array(nD * 3), r = T.rng(77); for (let i = 0; i < nD; i++) dp.set([(r() - .5) * 11, .3 + r() * 2.8, (r() - .5) * 11], i * 3); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dustM = new THREE.PointsMaterial({ map: gl, size: .022, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffe6bc', opacity: 0 }); const dust = new THREE.Points(dg, dustM); scene.add(dust);
  const steamAt = [[B.x, .84, B.z, 16, .11, 1], [A.x + .27, .84, A.z - .02, 5, .028, 0]], steam = []; steamAt.forEach(([x, y, z, n, R, k]) => { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gl, transparent: true, depthWrite: false, opacity: 0, color: '#fff2e0' })); scene.add(s); steam.push({ s, x, y, z, R, k, p: i / n, a: r() * 6.28, v: .16 + r() * .08, rr: Math.sqrt(r()) }); } });

  // — Fusion des objets fixes par matière : beaucoup moins d'appels graphiques —
  const bake = () => {
    scene.updateMatrixWorld(true); const keep = new Set([floor, street, drum, sign, tj.userData.lid, ...lamps.map((l) => l.piv)]), groups = new Map(), gone = [];
    const sig = (m) => (m.map || m.emissiveMap || m.bumpMap || m.type !== 'MeshStandardMaterial' ? m.uuid : [m.color.getHex(), m.roughness, m.metalness, m.emissive.getHex(), m.emissiveIntensity, m.opacity, m.transparent, m.side, m.vertexColors].join());
    const walk = (o) => { if (keep.has(o)) return; if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) { const k = [sig(o.material), o.castShadow, o.receiveShadow, o.renderOrder, !!o.geometry.attributes.color].join('|'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } for (const c of o.children) walk(c); }; walk(scene);
    for (const list of groups.values()) { if (list.length < 2) continue; const gs = list.map((o) => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.clearGroups(); g.applyMatrix4(o.matrixWorld); return g; }); const m = new THREE.Mesh(mergeGeometries(gs), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder; scene.add(m); gone.push(...list); gs.forEach((g) => g.dispose()); }
    gone.forEach((o) => { while (o.children.length) o.parent.attach(o.children[0]); o.removeFromParent(); });
  }; bake();

  // — Post-traitement (ordinateur) —
  let composer, bloom; if (!low) { composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); composer.addPass(new RenderPass(scene, camera)); bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .7, 1); composer.addPass(bloom); composer.addPass(new OutputPass()); }

  // — État —
  let W = 1, Hh = 1, prog = 0, cur = 0, nowT = 9, running = false, raf = 0, tPrev = 0, shadowKey = '', dpr = 1, slow = 0, frames = 0, curT = null, trial = null, locked = false; const ptr = { x: 0, y: 0, sx: 0, sy: 0, vx: 0 }, look = V(0, 0, 0), eye = V(0, 0, 0), tmpC = C('#fff'), cs = {}; let onTime = () => {}, onLamps = () => {};
  const curveP = new THREE.CatmullRomCurve3(SHOTS.map((s) => s.p), false, 'centripetal'), curveL = new THREE.CatmullRomCurve3(SHOTS.map((s) => s.l), false, 'centripetal'), N = SHOTS.length - 1;
  const at = (t) => { let i = 0; while (i < K.length - 2 && K[i + 1].t < t) i++; const a = K[i], b = K[i + 1], f = clamp((t - a.t) / (b.t - a.t)); for (const k of ['si', 'hi', 'env', 'open', 'night', 'ex']) cs[k] = lerp(a[k], b[k], f); cs.d = (cs.d || V(0, 0, 0)).copy(a.d).lerp(b.d, f).normalize(); for (const k of ['sc', 'sky', 'gr', 'tint']) cs[k] = (cs[k] || C('#fff')).copy(a[k]).lerp(b[k], f); return cs; };

  function resize(w, h) { W = w; Hh = h; dpr = Math.min(devicePixelRatio || 1, 1.5); applyDpr(); shadowKey = ''; }
  function applyDpr() { renderer.setPixelRatio(dpr); renderer.setSize(W, Hh, false); if (composer) { composer.setPixelRatio(dpr); composer.setSize(W, Hh); } }
  function frame(ms) {
    if (running) raf = requestAnimationFrame(frame); const dt = Math.min(.05, (ms - tPrev) / 1000 || .016); const real = ms - tPrev; tPrev = ms; const time = ms / 1000;
    // Résolution adaptative : on baisse si c'est lent, et on revient en arrière si baisser n'a rien changé (ex. iPhone bridé à 30 images/s)
    if (++frames > 40 && running && real < 120 && !locked) { slow = slow ? lerp(slow, real, .05) : real; if (trial) { if (frames - trial.f > 70) { if (slow > trial.ms * .88) { dpr = trial.dpr; applyDpr(); locked = true; } trial = null; } } else if (slow > 25 && dpr > .85 && frames > 100) { trial = { f: frames, ms: slow, dpr }; dpr = Math.max(.85, dpr * .8); applyDpr(); } }
    step(dt, time); composer ? composer.render() : renderer.render(scene, camera);
  }
  function step(dt, time) {
    const prevCur = cur; cur += (prog - cur) * (1 - Math.exp(-dt * 7)); if (Math.abs(prog - cur) < 1e-5) cur = prog;
    const f = clamp(cur, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, e = ss(.16, .9, k), u = (i + e) / N;
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 4)); ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 4));
    curveP.getPoint(u, eye); curveL.getPoint(u, look); const a = SHOTS[i], b = SHOTS[i + 1], asp = W / Hh, port = asp < .85; const dist = eye.distanceTo(look), sway = Math.min(1, dist / 5);
    camera.position.copy(eye); if (port) camera.position.lerp(look, -(i + e > 5 ? lerp(.22, .0, e) : lerp(a.back ?? .18, b.back ?? .18, e))); camera.position.x += ptr.sx * .22 * sway; camera.position.y += -ptr.sy * .12 * sway + Math.sin(time * .5) * .008; camera.lookAt(look);
    const base = lerp(a.fov || 44, b.fov || 44, e); camera.fov = port ? clamp(2 * Math.atan(Math.tan(.5 * .74) / asp) * 57.3, 44, 64) : base * (asp < 1.3 ? 1.15 : 1); camera.aspect = asp; const sx = port ? 0 : lerp(a.s[0], b.s[0], e), sy = port ? .13 : 0; camera.setViewOffset(W, Hh, -sx * W, sy * Hh, W, Hh);

    const t0 = i === 0 ? lerp(nowT, b.t + (b.t + 24 - nowT < 12 ? 24 : 0), e) % 24 : lerp(a.t, b.t, e), c = at(t0); if (curT === null || Math.abs(t0 - curT) > .01) { curT = t0; onTime(t0); }
    sun.position.copy(c.d).multiplyScalar(18); sun.color.copy(c.sc); sun.intensity = c.si; hemi.color.copy(c.sky); hemi.groundColor.copy(c.gr); hemi.intensity = c.hi; scene.environmentIntensity = c.env; renderer.toneMappingExposure = c.ex; sky.uniforms.k.value = c.night; sky.uniforms.tint.value.copy(c.tint); setSlats(c.open); setShafts(c.d, .03 * ss(.35, 1, c.open) * ss(2, 5, c.si) * (1 - c.night)); scene.background.copy(tmpC.set('#a9d4e8').multiply(c.tint)).lerp(tmpC.set('#070d1f'), c.night); dustM.opacity = .5 * ss(1, 5, c.si); if (bloom) bloom.strength = lerp(.07, .3, c.night);

    const vel = (cur - prevCur) / Math.max(dt, .008); let sum = 0;
    lamps.forEach((l) => { const auto = t0 < 6.4 || t0 >= l.at ? 1 : 0, want = l.user === null ? auto : l.user; l.on += (want - l.on) * (1 - Math.exp(-dt * 5)); sum += l.on; const day = .42 * (1 - c.night), lv = Math.max(l.on, day) * (1 + (l.on > .05 && l.on < .9 ? Math.sin(time * 60) * .12 : 0)); l.cane.emissiveIntensity = lv * 1.25; l.linen.emissiveIntensity = lv * .85; l.green.emissiveIntensity = lv * .42; l.bulb.emissiveIntensity = lv * 9;
      l.vx += (-l.ax * 14 - l.vx * .9 + vel * .9 * Math.cos(l.ph) + Math.sin(time * .7 + l.ph) * .035) * dt; l.vz += (-l.az * 14 - l.vz * .9 - vel * .9 - ptr.vx * .25 + Math.cos(time * .6 + l.ph) * .035) * dt; l.ax += l.vx * dt; l.az += l.vz * dt; l.piv.rotation.set(clamp(l.ax, -.35, .35), 0, clamp(l.az, -.35, .35)); }); ptr.vx *= Math.exp(-dt * 5);
    const p = sum / lamps.length; pl.forEach((l) => { l.intensity = p * (low ? 8 : 5) * lerp(.35, 1, c.night); }); const din = lamps[6].on; dine.intensity = din * 7.5 * c.night; rimL.intensity = din * .5 * c.night; const sg = ss(.45, .9, c.night) * ss(4.9, 5.7, f); haloM.opacity = sg * (.94 + .06 * Math.sin(time * 9) * (sg < .9 ? 1 : .15)); signL.intensity = sg * 2.2;

    const lift = ss(4.62, 5.05, i + e) * (1 - ss(5.35, 5.7, i + e)); lid.position.set(-.2 * lift, .058 + .2 * Math.sin(Math.min(1, lift) * Math.PI * .62), -.12 * lift); lid.rotation.set(-.18 * lift, 0, .5 * lift);
    for (const s of steam) { const vis = s.k ? lift * (1 - ss(5.45, 5.8, f)) : (1 - ss(2.6, 3, f)); s.p = (s.p + dt * s.v) % 1; const q = s.p; s.s.position.set(s.x + Math.cos(s.a + q * 2.4) * s.R * s.rr * (1 + q) + Math.sin(time + s.a) * .012 * q, s.y + q * (s.k ? .55 : .2), s.z + Math.sin(s.a + q * 2) * s.R * s.rr); const z = (s.k ? .1 : .035) + q * (s.k ? .3 : .09); s.s.scale.set(z, z * 1.35, 1); s.s.material.opacity = vis * Math.sin(q * Math.PI) * (s.k ? .05 : .07); }
    dust.position.y = Math.sin(time * .16) * .14; dust.rotation.y = time * .006;
    const key = `${t0.toFixed(2)}|${c.open.toFixed(3)}|${lift.toFixed(3)}`; if (key !== shadowKey) { shadowKey = key; renderer.shadowMap.needsUpdate = true; }
  }
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); const pick = (x, y) => { nd.set(x * 2 - 1, -(y * 2 - 1)); ray.setFromCamera(nd, camera); const h = ray.intersectObjects(lamps.map((l) => l.hit), false)[0]; return h ? lamps[h.object.userData.i] : null; };

  return {
    resize, setNow: (h) => { nowT = h; }, setProgress: (p) => { prog = p; }, jump: (p) => { prog = cur = p; },
    pointer: (x, y) => { const nx = x * 2 - 1; ptr.vx = clamp(ptr.vx + (nx - ptr.x) * 2, -2, 2); ptr.x = nx; ptr.y = y * 2 - 1; },
    hover: (x, y) => !!pick(x, y), tap: (x, y) => { const l = pick(x, y); if (!l) return false; l.user = l.on > .5 ? 0 : 1; l.vz += (Math.random() - .5) * 1.6; l.vx += .7; onLamps(lamps.filter((q) => (q.user ?? q.on) > .5).length); return true; },
    start: () => { if (!running) { running = true; tPrev = performance.now(); frames = 0; raf = requestAnimationFrame(frame); } }, stop: () => { running = false; cancelAnimationFrame(raf); },
    warm: async () => { step(.016, 0); await renderer.compileAsync(scene, camera); frame(performance.now()); }, still: (p, h) => { if (h != null) nowT = h; prog = cur = p; for (let i = 0; i < 90; i++) step(.05, i * .05); composer ? composer.render() : renderer.render(scene, camera); },
    bench: (n = 40) => { const g = renderer.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { step(.016, i * .016); composer ? composer.render() : renderer.render(scene, camera); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); } return +((performance.now() - t) / n).toFixed(1); },
    on: (o) => { if (o.time) onTime = o.time; if (o.lamps) onLamps = o.lamps; }, info: () => ({ ...renderer.info.render, dpr, ms: slow }),
  };
}
