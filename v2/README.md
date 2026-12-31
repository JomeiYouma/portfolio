# Portfolio v2

The live version of the portfolio: a React 19 single-page site built with Vite and served by GitHub Pages under `/portfolio/`. The [root README](../README.md) describes what it shows and how it is deployed.

## Scripts

```bash
npm install
npm run dev                  # development server
npm run build                # production build, then the prerender step
npm run build:no-prerender   # production build only
npm run preview              # serves dist/
npm run lint
npm run convert-images       # replaces the PNG images with WebP
npm run make-textures        # regenerates the paper textures of Origami
```

The prerender step opens the built page in a local Chrome or Chromium and saves the French markup into `dist/index.html`, for search engines. Set `CHROME_PATH` if no browser is found.

`scripts/import-mc-model.mjs` brings a Minecraft entity model into the Origami scene. Its usage is at the top of the file.

## Structure

```
src/App.jsx           shared state: language, contrast, theme, dialogs, opening sequence
src/themes/           one folder per theme, listed in registry.js
src/sections/         sections of the Neon theme
src/components/       shared components (dialogs, display controls) and those of Neon
src/intro/barillet/   opening sequence: a revolver whose chambers pick the theme
src/animations/       horizontal strip of the Neon theme
src/data/             content: translations, projects, games, skills, list of sections
src/hooks/, utils/    language, contrast, theme, dialogs, GitHub data, performance check
public/assets/        images, fonts, documents, icons
```

## Themes

A theme owns its whole layout and navigation. The content is shared.

| Theme | Layout |
| --- | --- |
| Neon (default) | Horizontal strip on a computer, vertical page on a phone. Windows too small for it get a notice with a button to the Riso theme |
| Riso | Vertical page styled as a two-ink print |
| Galerie | 3D rotunda with one room per section, or the same content as a plain page ("plan view") |
| Origami | Paper map in 3D that unrolls with the scroll |

To add one, create a component in `src/themes/<id>/`, scope its stylesheet to `html[data-theme="<id>"]` and add it to `registry.js`. The themes other than Neon are separate chunks, loaded on first use.

## Behaviour worth knowing

- `?intro=0` skips the opening sequence.
- `#projects`, `#contact` and the other ids of `src/data/sections.json` open the page on that section, in every theme (`src/utils/deepLink.js`).
- Every dialog goes through `useDialog`, which makes the page behind inert and handles focus and Escape. Dialogs must be portaled to `<body>`.
- Modest machines and reduced-motion visitors get the `low-perf` class on `<html>` (`src/utils/perf.js`), which switches off the costly effects.
