# Barber Time: strona demo

Jednostronicowa strona demonstracyjna barbershopu Barber Time (ul. Bolesława Chrobrego 29, Gorzów Wielkopolski).
Projekt nie jest stroną publiczną firmy: ma `noindex, nofollow` i `robots.txt` z `Disallow: /`.

Adres po wdrożeniu: https://hubbit005.github.io/barber-time-demo/

## Technologia
- Astro 5 + Tailwind 4, strona statyczna.
- Three.js: fotel barberski zbudowany z prymitywów (`src/scripts/hero3d.ts`), ładowany leniwie po zdarzeniu `load`.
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
