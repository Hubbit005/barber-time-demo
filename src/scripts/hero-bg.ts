/** Paralaksa kształtów tła w hero: tylko kursor (desktop), maks. ok. 14 px, bez canvasu. */
export function initHeroBg(hero: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const layers = [...hero.querySelectorAll<HTMLElement>('[data-depth]')].map((el) => ({
    el,
    d: Number(el.dataset.depth) || 1,
  }));
  const MAX = 10; // px przy depth 1 (najgłębsza warstwa 1,4 → 14 px)
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
  const loop = () => {
    cx += (tx - cx) * 0.06;
    cy += (ty - cy) * 0.06;
    for (const { el, d } of layers) el.style.transform = `translate3d(${(cx * MAX * d).toFixed(2)}px, ${(cy * MAX * d).toFixed(2)}px, 0)`;
    raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002 ? requestAnimationFrame(loop) : 0;
  };
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  hero.addEventListener('pointerleave', () => {
    tx = ty = 0;
    if (!raf) raf = requestAnimationFrame(loop);
  });
}
