JituxX AI — Force Field Background

Files
- index.html: updated chat page and loads p5.js + the Force Field effect.
- style.css: glassmorphism styling, dark/light themes, and responsive layout.
- force-field.js: vanilla JavaScript adaptation of the supplied React ForceFieldBackground component.

Install
1. Replace your existing index.html and style.css with these files.
2. Add force-field.js beside them (same folder as app.js).
3. Keep your existing app.js unchanged.

Notes
- The background uses p5.js 1.9.0 from jsDelivr CDN; an internet connection is needed for the interactive canvas library.
- The mountain image is used as the particle brightness map. If it cannot be reached, the effect generates a procedural mountain-like particle map instead.
- No React, Next.js, Tailwind, or Framer Motion setup is required for this static HTML project.
