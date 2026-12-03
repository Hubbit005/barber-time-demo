/**
 * Animacje strony: płynny scroll (Lenis) + GSAP/ScrollTrigger.
 * - wejście: menu od góry, nagłówek hero linijka po linijce spod maski, potem przyciski i opinie (ok. 1,2 s)
 * - nagłówki sekcji linijka po linijce spod maski z lekkim przechyleniem
 * - galeria: odsłanianie od dołu (clip-path) i 1,1 → 1; na desktopie paralaksa wewnątrz ramki
 * - linie rysują się od lewej, karty cennika wjeżdżają kolejno
 * Telefon: lżejsza wersja bez paralaksy w zdjęciach. prefers-reduced-motion: ten plik się nie ładuje.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

const root = document.documentElement;
const desktop = matchMedia('(min-width: 768px)').matches;
const EASE = 'power3.out';

root.classList.add('anim-go');

// Płynny scroll
const lenis = new Lenis({ anchors: { offset: -72 }, lerp: 0.11 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// Podział na linie z maską; cofany po animacji i przed zmianą języka (żeby PL/UA podmieniało pełny tekst)
const splits = new Set<SplitText>();
document.addEventListener('bt:lang', () => {
  splits.forEach((s) => s.revert());
  splits.clear();
});
function lines(el: Element, delay = 0) {
  const split = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
  splits.add(split);
  gsap.set(el, { autoAlpha: 1 });
  return gsap.fromTo(
    split.lines,
    { yPercent: 115, rotate: desktop ? 4 : 2, transformOrigin: '0% 100%' },
    {
      yPercent: 0,
      rotate: 0,
      duration: desktop ? 0.85 : 0.7,
      stagger: 0.09,
      ease: EASE,
      delay,
      onComplete: () => {
        split.revert();
        splits.delete(split);
      },
    },
  );
}

// 1. Wejście na stronę
document.fonts.ready.then(() => {
  const header = document.querySelector('[data-header]');
  const title = document.querySelector('.hero-title');
  const tl = gsap.timeline({
    defaults: { ease: EASE },
    onComplete: () => {
      root.classList.add('intro-done');
      gsap.set('[data-intro]', { clearProps: 'all' });
    },
  });
  tl.fromTo(header, { yPercent: -100, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6 }, 0);
  tl.fromTo('.neon-col', { autoAlpha: 0, scale: 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.9 }, 0.05);
  if (title) tl.add(lines(title), 0.15);
  tl.fromTo(
    ['.hero-sub', ...document.querySelectorAll('.hero-ctas > *'), '.hero-rating', ...document.querySelectorAll('.hero-review')],
    { autoAlpha: 0, y: desktop ? 22 : 14 },
    { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.08 },
    0.45,
  );
});

// 2. Nagłówki sekcji: dzielone dopiero przy wejściu w kadr
gsap.utils.toArray<HTMLElement>('main section:not(.hero) .h2').forEach((h) => {
  gsap.set(h, { autoAlpha: 0 });
  ScrollTrigger.create({ trigger: h, start: 'top 88%', once: true, onEnter: () => lines(h) });
});

// 3. Linie rysowane od lewej do prawej (kreska przy nadtytułach, separator w stopce)
gsap.utils.toArray<HTMLElement>('main section:not(.hero) .kicker, .draw-line').forEach((el) => {
  const prop = el.classList.contains('kicker') ? '--line' : 'scaleX';
  gsap.fromTo(
    el,
    { [prop]: 0 },
    { [prop]: 1, duration: 0.9, ease: 'power2.inOut', scrollTrigger: { trigger: el, start: 'top 90%', once: true } },
  );
});

// 4. Karty cennika kolejno
const rows = gsap.utils.toArray<HTMLElement>('[data-price-row]');
gsap.set(rows, { autoAlpha: 0, y: desktop ? 40 : 24 });
ScrollTrigger.batch(rows, {
  start: 'top 92%',
  once: true,
  onEnter: (batch) => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.09, ease: EASE, overwrite: true }),
});

// 5. Galeria: odsłanianie od dołu + 1,1 → 1; paralaksa wewnątrz ramki tylko na desktopie
gsap.utils.toArray<HTMLElement>('[data-work]').forEach((fig, i) => {
  const img = fig.querySelector('img');
  const pic = fig.querySelector('picture');
  gsap.set(fig, { clipPath: 'inset(100% 0% 0% 0%)' });
  const st = { trigger: fig, start: 'top 90%', once: true };
  gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.inOut', delay: desktop ? i * 0.08 : 0, scrollTrigger: st });
  if (img) gsap.fromTo(img, { scale: 1.1 }, { scale: 1, duration: 1.4, ease: EASE, delay: desktop ? i * 0.08 : 0, scrollTrigger: st });
  if (desktop && pic) {
    gsap.fromTo(pic, { yPercent: -6 }, {
      yPercent: 6,
      ease: 'none',
      scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  }
});

// Odśwież pozycje po załadowaniu obrazów i fontów
addEventListener('load', () => ScrollTrigger.refresh());
