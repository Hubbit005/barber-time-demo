/** Lekkie efekty poza hero: nagłówek, wjazd sekcji, przechylenie kart, mapa na klik. */

// Nagłówek: tło po zjechaniu z hero
const header = document.querySelector<HTMLElement>('[data-header]');
const sticky = document.querySelector<HTMLElement>('[data-sticky-cta]');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lastY = window.scrollY;
const onScroll = () => {
  const y = window.scrollY;
  header?.classList.toggle('is-solid', y > 40);
  // menu chowa się przy przewijaniu w dół i wraca przy przewijaniu w górę (bez animacji przy ograniczonym ruchu)
  if (!calm && Math.abs(y - lastY) > 4) {
    header?.classList.toggle('is-hidden', y > lastY && y > 160 && !header.contains(document.activeElement));
    lastY = y;
  }
  sticky?.classList.toggle('is-visible', y > window.innerHeight * 0.55);
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Wjazd sekcji
const io = new IntersectionObserver(
  (entries) => {
    for (const en of entries) {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    }
  },
  { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
);
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

// Przechylenie kart cennika (tylko kursor)
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll<HTMLElement>('.tilt').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', `${(x * 10).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--rx', '0deg');
    });
  });
}

// Mapa Google ładowana dopiero po kliknięciu
document.querySelector<HTMLButtonElement>('[data-map-load]')?.addEventListener('click', (e) => {
  const btn = e.currentTarget as HTMLButtonElement;
  const box = btn.closest<HTMLElement>('[data-map]')!;
  const iframe = document.createElement('iframe');
  iframe.src = box.dataset.src!;
  iframe.title = box.dataset.title || 'Mapa';
  iframe.loading = 'lazy';
  iframe.referrerPolicy = 'no-referrer-when-downgrade';
  iframe.className = 'absolute inset-0 size-full border-0';
  iframe.setAttribute('allowfullscreen', '');
  box.querySelector('[data-map-placeholder]')?.remove();
  box.appendChild(iframe);
});
