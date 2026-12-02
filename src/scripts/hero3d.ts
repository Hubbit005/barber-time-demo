/**
 * Scena hero: stylizowany fotel barberski z prymitywów Three.js.
 * Ciemna skóra z miedzianymi przeszyciami, chromowana podstawa hydrauliczna,
 * miękkie światło z góry i odbicie na podłodze (lustrzana kopia pod półprzezroczystą podłogą).
 * Bez shadow map i bez dodatkowego przebiegu renderu, żeby telefon trzymał płynność.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SpotLight,
  SRGBColorSpace,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COPPER = '#c27a43';

/* ---------- Tekstury proceduralne ---------- */

function leatherTexture(channels: number, size = 512): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#2c1d14');
  grad.addColorStop(1, '#1a110b');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  // ziarno skóry
  const img = g.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 10;
    img.data[i] += n;
    img.data[i + 1] += n * 0.8;
    img.data[i + 2] += n * 0.6;
  }
  g.putImageData(img, 0, 0);

  const inset = size * 0.045;
  const step = (size - inset * 2) / channels;
  // pikowane kanały: ciemny rowek + jasny refleks
  for (let i = 1; i < channels; i++) {
    const x = inset + i * step;
    g.fillStyle = 'rgba(10,6,4,0.75)';
    g.fillRect(x - 3, inset, 6, size - inset * 2);
    g.fillStyle = 'rgba(255,214,170,0.05)';
    g.fillRect(x + 3, inset, 3, size - inset * 2);
  }
  // miedziane przeszycia
  g.strokeStyle = COPPER;
  g.lineWidth = 2;
  g.setLineDash([7, 5]);
  for (let i = 1; i < channels; i++) {
    const x = inset + i * step;
    for (const dx of [-9, 9]) {
      g.beginPath();
      g.moveTo(x + dx, inset + 6);
      g.lineTo(x + dx, size - inset - 6);
      g.stroke();
    }
  }
  g.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function radialTexture(stops: [number, string][], size = 256): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

/* ---------- Fotel ---------- */

function buildChair(mobile: boolean) {
  const chair = new Group();
  const seg = mobile ? 3 : 5;

  const leatherMap = leatherTexture(5);
  const leather = new MeshStandardMaterial({
    map: leatherMap,
    bumpMap: leatherMap,
    bumpScale: 2,
    roughness: 0.46,
    metalness: 0,
    envMapIntensity: 0.6,
  });
  const smoothMap = leatherTexture(0);
  const leatherSmooth = new MeshStandardMaterial({
    map: smoothMap,
    bumpMap: smoothMap,
    bumpScale: 1.5,
    roughness: 0.42,
    metalness: 0,
    envMapIntensity: 0.6,
  });
  const chrome = new MeshStandardMaterial({ color: '#f1ede8', metalness: 1, roughness: 0.1, envMapIntensity: 1.6 });
  const darkMetal = new MeshStandardMaterial({ color: '#1a1816', metalness: 0.7, roughness: 0.35, envMapIntensity: 0.8 });
  const copper = new MeshStandardMaterial({ color: COPPER, metalness: 0.9, roughness: 0.3, envMapIntensity: 1 });

  const add = (geo: BufferGeometry, mat: Material, x = 0, y = 0, z = 0, parent: Group = chair) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const tube = (pts: [number, number, number][], r: number, mat: Material = chrome, parent: Group = chair) =>
    add(new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), 24, r, mobile ? 8 : 12), mat, 0, 0, 0, parent);

  // Podstawa: chromowany talerz
  const baseProfile = [
    [0, 0], [0.46, 0], [0.475, 0.012], [0.46, 0.032], [0.32, 0.062], [0.16, 0.088], [0.13, 0.105], [0, 0.105],
  ].map(([x, y]) => new Vector2(x, y));
  add(new LatheGeometry(baseProfile, mobile ? 40 : 64), chrome);

  // Hydraulika
  add(new CylinderGeometry(0.105, 0.125, 0.22, 40), chrome, 0, 0.21, 0);
  add(new CylinderGeometry(0.118, 0.118, 0.024, 40), darkMetal, 0, 0.33, 0);
  add(new CylinderGeometry(0.06, 0.06, 0.15, 32), chrome, 0, 0.405, 0);
  add(new CylinderGeometry(0.1, 0.07, 0.03, 32), chrome, 0, 0.47, 0);
  // Dźwignia pompy
  tube([[0.09, 0.2, 0.04], [0.22, 0.17, 0.1], [0.33, 0.13, 0.16]], 0.014);
  add(new SphereGeometry(0.028, 16, 12), darkMetal, 0.34, 0.128, 0.165);

  // Rama siedziska
  add(new BoxGeometry(0.58, 0.035, 0.54), chrome, 0, 0.5, 0.01);
  // Siedzisko
  const seat = add(new RoundedBoxGeometry(0.64, 0.14, 0.62, seg, 0.055), leather, 0, 0.585, 0.03);
  seat.rotation.x = -0.03;

  // Oparcie (odchylone do tyłu) z zagłówkiem
  const back = new Group();
  back.position.set(0, 0.62, -0.29);
  back.rotation.x = -0.17;
  chair.add(back);
  add(new RoundedBoxGeometry(0.62, 0.76, 0.14, seg, 0.06), leather, 0, 0.4, 0, back);
  add(new RoundedBoxGeometry(0.6, 0.72, 0.03, 2, 0.012), darkMetal, 0, 0.4, -0.08, back);
  for (const s of [-1, 1]) {
    add(new CylinderGeometry(0.013, 0.013, 0.16, 12), chrome, s * 0.09, 0.84, -0.02, back);
  }
  add(new RoundedBoxGeometry(0.36, 0.13, 0.12, seg, 0.05), leatherSmooth, 0, 0.94, 0, back);

  // Podłokietniki: skóra na chromowanych wspornikach
  for (const s of [-1, 1]) {
    add(new RoundedBoxGeometry(0.12, 0.075, 0.54, seg, 0.032), leatherSmooth, s * 0.385, 0.83, -0.01);
    add(new BoxGeometry(0.128, 0.014, 0.5), chrome, s * 0.385, 0.786, -0.01);
    tube([[s * 0.3, 0.52, 0.22], [s * 0.37, 0.64, 0.27], [s * 0.385, 0.78, 0.19]], 0.02);
    tube([[s * 0.3, 0.52, -0.2], [s * 0.37, 0.66, -0.24], [s * 0.385, 0.78, -0.2]], 0.018);
    // miedziany detal na wsporniku
    add(new CylinderGeometry(0.024, 0.024, 0.02, 16), copper, s * 0.37, 0.64, 0.27).rotation.z = Math.PI / 2;
  }

  // Panel skórzany pod siedziskiem i podnóżek
  const kick = add(new RoundedBoxGeometry(0.5, 0.32, 0.05, 3, 0.02), leather, 0, 0.33, 0.38);
  kick.rotation.x = 0.42;
  for (const s of [-1, 1]) tube([[s * 0.21, 0.5, 0.3], [s * 0.22, 0.32, 0.44], [s * 0.22, 0.16, 0.56]], 0.016);
  const foot = new Group();
  foot.position.set(0, 0.15, 0.6);
  foot.rotation.x = 0.12;
  chair.add(foot);
  add(new BoxGeometry(0.5, 0.018, 0.22), chrome, 0, 0, 0, foot);
  for (let i = -2; i <= 2; i++) add(new BoxGeometry(0.46, 0.012, 0.018), darkMetal, 0, 0.014, i * 0.042, foot);

  // listwa ozdobna z tyłu siedziska
  add(new BoxGeometry(0.6, 0.02, 0.02), copper, 0, 0.53, -0.29);
  return mergeByMaterial(chair);
}

/** Scala siatki o tym samym materiale: kilka wywołań rysowania zamiast kilkudziesięciu. */
function mergeByMaterial(root: Group): Group {
  root.updateMatrixWorld(true);
  const buckets = new Map<Material, BufferGeometry[]>();
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld);
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const mat = m.material as Material;
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat)!.push(g);
  });
  const out = new Group();
  for (const [mat, geos] of buckets) {
    const merged = mergeGeometries(geos, false);
    if (merged) out.add(new Mesh(merged, mat));
    geos.forEach((g) => g.dispose());
  }
  return out;
}

/* ---------- Scena ---------- */

export function initHero(hero: HTMLElement, force = false) {
  const canvas = hero.querySelector<HTMLCanvasElement>('[data-hero-canvas]')!;
  const word = hero.querySelector<HTMLElement>('[data-hero-word]');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const mobile = coarse || window.innerWidth < 768;

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !mobile,
    powerPreference: 'high-performance',
  });
  let pixelRatio = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(30, 1, 0.1, 50);

  // Światło: ciepły reflektor z góry, miedziany kontur z tyłu, delikatne wypełnienie
  scene.add(new HemisphereLight('#ffe4c8', '#140d08', 0.55));
  const key = new SpotLight('#ffd6a8', 70, 0, 0.5, 0.85, 2);
  key.position.set(0.4, 4.6, 1.4);
  key.target.position.set(0, 0.5, 0);
  scene.add(key, key.target);
  const rim = new DirectionalLight('#d08a50', 2.2);
  rim.position.set(-3, 2.4, -3.2);
  scene.add(rim);
  const fill = new DirectionalLight('#9fb0c4', 0.35);
  fill.position.set(3, 1.2, 3);
  scene.add(fill);

  // Scena: fotel, lustrzane odbicie, podłoga
  const stage = new Group();
  scene.add(stage);
  const chair = buildChair(mobile);
  const mirror = chair.clone(true);
  mirror.scale.y = -1;
  stage.add(chair, mirror);

  const floor = new Mesh(
    new CircleGeometry(4.2, 64),
    new MeshBasicMaterial({
      map: radialTexture([
        [0, 'rgba(15,13,11,0.5)'],
        [0.4, 'rgba(15,13,11,0.72)'],
        [0.75, 'rgba(15,13,11,0.6)'],
        [1, 'rgba(15,13,11,0)'],
      ]),
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  stage.add(floor);

  const pool = new Mesh(
    new CircleGeometry(1.6, 48),
    new MeshBasicMaterial({
      map: radialTexture([
        [0, 'rgba(255,196,130,0.28)'],
        [0.5, 'rgba(255,170,100,0.08)'],
        [1, 'rgba(255,170,100,0)'],
      ]),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.002;
  stage.add(pool);

  const contact = new Mesh(
    new CircleGeometry(0.75, 40),
    new MeshBasicMaterial({
      map: radialTexture([
        [0, 'rgba(0,0,0,0.75)'],
        [0.55, 'rgba(0,0,0,0.35)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      transparent: true,
      depthWrite: false,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.004;
  stage.add(contact);

  /* ---------- Kadrowanie ---------- */
  const view = { baseZ: 5.4, lookY: 0.7, camY: 1.25 };
  function resize() {
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    if (aspect < 0.8) {
      // telefon: fotel na ok. 70% szerokości, nad przyciskami
      camera.fov = 34;
      view.baseZ = 2.75 / Math.max(aspect, 0.42);
      view.lookY = 0.8;
      view.camY = 1.35;
    } else {
      camera.fov = 30;
      view.baseZ = 5.5;
      view.lookY = 0.66;
      view.camY = 1.35;
    }
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(hero);

  /* ---------- Interakcja ---------- */
  const BASE_YAW = -0.62;
  const MAX_TILT = MathUtils.degToRad(20);
  let yaw = BASE_YAW;
  let targetYaw = BASE_YAW;
  let pitch = 0;
  let targetPitch = 0;
  let spin = 0; // prędkość obrotu palcem (rad/s)
  let dragging = false;
  let lastX = 0;
  let lastTouch = -Infinity;

  if (!coarse) {
    window.addEventListener(
      'pointermove',
      (e) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        targetYaw = BASE_YAW + nx * MAX_TILT;
        targetPitch = ny * 0.06;
      },
      { passive: true },
    );
  } else {
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      lastX = e.clientX;
      spin = 0;
      lastTouch = performance.now();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      yaw += dx * 0.011;
      targetYaw = yaw;
      spin = dx * 0.011 * 60;
      lastTouch = performance.now();
    });
    const end = () => {
      dragging = false;
      lastTouch = performance.now();
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  let scrollP = 0;
  const onScroll = () => {
    scrollP = MathUtils.clamp(window.scrollY / hero.clientHeight, 0, 1);
    if (word) word.style.transform = `translate3d(0, ${scrollP * -18}vh, 0)`;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Pętla renderu (tylko gdy hero jest widoczne) ---------- */
  let visible = true;
  let running = false;
  let raf = 0;
  let last = performance.now();
  const t0 = last;
  let frames = 0;
  let acc = 0;

  let lastScroll = -1;
  let probeFrames = 0;
  let probeTime = 0;
  let dead = false;

  const giveUp = () => {
    // Urządzenie nie wyrabia: zostaw statyczny obraz zamiast szarpanej sceny.
    dead = true;
    setRunning(false);
    hero.classList.remove('is-3d');
    hero.classList.add('is-static');
    renderer.dispose();
  };

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const rawDt = (now - last) / 1000;
    const dt = Math.min(rawDt, 0.05);
    last = now;

    // bezpiecznik: średni czas klatki z pierwszych 20 klatek > 70 ms
    if (probeFrames < 20) {
      if (probeFrames > 0) probeTime += rawDt;
      probeFrames++;
      if (probeFrames === 20 && !force && probeTime / 19 > 0.07) return giveUp();
    }

    // wjazd: fotel wyjeżdża z dołu i dokręca się do pozycji
    const intro = MathUtils.clamp((now - t0) / 1600, 0, 1);
    const ease = 1 - Math.pow(1 - intro, 3);

    if (coarse) {
      if (!dragging) {
        spin *= Math.pow(0.04, dt); // wygaszanie bezwładności
        const idleFor = (now - lastTouch) / 1000;
        const auto = idleFor > 2.5 ? Math.min((idleFor - 2.5) / 1.5, 1) * 0.32 : 0;
        yaw += (spin + auto) * dt;
        targetYaw = yaw;
      }
    } else {
      yaw = MathUtils.damp(yaw, targetYaw, 4, dt);
      pitch = MathUtils.damp(pitch, targetPitch, 4, dt);
    }

    // desktop: renderuj tylko, gdy coś się rusza
    if (!coarse && intro >= 1 && probeFrames >= 20 && scrollP === lastScroll &&
        Math.abs(yaw - targetYaw) < 1e-4 && Math.abs(pitch - targetPitch) < 1e-4) return;
    lastScroll = scrollP;

    const finalYaw = yaw - (1 - ease) * 1.1;
    chair.rotation.y = mirror.rotation.y = finalYaw;
    chair.rotation.x = pitch;
    mirror.rotation.x = -pitch;

    // przewijanie: kamera odjeżdża, fotel zjeżdża w dół
    stage.position.y = -(1 - ease) * 0.45 - scrollP * 0.9;
    camera.position.set(0, view.camY + scrollP * 0.35, view.baseZ + scrollP * 2.4);
    camera.lookAt(0, view.lookY, 0);

    renderer.render(scene, camera);

    // adaptacja jakości: gdy średnio < ~45 FPS, zmniejsz rozdzielczość renderu
    frames++;
    acc += dt;
    if (frames === 60) {
      const fps = frames / acc;
      if (fps < 45 && pixelRatio > 1) {
        pixelRatio = Math.max(1, pixelRatio - 0.25);
        renderer.setPixelRatio(pixelRatio);
        resize();
      }
      (window as unknown as { __heroFps?: number }).__heroFps = Math.round(fps);
      frames = 0;
      acc = 0;
    }
  };

  function setRunning(on: boolean) {
    if (on && !running && !dead) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!on && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }

  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    setRunning(visible && !document.hidden);
  }).observe(hero);
  document.addEventListener('visibilitychange', () => setRunning(visible && !document.hidden));

  renderer.compile(scene, camera);
  setRunning(true);
  requestAnimationFrame(() => hero.classList.add('is-3d'));
}
