/**
 * Obracający się słupek barberski 3D: szklany walec, w środku pasy biało-czerwono-srebrne
 * przesuwające się w górę, chromowane zakończenia. Mały canvas, render tylko gdy widoczny.
 */
import {
  ACESFilmicToneMapping,
  AmbientLight,
  CanvasTexture,
  EquirectangularReflectionMapping,
  MeshPhongMaterial,
  MixOperation,
  CylinderGeometry,
  DirectionalLight,
  Group,
  LatheGeometry,
  Mesh,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three';

function stripeTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f3f4f6';
  g.fillRect(0, 0, 256, 256);
  // ukośne pasy: czerwony, biały, srebrny (zapętlają się bez szwu)
  const band = (color: string, offset: number, w: number) => {
    g.fillStyle = color;
    for (let k = -2; k <= 2; k++) {
      const o = offset + k * 256;
      g.beginPath();
      g.moveTo(o, 256);
      g.lineTo(o + w, 256);
      g.lineTo(o + w + 256, 0);
      g.lineTo(o + 256, 0);
      g.closePath();
      g.fill();
    }
  };
  band('#e0362c', 0, 64);
  band('#9aa1ab', 128, 26);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(1, 1.6);
  return t;
}

/** Lekka „studyjna” mapa odbić malowana na canvasie (zamiast PMREM, który na słabym CPU trwa sekundy). */
function studioEnv(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#d9dde3');
  sky.addColorStop(0.45, '#4a4d54');
  sky.addColorStop(0.55, '#1a1b1e');
  sky.addColorStop(1, '#0b0b0c');
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 128);
  // softboxy: jasne pionowe pasy dają chromowi wyraźne odbicia
  g.fillStyle = '#ffffff';
  g.fillRect(40, 18, 18, 70);
  g.fillRect(170, 24, 12, 60);
  g.fillStyle = 'rgba(234,228,108,0.8)';
  g.fillRect(110, 30, 10, 40);
  const t = new CanvasTexture(c);
  t.mapping = EquirectangularReflectionMapping;
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function initPole(host: HTMLElement) {
  const canvas = host.querySelector<HTMLCanvasElement>('[data-pole-canvas]')!;
  // Bez animacji przy ograniczonym ruchu i na renderze programowym (bez GPU): jedna nieruchoma klatka.
  // ?3d wymusza animację (test, prezentacja).
  const force = new URLSearchParams(location.search).has('3d');
  let still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    if (!force && /swiftshader|llvmpipe|software|basic render/i.test(name)) still = true;
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const env = studioEnv();
  scene.add(new AmbientLight('#ffffff', 0.5));
  const key = new DirectionalLight('#fffbe0', 1.8);
  key.position.set(2, 3, 4);
  scene.add(key);

  const camera = new PerspectiveCamera(22, 1, 0.1, 30);
  camera.position.set(0, 0.5, 11.5);
  camera.lookAt(0, 0.25, 0);

  const pole = new Group();
  scene.add(pole);

  const stripes = stripeTexture();
  const inner = new Mesh(
    new CylinderGeometry(0.42, 0.42, 2.4, 48, 1, true),
    new MeshPhongMaterial({ map: stripes, shininess: 30, specular: '#444444', emissive: '#ffffff', emissiveMap: stripes, emissiveIntensity: 0.25 }),
  );
  pole.add(inner);
  const glass = new Mesh(
    new CylinderGeometry(0.5, 0.5, 2.4, 48, 1, true),
    new MeshPhongMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, shininess: 140, specular: '#ffffff', envMap: env, combine: MixOperation, reflectivity: 0.35 }),
  );
  pole.add(glass);

  const chrome = new MeshPhongMaterial({ color: '#c3c7cd', specular: '#ffffff', shininess: 120, envMap: env, combine: MixOperation, reflectivity: 0.6 });
  const ring = new CylinderGeometry(0.6, 0.6, 0.18, 48);
  const top = new Mesh(ring, chrome);
  top.position.y = 1.29;
  const bottom = new Mesh(ring, chrome);
  bottom.position.y = -1.29;
  const dome = new Mesh(
    new LatheGeometry(
      [[0, 0.62], [0.2, 0.6], [0.4, 0.5], [0.52, 0.32], [0.56, 0.1], [0.56, 0]].map(([x, y]) => new Vector2(x, y)),
      48,
    ),
    chrome,
  );
  dome.position.y = 1.38;
  const knob = new Mesh(new SphereGeometry(0.12, 24, 16), chrome);
  knob.position.y = 2.06;
  const foot = new Mesh(new CylinderGeometry(0.3, 0.45, 0.32, 40), chrome);
  foot.position.y = -1.54;
  pole.add(top, bottom, dome, knob, foot);
  pole.rotation.z = -0.06;

  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  new ResizeObserver(resize).observe(canvas);

  let running = false;
  let raf = 0;
  let last = performance.now();
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    stripes.offset.y -= dt * 0.35; // pasy w górę
    pole.rotation.y += dt * 0.5;
    renderer.render(scene, camera);
  };
  const setRunning = (v: boolean) => {
    if (still) return;
    if (v && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!v && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };

  renderer.render(scene, camera); // klatka startowa (i jedyna przy ograniczonym ruchu)
  host.classList.add('is-ready');
  let visible = true;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    setRunning(visible && !document.hidden);
  }).observe(host);
  document.addEventListener('visibilitychange', () => setRunning(visible && !document.hidden));
}
