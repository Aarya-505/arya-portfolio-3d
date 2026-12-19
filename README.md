# Arya Mohanrao Mandke · 3D Portfolio

An interactive 3D version of my portfolio. A Three.js scene (glowing core, orbit rings, starfield and floating wireframes) reacts to scrolling and the pointer, with 3D tilt cards, a draggable skills globe, project galleries and a Netlify contact form.

## Features
- Three.js background scene; the camera travels through the scene as you scroll
- 3D tilt on the portrait, stats and project cards
- Draggable 3D skills globe
- Project filters and a gallery modal with keyboard and swipe support
- Responsive layout; lighter scene on phones; respects *reduce motion*; falls back to a plain background without WebGL
- Netlify Forms contact form

## Built with
HTML, CSS, vanilla JavaScript, [Three.js](https://threejs.org) r170 (bundled in `assets/vendor`, no CDN needed).

## Run locally
Serve the folder with any local server (for example VS Code **Live Server**) and open `index.html`.
The contact form works only on the deployed Netlify site.
