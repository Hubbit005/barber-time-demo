# Barber Time: strona demo

Jednostronicowa strona demonstracyjna barbershopu Barber Time (ul. Bolesława Chrobrego 29, Gorzów Wielkopolski).
Projekt nie jest stroną publiczną firmy: ma `noindex, nofollow` i `robots.txt` z `Disallow: /`.

Adres po wdrożeniu: https://hubbit005.github.io/barber-time-demo/

## Technologia
- Astro 5 + Tailwind 4, strona statyczna.
- Three.js: realistyczny fotel barberski, model GLB wygenerowany w Higgsfield (Meshy), skompresowany gltf-transform (meshopt + WebP):
  `public/models/fotel.glb` (desktop, tekstury 2048 px, 1,5 MB) i `public/models/fotel-mobile.glb` (telefon, 1024 px, uproszczona siatka, 0,8 MB).
  Scena w `src/scripts/hero3d.ts`, ładowana leniwie po zdarzeniu `load`.
- Tło sceny: rozmyte i przyciemnione wnętrze salonu, wycięte z tła zdjęć realizacji w Booksy (`src/assets/booksy/salon-tlo-*.jpg`).
- PL / UA: słownik w `src/data/i18n.ts`, bez bibliotek i18n.
- Dane firmy i cennik: `src/data/business.ts`.

## Scena 3D i wersja statyczna
Statyczny obraz (grafika Higgsfield) pokazuje się, gdy:
- włączone jest `prefers-reduced-motion`,
- brak WebGL albo WebGL działa programowo (bez GPU),
- pierwsze klatki renderują się wolniej niż ok. 14 FPS.

Parametr `?3d` w adresie wymusza scenę 3D (np. `.../barber-time-demo/?3d`).

## Uruchomienie
```bash
npm install
npm run dev
```

Build produkcyjny: `npm run build`, podgląd: `npm run preview`.

## Wdrożenie
GitHub Actions (`.github/workflows/deploy.yml`, `withastro/action`) publikuje stronę na GitHub Pages po każdym pushu do `main`.
