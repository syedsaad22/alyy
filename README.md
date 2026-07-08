# Flap Marketing — Site Redesign

A ground-up redesign of [flapmarketing.com](https://www.flapmarketing.com) built as an
immersive single-page experience around one idea: **we make brands take flight**.

## The experience

- **WebGL hero (Three.js)** — a "murmuration wing" of ~13,000 GPU particles shaped like
  spread wings, animated by simplex noise and a travelling wing-beat wave. It reacts to
  the cursor (particles scatter, camera parallax) and lifts away as you scroll.
- **GSAP + ScrollTrigger choreography** — preloader with counter and curtain lift,
  masked-line hero reveal, per-character section titles, word-by-word manifesto scrub,
  pinned horizontal services rail with progress bar, stacking process cards,
  scroll-scrubbed footer wordmark.
- **Lenis smooth scrolling** wired into the GSAP ticker; marquee speed reacts to scroll
  velocity.
- **Micro-interactions** — custom cursor with contextual labels ("View", "Drag"),
  magnetic buttons with elastic release, rolling-label buttons, 3D tilt cards,
  full-screen menu with clip-path wipe and staggered links, live Dubai clock,
  cursor-following CTA aurora, film-grain overlay.

## UX / accessibility

- Semantic HTML, skip link, ARIA states on menu/slider, keyboard support (Escape closes
  the menu), visible focus styles.
- `prefers-reduced-motion` honoured: WebGL, smooth scroll and animations are disabled;
  a static gradient stands in for the hero.
- No-JS fallback: content renders fully without JavaScript (initial hidden states are
  set by JS, not CSS).
- Responsive: the horizontal services rail becomes a vertical stack under 860px; the
  custom cursor only activates on fine pointers.
- SEO: meta/OG tags plus `ProfessionalService` JSON-LD with the Business Bay address.

## Stack

Zero build step, zero external requests — everything is vendored:

```
index.html          # single-page markup
css/styles.css      # design system (Syne display / Space Grotesk body, self-hosted)
js/main.js          # orchestration: preloader, scroll choreography, interactions
js/webgl.js         # Three.js particle-wing hero (custom GLSL)
vendor/             # gsap, ScrollTrigger, lenis, three (pinned local builds)
assets/fonts/       # woff2 (OFL-licensed via Fontsource)
```

Serve statically from the repo root, e.g. `python3 -m http.server` — no install needed.

## Content notes

- Copy is grounded in the live brand: services, 900+ global brands, testimonials,
  contact details and the Business Bay address.
- The "Selected work" grid uses representative, industry-labelled placeholders —
  swap in real case studies and imagery before launch.
