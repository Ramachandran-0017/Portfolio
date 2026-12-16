# Ramachandran G — AI & Full-Stack Portfolio

A React and TypeScript portfolio built with Vite, Three.js, Motion and Lucide. Fonts, artwork and assistant data are served locally.

## Development

Run `npm ci`, then `npm run dev`. Open the displayed URL including `/Portfolio/`. Run `npm run build` to type-check and build into `dist/`, then `npm run preview` to inspect the production version. GitHub Pages uses the base path set in `vite.config.ts`.

## Content

- Update profile links, skills, work, education and certifications in `src/data/portfolio.ts`. Replace `public/resume.pdf` when the résumé changes.
- Edit the introduction in `src/App.tsx` and the biography in `src/Sections.tsx`.
- `src/Assistant.tsx` fits a nearest-neighbor classifier to short example questions. It ranks normalized TF-IDF vectors by cosine similarity and returns a prepared answer or a fallback. It has no API key, server or conversation memory. Update the examples and responses alongside the profile, including each project's `queries` field.
- The contact form in `src/Sections.tsx` uses [FormSend](https://formsend.co/docs) in anonymous mode. The recipient is `profile.email`. Visitors can also open a draft in their own email app. The form clears only when FormSend confirms one email is queued and the submission passed its spam check. A queued email can take several minutes to arrive. Check the recipient inbox and spam folder to verify delivery.

## Three.js artwork

The portrait starts facing forward. The eyes follow the pointer slightly ahead of the head. It holds the last pose when the pointer stops, with an occasional blink. Drag any scene horizontally to spin it in either direction. When the canvas has keyboard focus, the arrow keys turn the scene in 15° steps and Home centers it. Pausing motion disables pointer tracking and blinking while keeping drag and keyboard controls available.

`src/portrait.ts` samples a head mesh, torus knot, sphere and plane into particle clouds. A shader animates the plane as a wave field with pointer-controlled ripples. The renderer loads on demand and stops drawing offscreen. The site respects reduced motion and provides manual controls. A static render at `public/portrait.webp` replaces the WebGL scene when necessary.

The head mesh and still derive from [Infinite, 3D Head Scan by Lee Perry-Smith](https://github.com/mrdoob/three.js/tree/r180/examples/models/gltf/LeePerrySmith), distributed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). See [the model credit](public/face-license.txt).

## Section animations

Use the pause button in the header to stop motion across the site. Visitors who prefer reduced motion start with animations paused.

`src/ParticleField.tsx` draws a pointer-responsive network behind the page. Section transitions use native scroll timelines where supported. The skills map in `src/SkillBrain.tsx` uses Three.js to rotate and project a procedural point cloud onto a canvas. Its markers correspond to the selected skill group in list order. Select a marker, use the arrow buttons or choose a skill heading to highlight it.

`src/MotionArt.tsx` draws the globe, hourglass and waveform on 2D canvases while they are visible. The globe uses latitude slices in `src/data/coastlines.json` derived from [Natural Earth land polygons at 1:110m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson).
