/**
 * Neon w hero (przycisk z aria-pressed).
 * - start: zgaszony, ciemne szkło + ciepła poświata od dołu i podpowiedź „kliknij w neon”
 * - klik / Enter / spacja: brzęczenie (Web Audio), 2–3 mrugnięcia w ok. 0,8 s, potem stałe światło i odbicie
 * - ponowny klik gasi neon; podpowiedź znika po pierwszym kliknięciu
 * - po zapaleniu: lekki przechył 3D za kursorem, co kilkanaście sekund mrugnie jedna litera
 * - prefers-reduced-motion: zapala się bez mrugania i bez ruchu
 */
export function initNeon(hero: HTMLElement) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sign = hero.querySelector<HTMLButtonElement>('[data-neon]')!;
  const tilt = hero.querySelector<HTMLElement>('[data-neon-tilt]')!;
  const layers = () => hero.querySelectorAll<SVGSVGElement>('.neon-layer');

  let on = false;
  let timers: number[] = [];
  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  function setState(next: boolean) {
    on = next;
    hero.classList.toggle('is-lit', on);
    sign.setAttribute('aria-pressed', String(on));
  }

  function lightUp() {
    clearTimers();
    setState(true);
    hero.classList.add('neon-touched');
    buzz();
    if (reduce) {
      layers().forEach((g) => g.classList.add('is-on'));
      return;
    }
    layers().forEach((g) => {
      // drobne przesunięcie startu między elementami: rurki nie zapalają się idealnie równo
      timers.push(
        window.setTimeout(() => {
          g.classList.remove('is-blink');
          g.classList.add('is-on', 'is-igniting');
          timers.push(window.setTimeout(() => g.classList.remove('is-igniting'), 820));
        }, Math.random() * 70),
      );
    });
  }

  function lightDown() {
    clearTimers();
    setState(false);
    layers().forEach((g) => g.classList.remove('is-on', 'is-igniting', 'is-blink'));
    tilt.style.transform = '';
  }

  sign.addEventListener('click', () => (on ? lightDown() : lightUp()));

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

  // Lekki przechył 3D za kursorem (tylko gdy świeci)
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let tx = 0.5, ty = 0.5, cx = 0.5, cy = 0.5, raf = 0;
    const loop = () => {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      tilt.style.transform = on ? `rotateX(${(-(cy - 0.5) * 6).toFixed(2)}deg) rotateY(${((cx - 0.5) * 8).toFixed(2)}deg)` : '';
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    hero.addEventListener('pointermove', (e) => {
      if (!on) return;
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = (e.clientY - r.top) / r.height;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      tx = ty = 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    });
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
