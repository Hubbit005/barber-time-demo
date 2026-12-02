/**
 * Scena hero: realistyczny fotel barberski (model GLB z Higgsfield / Meshy, skompresowany meshopt + WebP).
 * Oświetlenie środowiskowe (RoomEnvironment), ACES Filmic, sRGB, ciepłe światło z góry,
 * miedziana poświata na krawędziach, miękki cień kontaktowy i delikatne odbicie na podłodze
 * (lustrzana kopia pod półprzezroczystą podłogą, bez dodatkowego przebiegu renderu).
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  CanvasTexture,
  CircleGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SpotLight,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  FrontSide,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Wysokość fotela w jednostkach sceny (kadrowanie kamery jest pod nią ustawione). */
const CHAIR_HEIGHT = 1.5;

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

/** Wczytuje model, ustawia go na podłodze (y = 0), wyśrodkowuje i skaluje do CHAIR_HEIGHT. */
async function loadChair(mobile: boolean): Promise<Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const gltf = await loader.loadAsync(`${base}models/${mobile ? 'fotel-mobile' : 'fotel'}.glb`);
  const model = gltf.scene;
  model.traverse((o: Object3D) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    const mat = m.material as MeshStandardMaterial;
    mat.side = FrontSide;
    mat.envMapIntensity = 1.0;
  });
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const k = CHAIR_HEIGHT / size.y;
  model.scale.setScalar(k);
  model.position.set(-center.x * k, -box.min.y * k, -center.z * k);
  const chair = new Group();
  chair.add(model);
  return chair;
}

/* ---------- Scena ---------- */

export async function initHero(hero: HTMLElement, force = false) {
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
  renderer.toneMappingExposure = 1.12;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const camera = new PerspectiveCamera(30, 1, 0.1, 50);

  // Światło jak na grafice hero: ciepły reflektor z góry, miedziane kontury z tyłu po obu stronach,
  // chłodne, słabe wypełnienie od przodu, żeby czerń skóry nie zlewała się z tłem.
  scene.add(new HemisphereLight('#ffe2c2', '#120b07', 0.45));
  const key = new SpotLight('#ffd2a0', 95, 0, 0.48, 0.9, 2);
  key.position.set(0.3, 4.8, 1.2);
  key.target.position.set(0, 0.6, 0);
  scene.add(key, key.target);
  const rimL = new DirectionalLight('#d9894a', 2.6);
  rimL.position.set(-3.2, 2.2, -2.8);
  const rimR = new DirectionalLight('#c97a3e', 1.8);
  rimR.position.set(3.4, 1.6, -2.4);
  const fill = new DirectionalLight('#b8c4d4', 0.3);
  fill.position.set(2.5, 1.4, 3.5);
  scene.add(rimL, rimR, fill);

  // Scena: fotel, lustrzane odbicie, podłoga
  const stage = new Group();
  scene.add(stage);
  const chair = await loadChair(mobile);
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
      view.baseZ = 2.72 / Math.max(aspect, 0.42);
      view.lookY = 0.66;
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
