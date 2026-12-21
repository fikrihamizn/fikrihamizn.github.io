import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { PROJECTS, paint, incomingCover } from './projects.js?v=7';

const W = 5.6, D = 5.6, H = 2.9;                  // room size in metres
const EYE = new THREE.Vector3(.42, 1.62, D - .42); // standing in the near corner
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function build(canvas, tip, onOpen) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setClearColor(0xffffff);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .05, 40);
  cam.rotation.order = 'YXZ';
  // ---------- daylight from the window on the left wall ----------
  const SUN = new THREE.Vector3(1, 0, 0);             // the way the light travels: level, straight in from the window
  const sun = new THREE.DirectionalLight(0xffffff, .4 * Math.PI), sky = new THREE.AmbientLight(0xffffff, .72 * Math.PI);
  const glow = new THREE.DirectionalLight(0xffffff, .2 * Math.PI); glow.position.set(-.45, 1, .2); scene.add(glow); // soft daylight that only tells one side of a thing from another
  sun.target.position.set(W / 2, 1, D / 2); sun.position.copy(sun.target.position).addScaledVector(SUN, -6); scene.add(sun, sun.target, sky);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; // nothing moves, so shadows are drawn once
  sun.castShadow = true; sun.shadow.mapSize.setScalar(innerWidth < 700 ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: .5, far: 14 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012;
  let casts = false;                                   // the walls, window and door let the light through
  const paper = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 });
  const black = paper.clone(); black.color.set(0);
  const boards = paper.clone(); boards.color.setRGB(.86, .86, .86); const ceiling = new THREE.MeshBasicMaterial({ color: 0xf4f4f4, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 });

  // ---------- pen ----------
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
  const bold = [], thin = [];
  let shake = 1;                                       // how unsteady the hand is
  function stroke(a, b, pen = bold, over = .012) {     // one wobbly line, slightly overshooting
    const d = b.clone().sub(a), L = d.length(); if (L < .002) return; d.divideScalar(L);
    const o = Math.min(over, L * .06), A = a.clone().addScaledVector(d, -o), len = L + 2 * o, n = Math.max(1, Math.round(len / .35));
    const u = V(rnd(), rnd(), rnd()), w = Math.min(.007, len * .008) * shake; let p = A;
    for (let i = 1; i <= n; i++) {
      const q = A.clone().addScaledVector(d, len * i / n);
      if (i < n) q.addScaledVector(u, w * 2 * (i % 2 ? 1 : -1)).add(V(rnd(), rnd(), rnd()).multiplyScalar(w));
      pen.push(p.x, p.y, p.z, q.x, q.y, q.z); p = q;
    }
  }
  const poly = (pts, m, pen, closed) => { const q = pts.map(p => p.clone().applyMatrix4(m)); for (let i = 0; i < q.length - (closed ? 0 : 1); i++) { const a = q[i], b = q[(i + 1) % q.length]; pen.push(a.x, a.y, a.z, b.x, b.y, b.z); } };
  const mat = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1));
  function solid(geo, m, material = paper) { const o = new THREE.Mesh(geo, material); o.applyMatrix4(m); o.castShadow = casts; o.receiveShadow = true; scene.add(o); return o; }
  function box(w, h, d, m, pen = bold, material) {      // m places the box centre
    solid(new THREE.BoxGeometry(w, h, d), m, material);
    const c = (i, j, k) => V(i * w / 2, j * h / 2, k * d / 2).applyMatrix4(m), S = [-1, 1];
    for (const a of S) for (const b of S) { stroke(c(-1, a, b), c(1, a, b), pen); stroke(c(a, -1, b), c(a, 1, b), pen); stroke(c(a, b, -1), c(a, b, 1), pen); }
  }
  function cushion(w, h, d, r, m, pen = bold) {         // rounded in its own XY plane
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -d / 2); solid(g, m);
    const P = s.getPoints(6); for (const z of [-d / 2, d / 2]) poly(P.map(p => V(p.x, p.y, z)), m, pen, true);
    const q = new THREE.Quaternion().setFromRotationMatrix(m), at = (a, b, t, z, o = 0) => V(a * (w / 2 - r) + a * Math.cos(t) * (r + o), b * (h / 2 - r) + b * Math.sin(t) * (r + o), z).applyMatrix4(m);
    const turn = (a, b, z) => { let was = null; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI / 2, f = V(a * Math.cos(t), b * Math.sin(t), 0).applyQuaternion(q).dot(EYE.clone().sub(at(a, b, t, z))) > 0; if (was !== null && f !== was) return t; was = f; } return null; };
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const t0 = turn(a, b, -d / 2), t1 = turn(a, b, d / 2); if (t0 ?? t1 ?? null) stroke(at(a, b, t0 ?? t1, -d / 2, .002), at(a, b, t1 ?? t0, d / 2, .002), pen, 0); }
  }
  function tube(r1, r2, h, x, y, z, pen = bold, material) { // upright, y is the base
    const N = Math.max(r1, r2) > .2 ? 64 : 28; solid(new THREE.CylinderGeometry(r2, r1, h, N), mat(x, y + h / 2, z), material);
    const ring = r => Array.from({ length: N }, (_, i) => V(Math.cos(i / N * 2 * Math.PI) * r, 0, Math.sin(i / N * 2 * Math.PI) * r));
    if (r1 > .02) poly(ring(r1), mat(x, y, z), pen, true); if (r2 > .02) poly(ring(r2), mat(x, y + h, z), pen, true);
    const t = Math.atan2(EYE.z - z, EYE.x - x);
    for (const s of [-1, 1]) { const a = t + s * Math.PI / 2; stroke(V(x + Math.cos(a) * r1, y, z + Math.sin(a) * r1), V(x + Math.cos(a) * r2, y + h, z + Math.sin(a) * r2), pen, 0); }
  }
  function outline(geo, m, pen = bold) {                // the edge where a soft shape turns away from the viewer
    const p = geo.attributes.position, ix = geo.index.array, P = Array.from({ length: p.count }, (_, i) => V(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m)), seen = new Map();
    for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [P[ix[i]], P[ix[i + 1]], P[ix[i + 2]]], n = b.clone().sub(a).cross(c.clone().sub(a)); if (n.lengthSq() < 1e-16) continue; const f = n.dot(EYE.clone().sub(a)) > 0;
      for (const [u, v] of [[0, 1], [1, 2], [2, 0]]) { const g = ix[i + u], h = ix[i + v], k = Math.min(g, h) + '_' + Math.max(g, h); if (seen.has(k)) { if (seen.get(k) !== f) pen.push(P[g].x, P[g].y, P[g].z, P[h].x, P[h].y, P[h].z); } else seen.set(k, f); } }
  }
  function pillow(w, h, t, m) {                         // puffed in the middle, pinched corners, a dent pressed into the top
    const N = 30, at = (u, v, side) => V(u * w / 2 * (1 - .13 * (1 - v * v)), v * h / 2 * (1 - .11 * (1 - u * u)) - (v > 0 ? .055 * v ** 3 * Math.exp(-((u / .34) ** 2)) : 0), side * t / 2 * ((1 - u * u) * (1 - v * v)) ** .42);
    for (const side of [1, -1]) {
      const pos = [], idx = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const p = at(Math.sin((i / N - .5) * Math.PI), Math.sin((j / N - .5) * Math.PI), side); pos.push(p.x, p.y, p.z); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; side > 0 ? idx.push(a, b, d, a, d, c) : idx.push(a, d, b, a, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); solid(g, m); outline(g, m);
    }
    const K = 26, seam = []; for (const f of [k => [k, -1], k => [1, k], k => [-k, 1], k => [-1, -k]]) for (let i = 0; i < K; i++) seam.push(at(...f(-1 + 2 * i / K), 0)); poly(seam, m, bold, true);
    const fold = pts => { const q = []; for (let i = 0; i <= 10; i++) { const k = i / 10, [a, b, c] = pts, u = (1 - k) ** 2 * a[0] + 2 * k * (1 - k) * b[0] + k * k * c[0], v = (1 - k) ** 2 * a[1] + 2 * k * (1 - k) * b[1] + k * k * c[1]; q.push(at(u, v, 1).add(V(0, 0, .003))); } poly(q, m, thin); };
    for (const a of [-1, 1]) for (const b of [-1, 1]) { fold([[a * .95, b * .94], [a * .84, b * .74], [a * .66, b * .62]]); fold([[a * .9, b * .96], [a * .7, b * .84], [a * .5, b * .8]]); fold([[a * .96, b * .88], [a * .86, b * .66], [a * .8, b * .46]]); }
    fold([[-.02, .97], [-.03, .7], [-.16, .42]]); fold([[.05, .97], [.09, .74], [.2, .56]]); fold([[-.12, .95], [-.2, .8], [-.36, .7]]);
  }
  function football(x, z, R) {                          // a real ball: 12 black patches, stitched seams, shaded away from the window
    const m = mat(x, R, z, .55, .42, .2), g = new THREE.SphereGeometry(R, 48, 32), away = SUN.clone().normalize().applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(m).invert());
    const tone = geo => { const p = geo.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = V(p.getX(i), p.getY(i), p.getZ(i)).normalize().dot(away), f = 1 - .42 * THREE.MathUtils.smoothstep(k, -.25, .85); c.push(f, f, f); } geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); };
    tone(g); const skin = paper.clone(); skin.vertexColors = true; solid(g, m, skin);
    const f = (1 + Math.sqrt(5)) / 2, C = []; for (const a of [-1, 1]) for (const b of [-f, f]) C.push(V(0, a, b), V(a, b, 0), V(b, 0, a)); C.forEach(v => v.normalize());
    const near = C.map(a => C.filter(b => b !== a && a.distanceTo(b) < 1.1)), arc = (a, b, n, k) => Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n).normalize().multiplyScalar(R * k));
    const ink = new THREE.MeshLambertMaterial({ color: 0x2b2b2b, side: THREE.DoubleSide });
    C.forEach((c, i) => {
      const e = near[i][0].clone().sub(c).projectOnPlane(c).normalize(), e2 = c.clone().cross(e), ang = b => Math.atan2(b.clone().sub(c).dot(e2), b.clone().sub(c).dot(e));
      const five = near[i].slice().sort((a, b) => ang(a) - ang(b)).map(b => c.clone().lerp(b, 1 / 3).normalize()), pos = [];
      five.forEach((a, k) => { const b = five[(k + 1) % 5], S = 6, pt = (r1, t) => c.clone().lerp(a.clone().lerp(b, t), r1).normalize().multiplyScalar(R * 1.004); for (let y = 0; y < S; y++) for (let t = 0; t < S; t++) { const A = pt(y / S, t / S), B = pt((y + 1) / S, t / S), D = pt((y + 1) / S, (t + 1) / S), E = pt(y / S, (t + 1) / S); for (const v of [A, B, D, A, D, E]) pos.push(v.x, v.y, v.z); } poly(arc(a, b, 5, 1.007), m, thin); });
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.computeVertexNormals(); const o = new THREE.Mesh(pg, ink); o.applyMatrix4(m); scene.add(o);
      near[i].forEach(b => { if (C.indexOf(b) > i) poly(arc(c.clone().lerp(b, 1 / 3), c.clone().lerp(b, 2 / 3), 5, 1.007), m, thin); });
    });
    const o = V(x, R, z), to = EYE.clone().sub(o), D = to.length(); to.normalize(); const c0 = o.clone().addScaledVector(to, R * R / D), rr = R * Math.sqrt(1 - (R / D) ** 2) * 1.004, u = to.clone().cross(V(0, 1, 0)).normalize(), v = u.clone().cross(to);
    poly(Array.from({ length: 64 }, (_, i) => c0.clone().addScaledVector(u, Math.cos(i / 32 * Math.PI) * rr).addScaledVector(v, Math.sin(i / 32 * Math.PI) * rr)), new THREE.Matrix4(), bold, true);
  }
  function rod(a, b, R, pen = bold) {                   // a round bar between any two points
    const d = b.clone().sub(a), L = d.length(); d.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), mid = a.clone().lerp(b, .5); solid(new THREE.CylinderGeometry(R, R, L, 28), new THREE.Matrix4().compose(mid, q, V(1, 1, 1)));
    const u = V(1, 0, 0).applyQuaternion(q), v = V(0, 0, 1).applyQuaternion(q); for (const p of [a, b]) poly(Array.from({ length: 28 }, (_, i) => p.clone().addScaledVector(u, Math.cos(i / 14 * Math.PI) * R).addScaledVector(v, Math.sin(i / 14 * Math.PI) * R)), new THREE.Matrix4(), pen, true);
    const side = EYE.clone().sub(mid).cross(d).normalize().multiplyScalar(R); for (const s of [-1, 1]) stroke(a.clone().addScaledVector(side, s), b.clone().addScaledVector(side, s), pen, 0);
  }
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = gl.capabilities.getMaxAnisotropy(); return t; };
  function drawn(w, h, res, x, y, z, draw) {            // hand-drawn cut-out facing the viewer, y is the base
    const c = document.createElement('canvas'); c.width = w * res; c.height = h * res; const g = c.getContext('2d'); g.scale(res / 100, res / 100); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#000';
    draw(g, w * 100, h * 100);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, alphaTest: .04, shadowSide: THREE.DoubleSide })); o.castShadow = true;
    o.position.set(x, y + h / 2, z); o.rotation.y = Math.atan2(EYE.x - x, EYE.z - z); scene.add(o); return o;
  }

  // ---------- the four walls ----------
  const wall = (w, h, m, material = paper) => solid(new THREE.PlaneGeometry(w, h), m, material);
  wall(W, D, mat(W / 2, 0, D / 2, 0, -Math.PI / 2), boards); wall(W, D, mat(W / 2, H, D / 2, 0, Math.PI / 2), ceiling);
  wall(W, H, mat(W / 2, H / 2, 0)); wall(W, H, mat(W / 2, H / 2, D, Math.PI)); wall(D, H, mat(0, H / 2, D / 2, Math.PI / 2)); wall(D, H, mat(W, H / 2, D / 2, -Math.PI / 2));
  const C = [[0, 0], [W, 0], [W, D], [0, D]];
  C.forEach(([x, z], i) => { const [u, v] = C[(i + 1) % 4]; for (const y of [0, H]) stroke(V(x, y, z), V(u, y, v)); stroke(V(x, 0, z), V(x, H, z)); });
  stroke(V(0, .11, .004), V(W, .11, .004), thin); stroke(V(W - .004, .11, 0), V(W - .004, .11, D), thin); stroke(V(.004, .11, 0), V(.004, .11, D), thin);
  for (let i = 1; i < 9; i++) { const z = i * D / 9; let x = 0; while (x < W) { const l = .9 + (rnd() + .5) * 1.5; stroke(V(x + .06, .002, z), V(Math.min(W, x + l), .002, z), thin, 0); x += l + .1; } }

  // window on the left wall, door on the wall behind
  shake = .22;                                         // seen almost edge-on, so a wobble looks like a bend
  { const z0 = 1.3, z1 = 2.9, y0 = .95, y1 = 2.3, zm = 2.1, ym = 1.62, t = .07, my = (y0 + y1) / 2; // t matches the gaps between the patches of sun on the floor
    solid(new THREE.PlaneGeometry(z1 - z0, y1 - y0), mat(.014, my, zm, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); // bright glass
    for (const z of [z0 + t / 2, z1 - t / 2]) box(.045, y1 - y0, t, mat(.035, my, z));
    for (const y of [y0 + t / 2, y1 - t / 2]) box(.045, t, z1 - z0 - 2 * t, mat(.035, y, zm));
    box(.03, y1 - y0 - 2 * t, .05, mat(.028, my, zm)); for (const s of [-1, 1]) box(.03, .05, (z1 - z0) / 2 - t - .025, mat(.028, ym, zm + s * ((z1 - z0) / 4 - t / 2 + .0125)));
    for (const z of [1.5, 2.25]) for (const y of [1.12, 1.76]) for (const k of [0, .11]) stroke(V(.018, y, z + .34 - k), V(.018, y + .3, z + .08 - k), thin, 0); // glints
    box(.17, .05, z1 - z0 + .2, mat(.097, y0 - .025, zm)); box(.03, .07, z1 - z0 + .1, mat(.027, y0 - .085, zm)); }
  { const f = D - .032, x0 = 3.03, x1 = 3.97, h = 2.08;  // f is the front of the door
    box(x1 - x0, h, .02, mat((x0 + x1) / 2, h / 2, D - .022));
    for (const x of [x0 - .04, x1 + .04]) box(.08, h + .08, .03, mat(x, (h + .08) / 2, D - .027)); box(x1 - x0, .08, .03, mat((x0 + x1) / 2, h + .04, D - .027));
    for (const [y0, y1] of [[.2, .86], [1.14, 1.9]]) for (const [k, pen] of [[0, bold], [.035, thin]]) poly([[x0 + .15 + k, y0 + k], [x1 - .15 - k, y0 + k], [x1 - .15 - k, y1 - k], [x0 + .15 + k, y1 - k]].map(([x, y]) => V(x, y, f - .003)), new THREE.Matrix4(), pen, true);
    const kx = x0 + .1, ky = 1, ball = new THREE.SphereGeometry(.036, 28, 20), at = new THREE.Matrix4().compose(V(kx, ky, f - .066), new THREE.Quaternion(), V(1, 1, .8)); // plate, neck, round knob
    rod(V(kx, ky, f), V(kx, ky, f - .01), .04); rod(V(kx, ky, f - .01), V(kx, ky, f - .045), .014); solid(ball, at); outline(ball, at); }

  shake = 1;
  // the wall stops the sun everywhere but the four panes, so the light lands on the wall opposite
  { const sh = new THREE.Shape([[-1, -1], [D + 1, -1], [D + 1, H + 1], [-1, H + 1]].map(([z, y]) => new THREE.Vector2(z, y)));
    for (const [y0, y1] of [[1.02, 1.595], [1.645, 2.23]]) for (const [z0, z1] of [[1.37, 2.075], [2.125, 2.83]]) sh.holes.push(new THREE.Path([[z0, y0], [z0, y1], [z1, y1], [z1, y0]].map(([z, y]) => new THREE.Vector2(z, y))));
    const o = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); o.applyMatrix4(new THREE.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0))); o.position.x = -.05; o.castShadow = true; scene.add(o); }
  casts = true;

  // ---------- places a project can live ----------
  const slots = {}, hits = [], bySlot = Object.fromEntries(PROJECTS.map(p => [p.slot, p]));
  function place(slot, w, h, m, frame) {               // m places the cover, facing its own +z
    const p = bySlot[slot]; let c;
    if (p) { c = paint(p); const r = c.width / c.height; if (w / h > r) w = h * r; else h = w / r; }
    else { c = document.createElement('canvas'); c.width = 1000; c.height = Math.round(1000 * h / w); incomingCover(c.getContext('2d'), c.width, c.height); }
    frame?.(w, h, m);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), p ? new THREE.MeshBasicMaterial({ map: tex(c) }) : new THREE.MeshLambertMaterial({ map: tex(c) })); o.receiveShadow = !p; o.applyMatrix4(m); scene.add(o);
    const e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => V(a * w / 2, b * h / 2, .003).applyMatrix4(m)); e.forEach((q, i) => stroke(q, e[(i + 1) % 4], bold, .006));
    if (p) {
      const n = V(0, 0, 1).transformDirection(m), at = V(0, 0, 0).applyMatrix4(m); slots[p.id] = { mesh: o, at, n, size: Math.max(w, h), label: p.title };
      const hit = new THREE.Mesh(new THREE.PlaneGeometry(w + .16, h + .16), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); hit.applyMatrix4(m); hit.userData.id = p.id; scene.add(hit); hits.push(hit);
    }
  }
  const nudge = (m, z) => m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, z));
  const framed = (w, h, m) => box(w + .11, h + .11, .045, nudge(m, -.026));
  const booked = t => (w, h, m) => box(w, h, t, nudge(m, -t / 2 - .002));
  const screen = (w, h, m) => { box(w + .06, h + .06, .05, nudge(m, -.028)); };

  // desk, two monitors, keyboard, mug, drawers
  const dz = .42, top = .74;
  box(2.75, .05, .78, mat(2.78, top - .025, dz));
  for (const [x, z] of [[1.46, .09], [1.46, .75]]) box(.05, top - .05, .05, mat(x, (top - .05) / 2, z));
  box(.5, top - .05, .68, mat(3.86, (top - .05) / 2, dz)); for (const y of [.23, .46]) stroke(V(3.61, y, .765), V(4.11, y, .765)); for (const y of [.12, .345, .58]) stroke(V(3.8, y, .77), V(3.92, y, .77));
  const mon = (x, ry, slot, w, h) => { const cy = top + .2 + h / 2; tube(.13, .13, .015, x, top, .3); box(.05, .26, .03, mat(x, top + .14, .25)); place(slot, w, h, mat(x, cy, .33, ry), screen); };
  mon(2.02, -.06, 'monitorLeft', 1.02, .62); mon(2.98, -.3, 'monitorRight', .8, .5);
  box(.44, .02, .15, mat(2.12, top + .012, .62, .05), thin); for (let i = -1; i < 2; i++) stroke(V(1.93, top + .026, .62 + i * .035), V(2.31, top + .026, .6 + i * .035), thin, 0);
  tube(.04, .045, .1, 1.58, top, .55); tube(.05, .05, .012, 3.5, top, .6, thin);

  // pictures above the desk
  place('wallSmallA', .78, .58, mat(1.72, 2.07, .05), framed);
  place('wallSmallB', .62, .78, mat(3.02, 2.05, .05), framed);

  // shelf in the far corner, with one book facing out
  { const x = 4.86, w = 1.0, h = 1.95, d = .34; for (const s of [-1, 1]) box(.04, h, d, mat(x + s * w / 2, h / 2, d / 2)); solid(new THREE.PlaneGeometry(w, h), mat(x, h / 2, .02));
    for (const y of [.06, .5, .94, 1.42, 1.93]) box(w, .035, d, mat(x, y, d / 2));
    const row = (y, x0, x1, hh) => { let u = x0; while (u < x1 - .03) { const t = .035 + (rnd() + .5) * .035, q = hh * (.82 + (rnd() + .5) * .2); box(t, q, .2, mat(u + t / 2, y + q / 2, .17), thin); u += t + .003; } };
    row(.52, 4.4, 5.1, .32); row(.96, 4.85, 5.32, .34); row(.08, 4.75, 5.3, .3); row(1.44, 4.42, 4.72, .33);
    place('shelfBook', .3, .38, mat(4.62, 1.155, .27, 0, -.1), booked(.03)); tube(.07, .09, .13, 5.14, 1.44, .18); }

  // couch on the right wall: frame, arms, two seat and two back cushions, with a line wherever two parts meet
  { const z = 2.55, F = -Math.PI / 2, seat = .555, back = 5.22;
    cushion(2.3, .3, .8, .04, mat(5.07, .27, z, F)); cushion(2.66, .58, .24, .09, mat(5.43, .61, z, F));
    for (const s of [-1, 1]) cushion(.24, .56, .66, .11, mat(4.98, .36, z + s * 1.21, F));
    for (const s of [-1, 1]) cushion(1.09, .15, back - 4.68, .055, mat((back + 4.68) / 2, .48, z + s * .547, F));
    for (const s of [-1, 1]) cushion(1.09, .42, .12, .08, mat(back + .06, .75, z + s * .547, F));
    stroke(V(back - .002, seat + .003, z - 1.09), V(back - .002, seat + .003, z + 1.09), bold, 0);
    for (const s of [-1, 1]) stroke(V(4.7, seat + .002, z + s * 1.089), V(back, seat + .002, z + s * 1.089), bold, 0);
    for (const x of [4.74, 5.45]) for (const s of [-1, 1]) box(.05, .1, .05, mat(x, .05, z + s * 1.2));
    pillow(.47, .44, .2, mat(5.075, .765, z - .74, F + .3, -.3, .06));
    place('couchBook', .5, .66, mat(W - .53, .885, z + .22, F - .28, -.3), booked(.05)); }
  place('wallBig', 1.5, 1.06, mat(W - .05, 1.98, 2.45, -Math.PI / 2), framed);
  // the same sunlight carries on across the picture
  { const b = new THREE.Box3().setFromObject(slots[bySlot.wallBig?.id]?.mesh ?? new THREE.Object3D());
    if (!b.isEmpty()) for (const [y0, y1] of [[1.02, 1.595], [1.645, 2.23]]) for (const [z0, z1] of [[1.37, 2.075], [2.125, 2.83]]) {
      const a = Math.max(y0, b.min.y), c = Math.min(y1, b.max.y), d = Math.max(z0, b.min.z), e = Math.min(z1, b.max.z); if (a >= c || d >= e) continue;
      const o = new THREE.Mesh(new THREE.PlaneGeometry(e - d, c - a), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false })); o.applyMatrix4(mat(b.min.x - .002, (a + c) / 2, (d + e) / 2, -Math.PI / 2)); scene.add(o); } }

  // rug and coffee table with a magazine
  { const m = mat(3.72, .03, 2.75); const R = (a, b) => Array.from({ length: 110 }, (_, i) => V(Math.cos(i / 55 * Math.PI) * a, 0, Math.sin(i / 55 * Math.PI) * b));
    const s = new THREE.Mesh(new THREE.CircleGeometry(1, 110), paper); s.scale.set(1.05, 1.25, 1); s.rotation.x = -Math.PI / 2; s.position.set(3.72, .024, 2.75); s.receiveShadow = true; scene.add(s); poly(R(1.05, 1.25), m, bold, true); poly(R(.95, 1.15), m, thin, true);
    tube(.46, .46, .04, 3.72, .36, 2.75); for (let i = 0; i < 3; i++) { const a = i * 2.09 + .5; const lx = 3.72 + Math.cos(a) * .32, lz = 2.75 + Math.sin(a) * .32; tube(.036, .036, .016, lx, .028, lz); tube(.021, .026, .316, lx, .044, lz); }
    place('tableBook', .44, .58, mat(3.66, .432, 2.8, -.72, -Math.PI / 2), booked(.025)); }

  // easel near the right, facing the viewer
  { const x = 4.35, z = 4.45, ry = Math.atan2(EYE.x - x, EYE.z - z), m = mat(x, 0, z, ry), q = (a, b, c) => V(a, b, c).applyMatrix4(m);
    const leg = (a, b) => { const d = b.clone().sub(a), L = d.length(), k = new THREE.Matrix4().compose(a.clone().addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1)); box(.035, L, .035, k); };
    leg(q(-.36, 0, .1), q(-.05, 1.72, -.12)); leg(q(.36, 0, .1), q(.05, 1.72, -.12)); leg(q(0, 0, -.55), q(0, 1.62, -.14)); box(.8, .045, .1, m.clone().multiply(mat(0, .72, .05)));
    place('easel', .72, .72, m.clone().multiply(mat(0, 1.11, .035, 0, -.12)), booked(.03)); }

  // picture not hung yet, leaning under the window side of the back wall
  place('floorFrame', .56, .74, mat(.78, .42, .2, 0, -.16), framed);

  // lamp, plant, ball
  { casts = false; const from = scene.children.length;   // the lamp throws no shadow and has none on it
    tube(.002, .002, .55, 2.9, H - .55, 2.75, thin); tube(.3, .09, .24, 2.9, H - .79, 2.75);
    for (const o of scene.children.slice(from)) if (o.isMesh && o.material === paper) o.material = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    casts = true; }
  drawn(.9, 1.5, 700, 5.12, 0, .78, (g, w, h) => {
    g.lineWidth = 1.5; const leaf = (a, l, k) => { g.save(); g.translate(w / 2, h - 34); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-k, -l * .6, 0, -l); g.quadraticCurveTo(k, -l * .6, 0, 0); g.fill(); g.stroke(); g.lineWidth = .8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * .86); g.stroke(); g.restore(); g.lineWidth = 1.5; };
    [[-.5, 70, 15], [.52, 74, 15], [-.24, 96, 17], [.27, 92, 17], [0, 108, 18], [-.72, 46, 12], [.74, 48, 12]].forEach(a => leaf(...a));
    g.fillStyle = '#000'; g.beginPath(); g.moveTo(w / 2 - 17, h - 36); g.lineTo(w / 2 + 17, h - 36); g.lineTo(w / 2 + 13, h - 2); g.lineTo(w / 2 - 13, h - 2); g.closePath(); g.fill();
  });
  football(1.72, 1.92, .125);

  // ---------- me, turned round from the desk ----------
  const px = 3.12, pz = 1.45;
  const person = drawn(1.1, 1.45, 900, px, 0, pz, drawMe);
  slots.about = { mesh: person, at: V(px, .98, pz), n: V(EYE.x - px, 0, EYE.z - pz).normalize(), size: .95, label: 'About me' };
  { const t = new THREE.Mesh(new THREE.PlaneGeometry(.72, 1.4), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); t.position.set(px, .72, pz); t.rotation.copy(person.rotation); t.userData.id = 'about'; scene.add(t); hits.push(t); }

  // ink everything
  const pens = [[bold, 2.3], [thin, 1]].map(([pts, w]) => { const g = new LineSegmentsGeometry(); g.setPositions(pts); const m = new LineMaterial({ color: 0, linewidth: w }); scene.add(new LineSegments2(g, m)); return [m, w]; });

  // ---------- looking around ----------
  const base = -Math.PI / 4, view = { yaw: base, pitch: -.13, pos: EYE.clone(), fov: 50 };
  let limit = .4, homeFov = 50, saved = null, anim = 0, busy = false, queued = false;
  const draw = () => { queued = false; cam.position.copy(view.pos); cam.rotation.set(view.pitch, view.yaw, 0); if (cam.fov !== view.fov) { cam.fov = view.fov; cam.updateProjectionMatrix(); } gl.render(scene, cam); };
  const need = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let first = true;
  function size() {
    const w = innerWidth, h = innerHeight, a = w / h; gl.setSize(w, h, false); cam.aspect = a;
    homeFov = a > 1 ? clamp(2 * Math.atan(Math.tan(.74) / a) * 180 / Math.PI, 42, 72) : clamp(56 + (1 - a) * 28, 56, 72);
    const half = Math.atan(Math.tan(homeFov * Math.PI / 360) * a); limit = Math.max(.3, 1.12 - half);
    if (!busy && !saved) { view.fov = homeFov; if (first && a < 1) view.yaw = -.49; view.yaw = clamp(view.yaw, base - limit, base + limit); }
    first = false; pens.forEach(([m, lw]) => { m.resolution.set(w, h); m.linewidth = lw * (w < 600 ? .8 : 1); }); cam.updateProjectionMatrix(); need();
  }
  addEventListener('resize', size); size();
  function tween(to, ms) {
    cancelAnimationFrame(anim); const from = { ...view, pos: view.pos.clone() }, t0 = performance.now(); busy = true;
    return new Promise(done => { let over = false; const end = () => { if (over) return; over = true; busy = false; view.yaw = to.yaw; view.pitch = to.pitch; view.fov = to.fov; view.pos.copy(to.pos); draw(); done(); };
      const step = now => { if (over) return; const k = ms ? clamp((now - t0) / ms, 0, 1) : 1, e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; if (k >= 1) return end();
        for (const f of ['yaw', 'pitch', 'fov']) view[f] = from[f] + (to[f] - from[f]) * e; view.pos.lerpVectors(from.pos, to.pos, e); draw(); anim = requestAnimationFrame(step); };
      ms ? (anim = requestAnimationFrame(step), setTimeout(end, ms + 250)) : end(); });
  }
  const api = {
    async flyTo(id, ms) {
      const s = slots[id]; saved ??= { yaw: view.yaw, pitch: view.pitch }; hover(null);
      const pos = s.at.clone().addScaledVector(s.n, s.size * (cam.aspect < 1 ? 1.9 : 1.45)); pos.y = clamp(pos.y, .4, H - .2);
      const d = s.at.clone().sub(pos), yaw = Math.atan2(-d.x, -d.z), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
      await tween({ yaw, pitch, pos, fov: 50 }, ms);
      s.mesh.geometry.computeBoundingBox(); const b = s.mesh.geometry.boundingBox, X = [], Y = [];
      for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { const q = V(x, y, 0).applyMatrix4(s.mesh.matrixWorld).project(cam); X.push((q.x + 1) / 2 * innerWidth); Y.push((1 - q.y) / 2 * innerHeight); }
      const c = v => Math.max(0, v); return { l: c(Math.min(...X)), r: c(innerWidth - Math.max(...X)), t: c(Math.min(...Y)), b: c(innerHeight - Math.max(...Y)) };
    },
    home(ms) { const s = saved ?? { yaw: base, pitch: -.13 }; saved = null; return tween({ ...s, yaw: clamp(s.yaw, base - limit, base + limit), pos: EYE, fov: homeFov }, ms); },
    spots() { return Object.fromEntries(Object.entries(slots).map(([k, s]) => { const q = s.at.clone().project(cam); return [k, [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]]; })); }
  };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const pick = e => { ptr.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ptr, cam); return ray.intersectObjects(hits)[0]?.object.userData.id ?? null; };
  function hover(id, e) { canvas.classList.toggle('on', !!id); tip.hidden = !id; if (id) { tip.textContent = slots[id].label; tip.style.transform = `translate(${clamp(e.clientX + 16, 8, innerWidth - tip.offsetWidth - 8)}px,${clamp(e.clientY + 18, 8, innerHeight - 60)}px)`; } }
  let down = null;
  canvas.addEventListener('pointerdown', e => { if (busy || down) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, far: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', e => {
    if (busy) return;
    if (!down) { if (e.pointerType === 'mouse') hover(pick(e), e); return; }
    if (e.pointerId !== down.id) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y; down.far = Math.max(down.far, Math.hypot(dx, dy)); if (down.far < 7) return;
    hover(null); canvas.classList.add('drag'); const k = view.fov * Math.PI / 180 / innerHeight;
    view.yaw = clamp(down.yaw + dx * k, base - limit, base + limit); view.pitch = clamp(down.pitch + dy * k, -.5, .22); need();
  });
  const up = e => { if (!down || e.pointerId !== down.id) return; const tap = down.far < 7 && e.type === 'pointerup'; down = null; canvas.classList.remove('drag'); if (tap && !busy) { const id = pick(e); if (id) onOpen(id); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { if (!down) hover(null); });
  window.studio = api; draw(); return api;
}

function drawMe(g) { // units are centimetres, 110 wide by 145 tall
  const path = (d, fill = '#fff', lw = 1.5) => { const p = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(p); } if (lw) { g.lineWidth = lw; g.stroke(p); } };
  const SKIN = '#d79b68', SHIRT = '#1f5c3a', PANTS = '#dcc49a';
  // chair
  path('M34 50 Q33 40 43 39 L68 39 Q78 40 77 50 L74 88 L37 88 Z');
  path('M53 106 L57 106 L57 124 L53 124 Z', '#000'); path('M55 122 L29 133 M55 122 L82 133 M55 122 L45 138 M55 122 L67 138', null, 3);
  for (const [x, y] of [[28, 135], [83, 135], [44, 140], [68, 140]]) path(`M${x - 2.6} ${y} a2.6 2.6 0 1 0 5.2 0 a2.6 2.6 0 1 0 -5.2 0`, '#000', 0);
  path('M30 96 Q29 105 37 106 L74 106 Q82 105 80 96 Z');
  path('M80 92 L80 76 M75 75 L88 75', null, 3);
  // trousers, one shape per leg, then shoes
  path('M42 84 Q33 88 33.4 97 L37.5 130 L50.5 130 L53 103 Q55 97 55 86 Z', PANTS); path('M68 84 Q78 88 77.6 97 L74 130 L61 130 L58 103 Q55.4 97 55 86 Z', PANTS);
  path('M39 101 Q44 104 50 100.6 M61 100.6 Q67 104 73 101 M46 108 L46.6 124 M65.6 108 L65 124', null, .8);
  path('M36.6 129 L51.4 129 L52.4 136 Q43 139.4 32.4 136.4 Q31.6 132 36.6 129 Z M60.4 129 L74.8 129 Q80 132 79.4 136.4 Q69 139.4 59.6 136 Z', '#0f3320');
  path('M32.4 136 Q43 139 52.4 135.6 L52.4 138.6 Q43 142 32.4 139 Z M59.6 135.6 Q69 139 79.4 136 L79.4 139 Q69 142 59.6 138.6 Z', '#000', .5);
  // waving arm (behind the shirt sleeve)
  path('M29 69 Q25 72 22 68 L15 48 L21.5 45.5 L29 59 L33 58 L36 65 Z', SKIN);
  path('M15.4 48.4 Q11 44 12 39 Q9 33 10.6 32.4 Q12.4 32 13.6 37 Q12.6 29.6 14.4 29.2 Q16.4 29 17 36 Q17.4 29.4 19.2 29.8 Q20.8 30.4 20 37 Q21.6 32.6 23 33.4 Q24.2 34.4 22.4 40 Q22.6 44 21.6 46 Z', SKIN);
  path('M5.5 36 Q3.6 40 5.4 44 M28 32 Q30.6 36 29.4 40', null, 1.1);
  // neck and shirt
  path('M49.5 37 L49.5 47 Q55 52 60.5 47 L60.5 37 Z', SKIN);
  path('M48 45.5 Q40 47 36.5 50 Q32 54 29 60 L35.5 68 L40.5 63 L41 88 Q55 92 69 88 L69.5 63 L73 70 L81 66 Q78 53 73.5 50 Q70 47 62 45.5 Q55 55 48 45.5 Z', SHIRT);
  path('M48.4 46 L51 54 L55 50.4 L59 54 L61.6 46 M55 51 L55 63', null, 1); path('M40.6 63 L41.5 57 M69.4 63 L68.6 57', null, .9);
  path('M54.4 57 a.6 .6 0 1 0 1.2 0 a.6 .6 0 1 0 -1.2 0', '#fff', 0);
  // resting arm
  path('M74 70 L80.6 66.6 Q84 76 82 82 L71 93 L66 88 L75 79 Z', SKIN); path('M71.4 92.6 Q66 97 61.4 96 Q59 94.6 61 92.6 Q59.6 90.6 63 89 L66.4 87.6 Z', SKIN);
  // head: centre-parted hair as in the photo
  path('M43.4 27 Q40.4 25.4 40.6 29.4 Q41.2 34 44.4 33.6 M66.6 27 Q69.6 25.4 69.4 29.4 Q68.8 34 65.6 33.6', SKIN);
  path('M43.6 22 Q43 34 47.4 39 Q51.6 43.6 55 43.6 Q58.4 43.6 62.6 39 Q67 34 66.4 22 Q64 12 55 12 Q46 12 43.6 22 Z', SKIN);
  path('M43.4 29 Q40.4 24 41 17.6 Q42 9.4 49 7 Q55 4.4 61.6 7 Q68.6 9.6 69.2 17.6 Q69.6 24 66.6 29 Q66.4 23.4 63.4 20 Q58.4 18.4 55.4 12.8 Q52.4 19 46.8 20.4 Q43.8 23.6 43.4 29 Z', '#000', .8);
  g.strokeStyle = '#fff'; path('M54.8 8.4 Q50 9.6 47 14 M56.4 8.4 Q61 10 63.8 14.4', null, .7); g.strokeStyle = '#000';
  path('M47.6 25 Q50 23.4 52.4 24.8 M57.6 24.8 Q60 23.4 62.4 25', null, 1.3);
  path('M49.2 28.6 a1 1.25 0 1 0 2 0 a1 1.25 0 1 0 -2 0 M58.8 28.6 a1 1.25 0 1 0 2 0 a1 1.25 0 1 0 -2 0', '#000', 0);
  path('M55 29 Q53.6 32.4 55.6 32.8', null, .9); path('M50 35 Q55 40.6 60 35 Q55 36.4 50 35 Z', '#fff', 1);
  // the side turned away from the window, over whatever is already drawn
  g.globalCompositeOperation = 'source-atop'; const shade = 'rgba(0,0,0,.2)';
  path('M60 10 Q67.6 26 57.6 43.8 L50 47.6 Q57 51.6 61.4 46.2 Q64 66 61.6 90 L88 92 L90 40 L72 34 L72 8 Z', shade, 0);
  path('M46.8 92 L45.6 129 L51 129 L55.6 92 Z M70.8 92 L69 129 L76 129 L80 92 Z M44.6 129 L44.6 138 L53 138 L53 129 Z M70.6 129 L70.6 138 L81 138 L81 129 Z', shade, 0);
  path('M22.4 68.4 Q25.6 71.6 29.4 68.6 L36 64.6 L34 61.4 L27.4 65 Z', shade, 0);
  g.globalCompositeOperation = 'source-over';
}
