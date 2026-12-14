# Portfolio

Personal portfolio of Raphaël Madoré (Youma), creative developer.

**Live:** https://jomeiyouma.github.io/portfolio/

## What it shows

- Projects with a detail view, a section for browser games, skills, testimonials, services and contact, with a quote request form
- An opening sequence where the visitor picks a theme by loading a revolver and shooting a bottle (skippable, once per session)
- Four themes (Neon, Riso, Galerie, Origami), switched with Shift+click on the contrast button (long press on touch screens); Galerie is a 3D exhibition rotunda and Origami a paper map in 3D that unrolls as you scroll
- French and English, switchable at any time
- A high-contrast mode for readability
- Recent GitHub activity, fetched from the GitHub API

## Stack

React 19, Vite, GSAP, Motion, three.js with React Three Fiber, OGL, prerendered with Puppeteer.

## Structure

```
v2/                           current version (see v2/README.md)
.github/workflows/            builds v2 and deploys it to GitHub Pages
index.html, assets/, data/    first version: static HTML, CSS and JavaScript
```

The live site is `v2`. Only part of the first version is kept at the root, for reference: its stylesheets and scripts were removed when v2 shipped, and the complete version is in the history before commit `bc78b81`.

## Run locally

Node 22.12 or later is recommended: Vite needs 20.19+, and Puppeteer (prerender step) declares 22.12+.

```bash
cd v2
npm install
npm run dev                  # development server
npm run build                # production build, followed by the prerender step (needs Chrome)
npm run build:no-prerender   # production build only
npm run preview              # serve the build
npm run lint
```

`v2/README.md` lists the other scripts and describes how the code is organised.

## Deployment

Every push to `main` runs the GitHub Actions workflow, which builds `v2` and publishes `v2/dist` to GitHub Pages.

## Context

Personal project, built and maintained alongside multimedia and web development studies.
