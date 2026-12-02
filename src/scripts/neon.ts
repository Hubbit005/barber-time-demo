/**
 * Interaktywny neon w hero.
 * - start: zgaszony (szare rurki) + podpowiedź; po 3 s zapala się sam (bez dźwięku)
 * - klik/dotyk szyldu lub włącznika: brzęczenie (Web Audio), migotanie, zapalanie element po elemencie (~1,5 s)
 * - ponowny klik włącznika gasi neon
 * - po zapaleniu: blask na ścianie za kursorem, lekki przechył 3D, mrugnięcie dotkniętego elementu,
 *   co kilkanaście sekund mrugnie sama jedna litera
 * - prefers-reduced-motion: świeci od razu, bez migotania i ruchu
 */
const ORDER = ['ring', 'pole', 'comb', 'scissors', 'clipper', 'barber', 'time'];
const STEP = 170; // ms między kolejnymi elementami (7 elementów ≈ 1,5 s z migotaniem)

export function initNeon(hero: HTMLElement) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sign = hero.querySelector<HTMLElement>('[data-neon]')!;
  const tilt = hero.querySelector<HTMLElement>('[data-neon-tilt]')!;
  const glow = hero.querySelector<HTMLElement>('[data-wall-glow]')!;
  const sw = hero.querySelector<HTMLButtonElement>('[data-neon-switch]')!;
  const els = (name: string) => hero.querySelectorAll<SVGSVGElement>(`.neon-layer[data-el="${name}"]`);

  let on = false;
  let touched = false;
  let timers: number[] = [];
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  function setState(next: boolean) {
    on = next;
    hero.classList.toggle('is-lit', on);
    sw.setAttribute('aria-pressed', String(on));
  }

  function lightUp(withSound: boolean) {
    clearTimers();
    setState(true);
    if (withSound) buzz();
    if (reduce) {
      ORDER.forEach((n) => els(n).forEach((g) => g.classList.add('is-on')));
      return;
    }
    ORDER.forEach((n, i) => {
      timers.push(
        window.setTimeout(() => {
          els(n).forEach((g) => {
            g.classList.remove('is-blink');
            g.classList.add('is-on', 'is-igniting');
          });
          timers.push(window.setTimeout(() => els(n).forEach((g) => g.classList.remove('is-igniting')), 520));
        }, i * STEP + (i === 0 ? 0 : Math.random() * 60)),
      );
    });
  }

  function lightDown() {
    clearTimers();
    setState(false);
    hero.querySelectorAll('.neon-layer').forEach((g) => g.classList.remove('is-on', 'is-igniting', 'is-blink'));
  }

  // Interakcja
  sw.addEventListener('click', () => {
    touched = true;
    if (on) lightDown();
    else lightUp(true);
  });
  sign.addEventListener('click', (e) => {
    touched = true;
    if (!on) return lightUp(true);
    const g = (e.target as Element).closest<SVGGElement>('.neon-svg--base [data-el]');
    if (g) blink(g.dataset.el!);
  });

  function blink(name: string) {
    els(name).forEach((g) => {
      g.classList.remove('is-blink');
      void g.getBoundingClientRect(); // restart animacji
      g.classList.add('is-blink');
    });
  }

  // Bezpiecznik: zapal sam po 3 s, jeśli nikt nie kliknął (bez dźwięku)
  if (reduce) lightUp(false);
  else window.setTimeout(() => !touched && !on && lightUp(false), 3000);

  // Losowe mrugnięcie jednej litery co 12–20 s
  if (!reduce) {
    const tick = () => {
      if (on && !document.hidden) {
        const letters = hero.querySelectorAll<SVGTSpanElement>('.neon-layer [data-letter]');
        const l = letters[Math.floor(Math.random() * letters.length)];
        if (l) {
          l.classList.remove('is-flick');
          void l.getBoundingClientRect();
          l.classList.add('is-flick');
        }
      }
      window.setTimeout(tick, 12000 + Math.random() * 8000);
    };
    window.setTimeout(tick, 9000);
  }

  // Blask za kursorem i przechył 3D (tylko gdy świeci i ruch jest dozwolony)
  if (!reduce) {
    let tx = 0.5;
    let ty = 0.42;
    let cx = tx;
    let cy = ty;
    let raf = 0;
    const loop = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      const w = hero.clientWidth;
      const h = hero.clientHeight;
      glow.style.transform = `translate3d(${(cx - 0.5) * w}px, ${(cy - 0.42) * h}px, 0)`;
      const ry = (cx - 0.5) * 8; // maks. ok. 4°
      const rx = -(cy - 0.42) * 6;
      tilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    const move = (x: number, y: number) => {
      if (!on) return;
      const r = hero.getBoundingClientRect();
      tx = Math.min(Math.max((x - r.left) / r.width, 0), 1);
      ty = Math.min(Math.max((y - r.top) / r.height, 0), 1);
      if (!raf) raf = requestAnimationFrame(loop);
    };
    hero.addEventListener('pointermove', (e) => move(e.clientX, e.clientY), { passive: true });
    hero.addEventListener('pointerleave', () => move(hero.getBoundingClientRect().left + hero.clientWidth / 2, hero.getBoundingClientRect().top + hero.clientHeight * 0.42));
  }
}

/** Krótkie, ciche brzęczenie transformatora neonu (tylko po kliknięciu). */
function buzz() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(0.05, t + 0.03);
    out.gain.setValueAtTime(0.05, t + 0.9);
    out.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.connect(out).connect(ctx.destination);

    // brum sieciowy 100 Hz + harmoniczna
    for (const [f, g] of [[100, 1], [200, 0.35]] as const) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const og = ctx.createGain();
      og.gain.value = g;
      o.connect(og).connect(lp);
      o.start(t);
      o.stop(t + 1.45);
    }
    // trzaski w rytmie migotania
    const gate = ctx.createGain();
    gate.gain.value = 0;
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.6;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.connect(gate).connect(out);
    [0, 0.07, 0.19, 0.33, 0.52].forEach((s) => {
      gate.gain.setValueAtTime(0.5, t + s);
      gate.gain.setValueAtTime(0, t + s + 0.025);
    });
    noise.start(t);
    setTimeout(() => ctx.close(), 1600);
  } catch {
    /* brak dźwięku nie blokuje neonu */
  }
}
