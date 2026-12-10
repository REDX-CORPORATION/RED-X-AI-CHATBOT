/*
 * JituxX AI — Force Field Background
 * Vanilla JavaScript adaptation of the supplied React + p5 component.
 * The app itself stays plain HTML/CSS; no React build step is required.
 */
(() => {
  "use strict";

  const host = document.getElementById("forceFieldBackground");
  if (!host || typeof window.p5 !== "function") return;

  const SOURCE_IMAGE = "https://cdn.pixabay.com/photo/2024/12/13/20/29/alps-9266131_1280.jpg";
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const settings = {
    hue: 210,
    saturation: 78,
    minStroke: 0.75,
    maxStroke: 2.35,
    density: 0.78,
    forceStrength: 15,
    magnifierRadius: 155,
    friction: 0.88,
    restoreSpeed: 0.045,
    imageInvert: true,
    threshold: 255
  };

  const sketch = (p) => {
    let originalImage = null;
    let imagePixels = null;
    let particles = [];
    let palette = [];
    let currentTheme = document.body.dataset.theme || "dark";
    let pointer = { x: -10000, y: -10000, active: false };
    let pointerEase = { x: -10000, y: -10000 };
    let spacing = 14;
    let canvasReady = false;

    const getSpacing = () => {
      if (window.innerWidth <= 520) return 19;
      if (window.innerWidth <= 900) return 16;
      return 13;
    };

    const createPalette = () => {
      palette = [];
      p.push();
      p.colorMode(p.HSL, 360, 100, 100, 1);
      for (let i = 0; i < 12; i += 1) {
        const ratio = i / 11;
        // Cool blue-cyan particles on dark surfaces; deeper blue particles on light surfaces.
        const lightness = currentTheme === "light"
          ? p.map(ratio, 0, 1, 25, 53)
          : p.map(ratio, 0, 1, 83, 56);
        const saturation = currentTheme === "light" ? 72 : 76;
        palette.push(p.color(settings.hue, saturation, lightness, currentTheme === "light" ? 0.68 : 0.82));
      }
      p.pop();
    };

    const readImagePixels = () => {
      if (!originalImage || !p.width || !p.height) return false;
      const workingImage = originalImage.get();
      workingImage.resize(p.width, p.height);
      workingImage.filter(p.GRAY);
      workingImage.loadPixels();
      const pixels = workingImage.pixels;
      if (!pixels || !pixels.length) return false;

      // Cache only the grayscale brightness map; it is sampled when particles are built.
      imagePixels = new Uint8Array(p.width * p.height);
      for (let i = 0, j = 0; i < pixels.length; i += 4, j += 1) {
        const value = pixels[i] ?? 0;
        imagePixels[j] = settings.imageInvert ? 255 - value : value;
      }
      return true;
    };

    const sampleFallbackTone = (x, y) => {
      // Procedural mountain-like luminance map used only when the image cannot load.
      const nx = x / Math.max(1, p.width);
      const ny = y / Math.max(1, p.height);
      const ridgeNoise = p.noise(nx * 4.2 + 2.1, 0.35) * 0.19;
      const ridge = 0.37 + ridgeNoise + Math.sin(nx * 11.5) * 0.065;
      const terrain = p.noise(nx * 5.3 + 8, ny * 5.3 + 3);
      const mountainMask = ny > ridge + (terrain - 0.5) * 0.36;
      const tone = mountainMask ? 92 + terrain * 105 : 165 + terrain * 82;
      return settings.imageInvert ? 255 - tone : tone;
    };

    const getTone = (x, y) => {
      if (!imagePixels) return sampleFallbackTone(x, y);
      const px = Math.max(0, Math.min(p.width - 1, Math.floor(x)));
      const py = Math.max(0, Math.min(p.height - 1, Math.floor(y)));
      return imagePixels[px + py * p.width] ?? 0;
    };

    const generateParticles = () => {
      particles = [];
      spacing = getSpacing();
      const jitterScale = 0.0027;
      for (let y = 0; y < p.height; y += spacing) {
        for (let x = 0; x < p.width; x += spacing) {
          if (p.random() > settings.density) continue;

          const nx = (p.noise(x * jitterScale, y * jitterScale) - 0.5) * spacing * 0.42;
          const ny = (p.noise((x + 530) * jitterScale, (y + 530) * jitterScale) - 0.5) * spacing * 0.42;
          const px = x + nx;
          const py = y + ny;
          const tone = getTone(px, py);

          if (tone >= settings.threshold) continue;
          particles.push({
            x: px,
            y: py,
            originX: px,
            originY: py,
            vx: 0,
            vy: 0,
            tone
          });
        }
      }
    };

    const rebuild = () => {
      if (!canvasReady) return;
      readImagePixels();
      createPalette();
      generateParticles();
    };

    const updateParticles = () => {
      const forceRadius = settings.magnifierRadius;
      const radiusSquared = forceRadius * forceRadius;
      const forcePower = settings.forceStrength;

      for (const particle of particles) {
        if (pointer.active) {
          const dx = particle.x - pointerEase.x;
          const dy = particle.y - pointerEase.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared > 0.01 && distanceSquared < radiusSquared) {
            const distance = Math.sqrt(distanceSquared);
            const falloff = 1 - distance / forceRadius;
            const impulse = forcePower * falloff * falloff / Math.max(18, distance);
            particle.vx += (dx / distance) * impulse;
            particle.vy += (dy / distance) * impulse;
          }
        }

        particle.vx *= settings.friction;
        particle.vy *= settings.friction;
        particle.vx += (particle.originX - particle.x) * settings.restoreSpeed;
        particle.vy += (particle.originY - particle.y) * settings.restoreSpeed;
        particle.x += particle.vx;
        particle.y += particle.vy;
      }
    };

    const renderParticles = () => {
      p.clear();
      if (!particles.length) return;

      if (pointer.active) {
        pointerEase.x = p.lerp(pointerEase.x, pointer.x, 0.13);
        pointerEase.y = p.lerp(pointerEase.y, pointer.y, 0.13);
      }

      updateParticles();
      p.noFill();
      for (const particle of particles) {
        const colorIndex = Math.max(0, Math.min(11, Math.floor((particle.tone / 255) * 11)));
        const color = palette[colorIndex];
        if (!color) continue;
        const radius = Math.hypot(particle.x - pointerEase.x, particle.y - pointerEase.y);
        const magnified = pointer.active && radius < settings.magnifierRadius
          ? 1 + (1 - radius / settings.magnifierRadius) * 0.8
          : 1;
        const weight = p.map(particle.tone, 0, 255, settings.minStroke, settings.maxStroke) * magnified;
        p.stroke(color);
        p.strokeWeight(Math.max(0.55, weight));
        p.point(particle.x, particle.y);
      }
    };

    p.setup = () => {
      p.pixelDensity(1);
      const canvas = p.createCanvas(window.innerWidth, window.innerHeight);
      canvas.parent(host);
      canvas.elt.setAttribute("aria-hidden", "true");
      canvas.elt.style.pointerEvents = "none";
      p.frameRate(reduceMotion ? 12 : 40);
      canvasReady = true;
      createPalette();

      // Load the same mountain source used by the supplied component.
      p.loadImage(
        SOURCE_IMAGE,
        (loadedImage) => {
          originalImage = loadedImage;
          rebuild();
        },
        () => {
          console.warn("JituxX AI: Force Field image unavailable; using procedural particle map.");
          originalImage = null;
          imagePixels = null;
          generateParticles();
        }
      );
    };

    p.draw = () => {
      if (canvasReady) renderParticles();
    };

    p.windowResized = () => {
      p.resizeCanvas(window.innerWidth, window.innerHeight);
      if (originalImage) rebuild();
      else generateParticles();
    };

    // Track the cursor globally: this preserves normal interaction with the chat UI.
    const onPointerMove = (event) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!pointer.active) {
        pointerEase.x = event.clientX;
        pointerEase.y = event.clientY;
      }
      pointer.active = true;
    };
    const onPointerLeave = () => { pointer.active = false; };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerLeave);
    document.documentElement.addEventListener("mouseleave", onPointerLeave);

    const themeObserver = new MutationObserver(() => {
      const nextTheme = document.body.dataset.theme || "dark";
      if (nextTheme !== currentTheme) {
        currentTheme = nextTheme;
        createPalette();
      }
    });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });

    // p5's remove() disposes of its sketch on page teardown. The listeners above
    // are intentionally scoped to this page instance.
  };

  try {
    new window.p5(sketch, host);
  } catch (error) {
    console.error("JituxX AI: Could not initialize Force Field background.", error);
  }
})();
