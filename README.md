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

## Full-screen navigation

Scroll, swipe vertically, or use the up and down arrows or Page Up and Page Down to switch views. The header links, footer links and browser history use the same section hashes. Projects, skills and experience have their own selectors. A section that cannot fit at the current zoom level scrolls internally before a new gesture switches views.

On phones, scroll vertically through Projects. The category filters stay visible, and Details expands each project's notes and features. A separate swipe at either end leaves the gallery. The animated artwork in `src/projectArt.ts` draws only while visible. Swipe sideways across skill tags to change selections, or drag horizontally on the 3D portrait and brain to rotate the artwork. Direct links to other sections defer the portrait model download until Home is visible.

`src/useViews.ts` handles navigation. Inactive views stay mounted so selections and contact drafts survive a view change. The header pause control and the system reduced-motion preference disable crossfades and automatic motion.

`src/ParticleField.tsx` draws a pointer-responsive network and a continuous particle wave behind the page. The wave changes shape as sections switch and reverses direction when navigating back. The skills map in `src/SkillBrain.tsx` uses Three.js to rotate and project a procedural point cloud onto a canvas. Its markers correspond to the selected skill group in list order. Select a marker, use the arrow buttons or choose a skill heading to highlight it.

`src/TitleLine.tsx` samples the heading text and synchronizes the particle effect with its CSS mask. The canvas is cleared when the animation ends.

`src/MotionArt.tsx` draws the globe, Experience sculpture and waveform while they are visible. The Experience tabs interpolate between the hourglass, graduation cap and medal defined in `src/sculpture.ts`. The globe uses latitude slices in `src/data/coastlines.json` derived from [Natural Earth land polygons at 1:110m](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson).
