# Barber Time: strona demo

Jednostronicowa strona demonstracyjna barbershopu Barber Time (ul. Bolesława Chrobrego 29, Gorzów Wielkopolski).
Projekt nie jest stroną publiczną firmy: ma `noindex, nofollow` i `robots.txt` z `Disallow: /`.

Adres po wdrożeniu: https://hubbit005.github.io/barber-time-demo/

## Technologia
- Astro 5 + Tailwind 4, strona statyczna.
- Hero: neon Barber Time (`src/components/NeonSign.astro`, `src/scripts/neon.ts`) jako przycisk z `aria-pressed`.
  Każdy element szyldu to osobna warstwa SVG z własnym blaskiem. Domyślnie zgaszony; klik, Enter lub spacja zapala go
  (3 mrugnięcia w 0,8 s, brzęczenie z Web Audio), ponowny klik gasi. Przy `prefers-reduced-motion` zapala się bez mrugania.
- Tło hero: wolny gradient (bordo, grafit, bursztyn, cykl 26 s) i subtelne kształty z paralaksą kursora
  (`src/scripts/hero-bg.ts`), tylko CSS i lekki JS, bez canvasu i WebGL.
- Paleta: Midnight Cherry #430107 (ciemne sekcje), wiśniowa czerń #160003 (hero, stopka), Powder White #FFEFEF
  (jasne sekcje), Amber Yellow #FECD00 (neon, główne przyciski, ceny na ciemnym tle, stany aktywne).
  Sekcje naprzemiennie ciemne i jasne; kolory tekstu wg sekcji (`theme-dark`, `theme-light`, `theme-abyss` w `global.css`).
- Fonty: Playfair Display (nagłówki, ceny), Manrope (tekst), Sacramento (neon); wszystkie z polskimi znakami, Playfair i Manrope z cyrylicą.
- Model 3D fotela (Higgsfield, Meshy) zostaje w `public/models/` do ewentualnego użycia w sekcji „Barberka”.
- PL / UA: słownik w `src/data/i18n.ts`, bez bibliotek i18n.
- Animacje: Lenis (płynny scroll) + GSAP ScrollTrigger i SplitText (`src/scripts/animations.ts`), ładowane tylko bez `prefers-reduced-motion`.
- Dane firmy i cennik: `src/data/business.ts`.

## Uruchomienie
```bash
npm install
npm run dev
```

Build produkcyjny: `npm run build`, podgląd: `npm run preview`.

## Wdrożenie
GitHub Actions (`.github/workflows/deploy.yml`, `withastro/action`) publikuje stronę na GitHub Pages po każdym pushu do `main`.
