// 3D background: glowing core, starfield and floating shapes.
// The camera travels down through the scene as the page scrolls and leans toward the pointer.
import * as THREE from '../vendor/three.module.min.js';

const canvas = document.getElementById('scene');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = () => window.innerWidth < 768;

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

if (!canvas || !webglOK()) {
  document.documentElement.classList.add('no-webgl');
} else {
  try { init(); } catch (e) { console.warn('3D scene disabled:', e); document.documentElement.classList.add('no-webgl'); }
}

function init() {
  const small = isSmall();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x06070c, 0.032);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 0, 9);

  const TRAVEL = 70; // how far the camera moves from top to bottom of the page
  const CYAN = new THREE.Color('#5eead4');
  const VIOLET = new THREE.Color('#a78bfa');
  const PINK = new THREE.Color('#f0abfc');

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const l1 = new THREE.PointLight(CYAN, 60, 30); l1.position.set(4, 3, 5); scene.add(l1);
  const l2 = new THREE.PointLight(VIOLET, 70, 30); l2.position.set(-3, -2, 4); scene.add(l2);
  const l3 = new THREE.DirectionalLight(0xffffff, 0.6); l3.position.set(0, 5, 8); scene.add(l3);

  // ---- Core (hero object) ----
  const core = new THREE.Group();
  const coreGeo = new THREE.IcosahedronGeometry(1.6, 1);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x151233, emissive: 0x2a1d6b, emissiveIntensity: 0.55,
    metalness: 0.55, roughness: 0.25, flatShading: true
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  core.add(coreMesh);

  const wire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.05, 1)),
    new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.55 })
  );
  core.add(wire);

  const outer = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.9, 0)),
    new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.22 })
  );
  core.add(outer);

  const ringMat1 = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.75 });
  const ringMat2 = new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.55 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.018, 8, 160), ringMat1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.9, 0.012, 8, 160), ringMat2);
  ring1.rotation.set(1.15, 0.2, 0);
  ring2.rotation.set(1.9, -0.5, 0.3);
  core.add(ring1, ring2);

  // Orbiting particles around the core
  const orbitCount = small ? 90 : 180;
  const orbitPos = new Float32Array(orbitCount * 3);
  const orbitData = [];
  for (let i = 0; i < orbitCount; i++) {
    const r = 3.2 + Math.random() * 1.4;
    const a = Math.random() * Math.PI * 2;
    const tilt = (Math.random() - 0.5) * 0.9;
    orbitData.push({ r, a, tilt, s: 0.15 + Math.random() * 0.35 });
  }
  const orbitGeo = new THREE.BufferGeometry();
  orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPos, 3));
  const dot = makeDotTexture();
  const orbitPts = new THREE.Points(orbitGeo, new THREE.PointsMaterial({
    size: 0.09, map: dot, color: CYAN, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  core.add(orbitPts);
  scene.add(core);

  function placeCore() {
    if (window.innerWidth < 1024) { core.position.set(0, 1.2, -4); core.scale.setScalar(0.75); }
    else { core.position.set(3.6, 0.1, -1); core.scale.setScalar(1); }
  }
  placeCore();

  // ---- Starfield ----
  const starCount = small ? 1100 : 2600;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.5) * 90;
    starPos[i * 3 + 1] = 20 - Math.random() * (TRAVEL + 45);
    starPos[i * 3 + 2] = -6 - Math.random() * 60;
    const pick = Math.random();
    tmp.copy(pick < 0.45 ? CYAN : pick < 0.8 ? VIOLET : PINK).lerp(new THREE.Color(0xffffff), Math.random() * 0.6);
    starCol.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 0.16, map: dot, vertexColors: true, transparent: true, opacity: 0.9,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  scene.add(stars);

  // ---- Floating shapes along the scroll path ----
  const shapes = [];
  const geos = [
    new THREE.OctahedronGeometry(0.9, 0),
    new THREE.TetrahedronGeometry(1, 0),
    new THREE.TorusGeometry(0.8, 0.22, 12, 40),
    new THREE.BoxGeometry(1.1, 1.1, 1.1),
    new THREE.IcosahedronGeometry(0.9, 0),
    new THREE.TorusKnotGeometry(0.6, 0.18, 80, 10)
  ];
  const shapeCount = small ? 12 : 24;
  for (let i = 0; i < shapeCount; i++) {
    const g = geos[i % geos.length];
    const col = [CYAN, VIOLET, PINK][i % 3];
    const obj = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: i % 2 === 0 ? 0.45 : 0.28 }));
    const side = i % 2 === 0 ? 1 : -1;
    const y = -7 - (i / shapeCount) * (TRAVEL - 2) - Math.random() * 3;
    obj.position.set(side * (5 + Math.random() * 6), y, -3 - Math.random() * 9);
    const s = 0.6 + Math.random() * 1.1;
    obj.scale.setScalar(s);
    obj.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    obj.userData = { spin: (Math.random() * 0.4 + 0.15) * (Math.random() < 0.5 ? -1 : 1), baseY: y, phase: Math.random() * 6 };
    scene.add(obj);
    shapes.push(obj);
  }

  // ---- Interaction ----
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }
  let scrollT = 0, scrollTarget = 0;
  function readScroll() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
  }
  window.addEventListener('scroll', readScroll, { passive: true });
  readScroll(); scrollT = scrollTarget;

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    placeCore();
    readScroll();
  });

  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });

  const clock = new THREE.Clock();
  function loop() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const motion = reduceMotion ? 0 : 1;

    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    scrollT += (scrollTarget - scrollT) * (reduceMotion ? 1 : 0.07);

    // camera travel + pointer lean
    camera.position.y = -scrollT * TRAVEL - pointer.y * 0.6;
    camera.position.x = pointer.x * 0.9;
    camera.lookAt(pointer.x * 0.4, camera.position.y - pointer.y * 0.2, 0);

    // core
    coreMesh.rotation.x += dt * 0.15 * motion;
    coreMesh.rotation.y += dt * 0.22 * motion;
    wire.rotation.y -= dt * 0.12 * motion;
    wire.rotation.z += dt * 0.05 * motion;
    outer.rotation.x += dt * 0.04 * motion;
    outer.rotation.y += dt * 0.06 * motion;
    ring1.rotation.z += dt * 0.25 * motion;
    ring2.rotation.z -= dt * 0.18 * motion;
    core.rotation.y = pointer.x * 0.35;
    core.rotation.x = pointer.y * 0.2;
    coreMat.emissiveIntensity = 0.5 + Math.sin(t * 1.6) * 0.12 * motion;

    for (let i = 0; i < orbitCount; i++) {
      const d = orbitData[i];
      d.a += dt * d.s * motion;
      orbitPos[i * 3] = Math.cos(d.a) * d.r;
      orbitPos[i * 3 + 1] = Math.sin(d.a) * d.r * d.tilt;
      orbitPos[i * 3 + 2] = Math.sin(d.a) * d.r;
    }
    orbitGeo.attributes.position.needsUpdate = true;

    // lights drift
    l1.position.x = 4 + Math.sin(t * 0.5) * 2 * motion;
    l2.position.y = camera.position.y - 2 + Math.cos(t * 0.4) * 2 * motion;
    l1.position.y = camera.position.y + 3;

    // stars + shapes
    stars.rotation.y = t * 0.004 * motion;
    for (const s of shapes) {
      s.rotation.x += dt * s.userData.spin * motion;
      s.rotation.y += dt * s.userData.spin * 0.7 * motion;
      s.position.y = s.userData.baseY + Math.sin(t * 0.6 + s.userData.phase) * 0.35 * motion;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  loop();
  document.documentElement.classList.add('webgl-ready');
}

function makeDotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
