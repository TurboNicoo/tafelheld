// Echte 3D-bekers en een 3D-prijzenkast (three.js, lokaal in vendor/). Wordt dynamisch geladen.
import * as T from './vendor/three-lite.js';

const TIERS = {
  brons: { color: 0xd98a4e, rough: 0.28 },
  zilver: { color: 0xe6ebf2, rough: 0.16 },
  goud: { color: 0xffc22e, rough: 0.14 },
  diamant: { color: 0x9fe6ff, rough: 0.05 },
};

// Omgevingslicht (reflecties) hoort bij één WebGL-context: per renderer apart maken.
const envs = new WeakMap();
function env(renderer) {
  if (envs.has(renderer)) return envs.get(renderer);
  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  pm.dispose(); envs.set(renderer, tex);
  return tex;
}

function plaqueTexture(text, locked) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 128);
  if (locked) { grd.addColorStop(0, '#4a4170'); grd.addColorStop(1, '#2f2952'); } else { grd.addColorStop(0, '#fff1b8'); grd.addColorStop(0.5, '#f5c542'); grd.addColorStop(1, '#c99212'); }
  g.fillStyle = grd; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = locked ? '#6d6399' : '#8a5f00'; g.lineWidth = 8; g.strokeRect(6, 6, 244, 116);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = locked ? '700 84px Fredoka, sans-serif' : '78px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  g.fillStyle = locked ? '#9d93c9' : '#000';
  g.fillText(locked ? '?' : text, 128, 70);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

const geoCache = {};
function geos() {
  if (geoCache.cup) return geoCache;
  // Profiel van de beker (van onder naar boven, x = straal)
  const P = [[0, 0.55], [0.12, 0.56], [0.2, 0.6], [0.3, 0.7], [0.38, 0.85], [0.43, 1.02], [0.46, 1.2], [0.47, 1.36], [0.5, 1.4], [0.5, 1.43], [0.44, 1.42], [0.42, 1.3], [0.4, 1.14], [0.35, 0.95], [0.27, 0.8], [0.15, 0.7], [0, 0.68]];
  geoCache.cup = new T.LatheGeometry(P.map(([x, y]) => new T.Vector2(x, y)), 64);
  const S = [[0, 0.16], [0.24, 0.16], [0.25, 0.19], [0.16, 0.24], [0.1, 0.3], [0.075, 0.36], [0.13, 0.4], [0.13, 0.44], [0.075, 0.47], [0.09, 0.53], [0.14, 0.56], [0, 0.57]];
  geoCache.stem = new T.LatheGeometry(S.map(([x, y]) => new T.Vector2(x, y)), 48);
  const curve = new T.CubicBezierCurve3(new T.Vector3(0.44, 1.28, 0), new T.Vector3(0.86, 1.34, 0), new T.Vector3(0.78, 0.84, 0), new T.Vector3(0.33, 0.8, 0));
  geoCache.handle = new T.TubeGeometry(curve, 40, 0.04, 14, false);
  geoCache.base = new T.BoxGeometry(0.66, 0.2, 0.5, 1, 1, 1);
  geoCache.plinth = new T.BoxGeometry(0.58, 0.04, 0.42);
  geoCache.plaque = new T.PlaneGeometry(0.4, 0.13);
  geoCache.gem = new T.OctahedronGeometry(0.09, 0);
  return geoCache;
}

// Eén beker als 3D-object. Hoogte ± 1.45, voet op y = 0.
export function buildTrophy(tier, emblem, locked = false) {
  const g = geos();
  const grp = new T.Group();
  const t = TIERS[tier] || TIERS.goud;
  const metal = locked
    ? new T.MeshPhysicalMaterial({ color: 0x3a3361, metalness: 0.55, roughness: 0.38, clearcoat: 0.6 })
    : new T.MeshPhysicalMaterial({ color: t.color, metalness: 1, roughness: t.rough, clearcoat: 0.5, clearcoatRoughness: 0.1, side: T.DoubleSide });
  if (tier === 'diamant' && !locked) Object.assign(metal, { metalness: 0.6, iridescence: 1, iridescenceIOR: 1.6, roughness: 0.04 });
  const wood = new T.MeshPhysicalMaterial({ color: locked ? 0x2a2440 : 0x3b2412, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.15 });
  const cup = new T.Mesh(g.cup, metal);
  const stem = new T.Mesh(g.stem, metal);
  const h1 = new T.Mesh(g.handle, metal);
  const h2 = new T.Mesh(g.handle, metal); h2.rotation.y = Math.PI;
  const base = new T.Mesh(g.base, wood); base.position.y = 0.08;
  const plinth = new T.Mesh(g.plinth, metal); plinth.position.y = 0.2;
  const plaque = new T.Mesh(g.plaque, new T.MeshStandardMaterial({ map: plaqueTexture(emblem, locked), metalness: locked ? 0.2 : 0.6, roughness: 0.35 }));
  plaque.position.set(0, 0.08, 0.252);
  grp.add(cup, stem, h1, h2, base, plinth, plaque);
  // Embleem voorop de beker
  const em = new T.Mesh(new T.CircleGeometry(0.17, 40), new T.MeshStandardMaterial({ map: emblemTexture(emblem, locked), transparent: true, metalness: 0.3, roughness: 0.4 }));
  em.position.set(0, 1.1, 0.475); em.rotation.x = -0.1;
  grp.add(em);
  if (tier === 'diamant' && !locked) {
    const gem = new T.Mesh(g.gem, new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, thickness: 0.3, ior: 2.4, iridescence: 1 }));
    gem.position.set(0, 1.62, 0); gem.scale.set(1, 1.5, 1); gem.userData.spin = true;
    grp.add(gem);
  }
  grp.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return grp;
}
function emblemTexture(emblem, locked) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2);
  const grd = g.createRadialGradient(100, 90, 10, 128, 128, 128);
  if (locked) { grd.addColorStop(0, '#5a5185'); grd.addColorStop(1, '#2f2952'); } else { grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#e9e2ff'); }
  g.fillStyle = grd; g.fill();
  g.lineWidth = 12; g.strokeStyle = locked ? '#6d6399' : 'rgba(120,90,0,.55)'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = locked ? '700 150px Fredoka, sans-serif' : '140px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  g.fillStyle = locked ? '#9d93c9' : '#000';
  g.fillText(locked ? '?' : emblem, 128, locked ? 140 : 140);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}

function makeRenderer(canvas, alpha = true) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.outputColorSpace = T.SRGBColorSpace;
  return r;
}
function disposeScene(scene) {
  scene.traverse((o) => {
    if (o.isMesh) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    }
  });
}

/* ---------- één draaiende beker (venster, eindscherm) ---------- */
export function spinView(canvas, tier, emblem, { locked = false } = {}) {
  const r = makeRenderer(canvas);
  const scene = new T.Scene(); scene.environment = env(r);
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(2, 4, 3); scene.add(key);
  const rim = new T.DirectionalLight(0xffe2b0, 1.4); rim.position.set(-3, 2, -2); scene.add(rim);
  const tro = buildTrophy(tier, emblem, locked); scene.add(tro);
  const glow = new T.Mesh(new T.CircleGeometry(0.75, 48), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.6 }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.001; scene.add(glow);
  let w = 0; let h = 0; let run = true; let drag = null; let vel = 1.1; let last = performance.now();
  const size = () => {
    const cw = canvas.clientWidth; const ch = canvas.clientHeight;
    if (cw !== w || ch !== h) { w = cw; h = ch; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  };
  cam.position.set(0, 1.05, 4.6); cam.lookAt(0, 0.82, 0);
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { drag = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag == null) return; const d = (e.clientX - drag) * 0.012; tro.rotation.y += d; vel = d * 60; drag = e.clientX; });
  const up = () => { drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const loop = (now) => {
    if (!run) return;
    if (!canvas.isConnected) { stop(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    size();
    if (drag == null) { vel += (1.1 - vel) * Math.min(1, dt * 1.5); tro.rotation.y += vel * dt; }
    tro.children.forEach((c) => { if (c.userData.spin) c.rotation.y += dt * 2; });
    r.render(scene, cam);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  function stop() { run = false; disposeScene(scene); const e = envs.get(r); if (e) e.dispose(); r.dispose(); r.forceContextLoss(); }
  return { stop };
}

let blob = null;
function blobTex() {
  if (blob) return blob;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  blob = new T.CanvasTexture(c); return blob;
}

/* ---------- stilstaande plaatjes (spelletjes-kaarten) ---------- */
let snapR = null; let snapScene = null; let snapCam = null;
const snapCache = {};
export function snapshot(tier, emblem, locked = false, px = 160) {
  const k = [tier, emblem, locked, px].join('|');
  if (snapCache[k]) return snapCache[k];
  if (!snapR) {
    snapR = makeRenderer(document.createElement('canvas'));
    snapR.setPixelRatio(1);
    snapScene = new T.Scene(); snapScene.environment = env(snapR);
    const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(2, 4, 3); snapScene.add(key);
    snapCam = new T.PerspectiveCamera(30, 0.8, 0.1, 50); snapCam.position.set(0, 1.05, 4.4); snapCam.lookAt(0, 0.8, 0);
  }
  snapR.setSize(px * 0.8, px, false);
  const tro = buildTrophy(tier, emblem, locked); tro.rotation.y = -0.45; snapScene.add(tro);
  snapR.render(snapScene, snapCam);
  const url = snapR.domElement.toDataURL('image/png');
  snapScene.remove(tro); disposeScene(tro);
  snapCache[k] = url;
  return url;
}

/* ---------- de 3D-prijzenkast ---------- */
// items: [{id, tier, em, won}]; onPick(id)
export function cabinetView(canvas, items, perRow, onPick, opts = {}) {
  const r = makeRenderer(canvas, true);
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.environment = env(r);
  const rows = Math.ceil(items.length / perRow);
  const cellW = 1.25; const rowH = 1.75;
  const W = perRow * cellW + 0.5; const H = rows * rowH + 0.5; const D = 1.3;
  const cab = new T.Group(); scene.add(cab);

  const woodTex = woodTexture();
  const wood = new T.MeshPhysicalMaterial({ map: woodTex, color: 0x9a6440, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const velvet = new T.MeshStandardMaterial({ map: velvetTexture(opts.velvet), roughness: 0.95, metalness: 0 });
  const box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; cab.add(o); return o; };
  const th = 0.16;
  box(W + th * 2, H + th * 2, 0.08, velvet, 0, H / 2, -D / 2); // achterwand
  box(th, H + th * 2 + 0.2, D + 0.1, wood, -W / 2 - th / 2, H / 2, 0);
  box(th, H + th * 2 + 0.2, D + 0.1, wood, W / 2 + th / 2, H / 2, 0);
  box(W + th * 4, 0.3, D + 0.3, wood, 0, H + th + 0.1, 0.05); // kroonlijst
  box(W + th * 4, 0.36, D + 0.3, wood, 0, -0.16, 0.05); // voet
  const glassShelf = new T.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0.05, metalness: 0, transmission: 0.9, thickness: 0.05, transparent: true, opacity: 0.55 });
  const ledMat = new T.MeshBasicMaterial({ color: 0xfff1c9 });
  for (let k = 0; k < rows; k++) {
    const y = H - (k + 1) * rowH + 0.06;
    const sh = box(W, 0.06, D - 0.08, k === rows - 1 ? wood : glassShelf, 0, y, 0);
    sh.receiveShadow = true;
    // ledstrip onder de bovenrand van elk vak
    const led = new T.Mesh(new T.BoxGeometry(W - 0.1, 0.025, 0.03), ledMat); led.position.set(0, y + rowH - 0.1, D / 2 - 0.12); cab.add(led);
  }
  // Licht
  scene.add(new T.HemisphereLight(0xfff6e8, 0x2a1d50, 0.55));
  const sun = new T.DirectionalLight(0xfff1d6, 2.2); sun.position.set(1.5, H + 3, 4);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -W, right: W, top: H + 1, bottom: -1, near: 0.5, far: H + 12 });
  sun.target.position.set(0, H / 2, 0); scene.add(sun, sun.target);
  const fill = new T.PointLight(0xffe1a8, 6, 0, 2); fill.position.set(0, H * 0.6, 2.5); scene.add(fill);

  const trophies = [];
  items.forEach((it, i) => {
    const row = Math.floor(i / perRow); const col = i % perRow;
    const tro = buildTrophy(it.tier, it.em, !it.won);
    const s = 0.86; tro.scale.setScalar(s);
    tro.position.set(-W / 2 + 0.25 + cellW * (col + 0.5), H - (row + 1) * rowH + 0.09, 0.05);
    tro.rotation.y = it.won ? (Math.random() - 0.5) * 0.6 : 0;
    tro.userData = { id: it.id, won: it.won, base: tro.rotation.y, phase: Math.random() * 6, spin: 0 };
    tro.traverse((o) => { o.userData.trophy = tro; });
    cab.add(tro); trophies.push(tro);
    if (it.won && (it.tier === 'goud' || it.tier === 'diamant')) {
      const sp = new T.PointLight(it.tier === 'goud' ? 0xffc94a : 0x8fe0ff, 1.2, 1.6, 2); sp.position.set(tro.position.x, tro.position.y + 1.1, 0.6); cab.add(sp);
    }
  });
  // Glazen deur (alleen een glans)
  // Naambord op de kroonlijst
  if (opts.name) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.5, '#ffc61a'); gr.addColorStop(1, '#b37b00');
    g.fillStyle = gr; g.beginPath(); g.roundRect(4, 4, 1016, 120, 40); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#8a5a00'; g.stroke();
    g.fillStyle = '#5a3500'; g.font = '700 70px Fredoka, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(opts.name, 512, 68);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const plate = new T.Mesh(new T.PlaneGeometry(Math.min(W * 0.8, 4.2), Math.min(W * 0.8, 4.2) / 8), new T.MeshStandardMaterial({ map: tex, metalness: 0.5, roughness: 0.3 }));
    plate.position.set(0, H + th + 0.1, 0.05 + (D + 0.3) / 2 + 0.01); cab.add(plate);
  }
  // Bonno bovenop de kast (plaatje dat altijd naar je toe kijkt)
  const BH = opts.bonno ? 2.3 : 0;
  let bonno = null;
  if (opts.bonno) {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      const w = BH * img.width / img.height;
      bonno = new T.Mesh(new T.PlaneGeometry(w, BH), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, toneMapped: false }));
      bonno.position.set(W / 2 - w / 2 + 0.1, H + th + 0.25 + BH / 2, 0.2);
      bonno.userData.y = bonno.position.y;
      cab.add(bonno);
    };
    img.src = opts.bonno;
  }
  const glass = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, metalness: 0, transparent: true, opacity: 0.06, clearcoat: 1 }));
  glass.position.set(0, H / 2, D / 2 + 0.02); cab.add(glass);

  const cam = new T.PerspectiveCamera(28, 1, 0.1, 200);
  let w = 0; let h = 0; let dist = 10;
  const size = () => {
    const cw = canvas.clientWidth; const ch = canvas.clientHeight;
    if (cw === w && ch === h) return;
    w = cw; h = ch; r.setSize(w, h, false); cam.aspect = w / h;
    const vfov = (cam.fov * Math.PI) / 180;
    const needH = (H + BH + 1.1) / 2 / Math.tan(vfov / 2);
    const needW = (W + 1.0) / 2 / (Math.tan(vfov / 2) * cam.aspect);
    dist = Math.max(needH, needW) + D / 2;
    cam.updateProjectionMatrix();
  };
  // Kantelen met slepen (horizontaal); verticaal blijft de pagina scrollen.
  let yaw = -0.12; let target = -0.12; let pitch = 0.05; let downX = null; let downY = null; let moved = false; let last = performance.now(); let run = true;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; moved = false; });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && downX == null) { const rc = canvas.getBoundingClientRect(); target = ((e.clientX - rc.left) / rc.width - 0.5) * 0.5; pitch = 0.05 + ((e.clientY - rc.top) / rc.height - 0.5) * 0.06; return; }
    if (downX == null) return;
    const dx = e.clientX - downX;
    if (Math.abs(dx) > 6 || Math.abs(e.clientY - downY) > 6) moved = true;
    target = Math.max(-0.45, Math.min(0.45, target + dx * 0.004)); downX = e.clientX;
  });
  const ray = new T.Raycaster(); const v2 = new T.Vector2();
  canvas.addEventListener('pointerup', (e) => {
    const wasMoved = moved; downX = null;
    if (wasMoved) return;
    const rc = canvas.getBoundingClientRect();
    v2.set(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    ray.setFromCamera(v2, cam);
    const hit = ray.intersectObjects(trophies, true)[0];
    if (hit) { const tro = hit.object.userData.trophy; if (tro.userData.won) tro.userData.spin = Math.PI * 2; onPick(tro.userData.id, tro.userData.won); }
  });
  canvas.addEventListener('pointercancel', () => { downX = null; });

  const loop = (now) => {
    if (!run) return;
    if (!canvas.isConnected) { stop(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    size();
    yaw += (target - yaw) * Math.min(1, dt * 5);
    const cy = (H + BH) / 2;
    cam.position.set(Math.sin(yaw) * dist, cy + Math.sin(pitch) * dist, Math.cos(yaw) * dist);
    cam.lookAt(0, cy - 0.05, 0);
    if (bonno) { bonno.rotation.y = yaw; bonno.position.y = bonno.userData.y + Math.abs(Math.sin(now / 420)) * 0.12; }
    const t = now / 1000;
    for (const tro of trophies) {
      const u = tro.userData;
      if (u.spin > 0) { const s = Math.min(u.spin, dt * 9); u.spin -= s; tro.rotation.y += s; }
      else if (u.won) tro.rotation.y = u.base + Math.sin(t * 0.6 + u.phase) * 0.35;
      tro.children.forEach((c) => { if (c.userData.spin) c.rotation.y += dt * 2; });
    }
    r.render(scene, cam);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  function stop() { run = false; disposeScene(scene); woodTex.dispose(); const e = envs.get(r); if (e) e.dispose(); r.dispose(); r.forceContextLoss(); }
  return { stop, aspect: W / H };
}

function woodTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 256, 0);
  grd.addColorStop(0, '#6b3a17'); grd.addColorStop(0.5, '#8d5226'); grd.addColorStop(1, '#6b3a17');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '40,20,5' : '170,110,60'},${0.08 + Math.random() * 0.12})`;
    g.lineWidth = 1 + Math.random() * 3;
    const x = Math.random() * 256;
    g.beginPath(); g.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) g.lineTo(x + Math.sin(y / 60 + i) * 6, y);
    g.stroke();
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
function velvetTexture(cols) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 60, 10, 128, 128, 200);
  grd.addColorStop(0, (cols && cols[0]) || '#5b3f9e'); grd.addColorStop(1, (cols && cols[1]) || '#22174a');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const img = g.getImageData(0, 0, 256, 256);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 14; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return t;
}
