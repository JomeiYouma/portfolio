# Portfolio v2

The current version of the portfolio, live at
https://jomeiyouma.github.io/portfolio/. React 19 and Vite, with GSAP and
Motion for animation, three.js (through React Three Fiber) for the 3D scenes
and OGL for the project gallery. See the [root README](../README.md) for an
overview of the project.

## Scripts

Run from this folder, after `npm install`.

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build in `dist/`, then the prerender step |
| `npm run build:no-prerender` | Production build only |
| `npm run prerender` | Prerender an existing `dist/` (see below) |
| `npm run preview` | Serve `dist/` locally |
| `npm run lint` | ESLint |
| `npm run convert-images` | Convert the PNGs in `public/assets/images/` to WebP (quality 80) and delete the originals; `og-image.png` is kept |
| `npm run make-textures` | Regenerate the two paper and wood grain textures of the Origami theme in `public/assets/textures/` |

The site is built for the `/portfolio/` base path (`vite.config.js`), so asset
URLs in code go through `asset()` from `src/utils/asset.js`.

### Prerender

`scripts/prerender.mjs` serves `dist/` on port 4178, opens it in headless
Chrome with Puppeteer and writes the rendered page back to `dist/index.html`,
so the content is in the HTML before any JavaScript runs. It needs a Chrome or
Chromium binary: the usual install paths on Windows, macOS and Linux are
tried, or set `CHROME_PATH`. The opening sequence never plays under
automation, so the snapshot is the default theme.

## How it is organised

```
src/
  App.jsx            theme root, opening sequence, quote and legal dialogs
  themes/            one folder per theme; registry.js lists them
  intro/barillet/    the opening sequence
  sections/          sections of the Neon theme
  components/        shared components (dialogs, cursor, gallery, controls…)
  hooks/             language, contrast, theme, GitHub data, scroll spy, media queries
  data/              content: translations, projects, games, skills, sections
  styles/            global and Neon styles, high-contrast overrides
  utils/             asset paths, low-performance detection, canvas text
scripts/             prerender and asset generation
public/assets/       images, documents, fonts, sounds, textures, 3D model
```

### Themes

Each theme is a root component that owns its whole layout and navigation;
the content is shared. `src/themes/registry.js` lists them in the order of the
Shift+click cycle (a long press on touch screens). The first one ships in the
main bundle, the others are loaded on first use. The choice is stored in
`localStorage` under `portfolio-theme`, and an inline script in `index.html`
sets `<html data-theme>` before the first paint.

- **Neon** (default): dark, neon green, seven pages snapped on a horizontal
  strip on desktop, stacked vertically on phones. Viewports outside the two
  supported ranges get a notice instead of a broken layout.
- **Riso**: two inks on paper, ordered dithering, one long page.
- **Galerie**: an exhibition in a 3D rotunda, one wall per section, with a
  plain "plan view" when WebGL or room is lacking.
- **Origami**: a paper map in 3D that unrolls as the visitor scrolls, on an
  explorer's desk, with a paper note pinned at each stop; without WebGL, or
  on request, the same notes laid on the desk ("map view").

### Opening sequence

`src/intro/barillet/` holds the opening sequence: a revolver with one round
per theme, a spin, and a bottle to shoot; the round that breaks it opens its
theme through the shattered screen, with recorded and synthesised sound.
Without WebGL or with reduced motion it becomes a row of rounds to pick from.
It is loaded only when it plays: once per browser session, not for a deep
link to a section, and never under automation. `?intro=1` forces it and
`?intro=0` skips it.

### Language and contrast

The interface is in French and English (`src/data/translations.json`, hook
`useI18n`). The default follows the browser language and the choice is kept
in `localStorage`. The contrast button toggles a high-contrast mode
(`aaa-contrast` class on `<body>`, rules in `src/styles/aaa-contrast.css` and
in each theme stylesheet), also kept in `localStorage`.

### Content

Projects, games, skills, testimonials and all interface text live in
`src/data/`. Recent repositories come from the GitHub REST API and the
contribution graph from a public contributions API; both are cached for the
browsing session. The quote form posts to Formspree
(`VITE_FORMSPREE_ENDPOINT` overrides the default endpoint).

## Credits

Sound effects: see `public/assets/sounds/LICENSES.md`. Hand model: see
`public/assets/models/LICENSE-generic-hand.md`.
