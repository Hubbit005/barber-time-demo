# Barber Time: strona demo

Jednostronicowa strona demonstracyjna barbershopu Barber Time (ul. Bolesława Chrobrego 29, Gorzów Wielkopolski).
Projekt nie jest stroną publiczną firmy: ma `noindex, nofollow` i `robots.txt` z `Disallow: /`.

Adres po wdrożeniu: https://hubbit005.github.io/barber-time-demo/

## Technologia
- Astro 5 + Tailwind 4, strona statyczna.
- Hero: interaktywny neonowy szyld odtworzony z logo (`src/components/NeonSign.astro`, `src/scripts/neon.ts`).
  Każdy element (okrąg, słupek, grzebień, nożyczki, maszynka, napis „Barber”, napis „Time”) to osobna warstwa SVG
  z własnym blaskiem (filtry SVG liczone raz, migotanie przez `opacity` na GPU). Ściana z betonu w CSS.
  Neon startuje zgaszony, zapala się po kliknięciu lub dotyku (z cichym brzęczeniem z Web Audio) albo sam po 3 s.
- Słupek barberski 3D (Three.js, `src/scripts/pole3d.ts`) ładowany leniwie; na renderze programowym (bez GPU)
  i przy `prefers-reduced-motion` pokazuje jedną nieruchomą klatkę. `?3d` w adresie wymusza animację.
- Paleta: Midnight Cherry #430107 (ciemne sekcje), wiśniowa czerń #160003 (hero, stopka), Powder White #FFEFEF
  (jasne sekcje), Amber Yellow #FECD00 (neon, główne przyciski, ceny na ciemnym tle, stany aktywne).
  Sekcje naprzemiennie ciemne i jasne; kolory tekstu wg sekcji (`theme-dark`, `theme-light`, `theme-abyss` w `global.css`).
- Fonty: Playfair Display (nagłówki, ceny), Manrope (tekst), Sacramento (neon); wszystkie z polskimi znakami, Playfair i Manrope z cyrylicą.
- Słupek 3D ładowany tylko od 768 px szerokości; na telefonie ukryty.
- Model 3D fotela (Higgsfield, Meshy) zostaje w `public/models/` do ewentualnego użycia w sekcji „Barberka”.
- PL / UA: słownik w `src/data/i18n.ts`, bez bibliotek i18n.
- Dane firmy i cennik: `src/data/business.ts`.

## Uruchomienie
```bash
npm install
npm run dev
```

Build produkcyjny: `npm run build`, podgląd: `npm run preview`.

## Wdrożenie
GitHub Actions (`.github/workflows/deploy.yml`, `withastro/action`) publikuje stronę na GitHub Pages po każdym pushu do `main`.
