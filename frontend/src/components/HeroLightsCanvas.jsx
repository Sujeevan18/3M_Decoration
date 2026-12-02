import { useEffect, useRef } from 'react';

// Strictly yellow and warm golden LED palette
const GOLD_PALETTE = [
  [255, 245, 190], // crisp pale yellow-white core
  [255, 218, 86],  // bright yellow gold
  [255, 186, 42],  // warm deep amber gold
  [255, 228, 128]  // champagne gold
];

function makeRng(seed = 73921) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createGlowSprite(size, rgb) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 253, 232, 1)');
  grad.addColorStop(0.14, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.94)`);
  grad.addColorStop(0.42, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.30)`);
  grad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function createStarSprite(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const half = size / 2;

  const glow = g.createRadialGradient(half, half, 0, half, half, half);
  glow.addColorStop(0, 'rgba(255, 255, 240, 1)');
  glow.addColorStop(0.24, 'rgba(255, 220, 102, 0.78)');
  glow.addColorStop(1, 'rgba(255, 186, 40, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, size, size);

  g.strokeStyle = 'rgba(255, 249, 218, 0.92)';
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(half, 3);
  g.lineTo(half, size - 3);
  g.moveTo(3, half);
  g.lineTo(size - 3, half);
  g.stroke();
  return c;
}

function buildScene(w, h) {
  const rand = makeRng(73921);
  const pixels = [];
  const reflections = [];
  const stars = [];
  const glitters = [];

  const cx = w * 0.5;
  const horizonY = h * 0.62;

  const scheduleReveal = (tierRoll) => {
    // 1.0-2.0s: 25% begin turning on
    // 2.0-3.0s: 55% spread rapidly across open space
    // 3.0-4.6s: remaining 20% complete full illumination
    if (tierRoll < 0.25) return 1.0 + rand() * 0.95;
    if (tierRoll < 0.80) return 1.95 + rand() * 1.02;
    return 2.95 + rand() * 1.45;
  };

  // 1. Perspective overhead pixel LED canopy spanning deep outdoor grounds
  const rows = 16;
  const colsPerRow = 48;
  for (let r = 0; r < rows; r++) {
    const z = 0.08 + (r / (rows - 1)) * 0.92; // 0.08 close -> 1.0 far horizon
    const persp = 1 / (0.28 + z * 1.55);
    const spanW = w * 0.62 * persp;
    const baseY = horizonY - (h * 0.48) * persp * 0.42;
    const sag = (h * 0.085) * persp;

    for (let c = 0; c <= colsPerRow; c++) {
      const u = c / colsPerRow;
      const x = cx + (u - 0.5) * 2 * spanW;
      if (x < -20 || x > w + 20) continue;
      const y = baseY + Math.sin(u * Math.PI) * sag;
      const size = Math.max(3.5, 14 * (1 - z * 0.68));

      pixels.push({
        x,
        y,
        size,
        spriteIdx: (c + r) % GOLD_PALETTE.length,
        revealAt: 1.05 + (1 - z) * 0.55 + Math.abs(u - 0.5) * 1.1 + rand() * 0.95,
        fadeDuration: 0.45 + rand() * 0.35,
        twinkleSpeed: 1.0 + rand() * 1.8,
        twinkleOffset: u * 7 + r * 0.9,
        flashPeriod: 5 + rand() * 8,
        flashOffset: rand() * 10,
        baseAlpha: 0.48 + (1 - z) * 0.42
      });
    }
  }

  // 2. Vertical pixel LED curtain columns flanking left & right outdoor perimeter
  const sideCols = 14;
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < sideCols; k++) {
      const z = 0.14 + (k / (sideCols - 1)) * 0.84;
      const persp = 1 / (0.32 + z * 1.5);
      const x = cx + side * w * (0.44 + (k % 2) * 0.06) * persp;
      if (x < -10 || x > w + 10) continue;

      const topY = horizonY - h * 0.40 * persp;
      const botY = horizonY + h * 0.02 * persp;
      const drops = Math.max(6, Math.round(13 * (1 - z * 0.45)));

      for (let d = 0; d < drops; d++) {
        const v = d / (drops - 1);
        const y = topY + v * (botY - topY);
        pixels.push({
          x: x + (rand() - 0.5) * 2,
          y,
          size: Math.max(4, 12 * (1 - z * 0.6)),
          spriteIdx: (k + d) % GOLD_PALETTE.length,
          revealAt: scheduleReveal(rand()),
          fadeDuration: 0.45 + rand() * 0.35,
          twinkleSpeed: 1.1 + rand() * 1.9,
          twinkleOffset: d * 0.7 + k,
          flashPeriod: 5.5 + rand() * 8,
          flashOffset: rand() * 10,
          baseAlpha: 0.42 + (1 - z) * 0.45
        });
      }

      // Matching ground reflection beneath each curtain pillar
      reflections.push({
        x,
        y: botY + (h - botY) * (0.18 + rand() * 0.45),
        w: Math.max(12, 34 * (1 - z * 0.5)),
        h: Math.max(4, 9 * (1 - z * 0.4)),
        revealAt: 2.2 + rand() * 1.6,
        phase: k + side,
        speed: 0.8 + rand() * 0.6
      });
    }
  }

  // 3. Distant horizon & open lawn field of golden fairy pixels
  const fieldCount = Math.min(520, Math.max(280, Math.floor((w * h) / 3600)));
  for (let i = 0; i < fieldCount; i++) {
    const x = rand() * w;
    const isHorizon = rand() < 0.68;
    const y = isHorizon
      ? horizonY + (rand() - 0.5) * h * 0.24
      : rand() * horizonY;
    pixels.push({
      x,
      y,
      size: 3.5 + rand() * 6.5,
      spriteIdx: Math.floor(rand() * GOLD_PALETTE.length),
      revealAt: scheduleReveal(rand()),
      fadeDuration: 0.5 + rand() * 0.45,
      twinkleSpeed: 0.9 + rand() * 2.1,
      twinkleOffset: rand() * Math.PI * 2,
      flashPeriod: 4 + rand() * 9,
      flashOffset: rand() * 12,
      baseAlpha: 0.36 + rand() * 0.42
    });
  }

  // 4. Additional soft golden reflections across dark ground
  for (let i = 0; i < 36; i++) {
    const u = i / 35;
    reflections.push({
      x: w * (0.04 + u * 0.92),
      y: horizonY + h * (0.06 + rand() * 0.30),
      w: 20 + rand() * 48,
      h: 4 + rand() * 6,
      revealAt: 2.3 + rand() * 1.8,
      phase: rand() * Math.PI * 2,
      speed: 0.7 + rand() * 0.8
    });
  }

  // 5. Small sparkling stars continuously traveling across selected lanes
  for (let i = 0; i < 14; i++) {
    stars.push({
      laneY: h * (0.12 + rand() * 0.58),
      amp: 14 + rand() * 26,
      freq: 1.2 + rand() * 1.6,
      speed: 0.045 + rand() * 0.065,
      offset: rand(),
      size: 16 + rand() * 14,
      dir: i % 2 === 0 ? 1 : -1
    });
  }

  // 6. Subtle golden glitter particles
  for (let i = 0; i < 70; i++) {
    glitters.push({
      x: rand() * w,
      y: rand() * h,
      vx: (rand() - 0.5) * 9,
      vy: -(5 + rand() * 13),
      size: 3.5 + rand() * 5.5,
      phase: rand() * Math.PI * 2,
      speed: 1.8 + rand() * 2.4
    });
  }

  return { pixels, reflections, stars, glitters, horizonY };
}

export default function HeroLightsCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glowSprites = GOLD_PALETTE.map((rgb) => createGlowSprite(64, rgb));
    const starSprite = createStarSprite(48);

    let width = 0;
    let height = 0;
    let scene = null;
    let rafId = 0;
    const start = performance.now();

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(320, Math.floor(rect?.width || window.innerWidth));
      height = Math.max(420, Math.floor(rect?.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scene = buildScene(width, height);
    };

    const draw = (now) => {
      const elapsed = reducedMotion ? 8.0 : (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);

      // 0-1s: Completely black scene (no lights; only 3M logo in CSS is visible)
      if (elapsed >= 1.0 && scene) {
        const { pixels, reflections, stars, glitters, horizonY } = scene;
        ctx.globalCompositeOperation = 'lighter';

        // Warm golden horizon glow (1s -> 5s)
        const atmos = Math.min(1, Math.max(0, (elapsed - 1.0) / 3.8));
        if (atmos > 0) {
          const glow = ctx.createRadialGradient(
            width * 0.5, horizonY * 0.9, 0,
            width * 0.5, horizonY * 0.9, Math.max(width, height) * 0.68
          );
          glow.addColorStop(0, `rgba(255, 198, 62, ${(atmos * 0.22).toFixed(3)})`);
          glow.addColorStop(0.5, `rgba(255, 158, 28, ${(atmos * 0.08).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, width, height);
        }

        // 1. Yellow & warm golden pixel LEDs
        for (let i = 0; i < pixels.length; i++) {
          const p = pixels[i];
          const ignite = Math.min(1, Math.max(0, (elapsed - p.revealAt) / p.fadeDuration));
          if (ignite <= 0) continue;

          const shimmer = 0.70 + 0.30 * Math.sin(elapsed * p.twinkleSpeed + p.twinkleOffset);
          const flashCycle = (elapsed + p.flashOffset) % p.flashPeriod;
          const flash = flashCycle < 0.20 ? Math.sin((flashCycle / 0.20) * Math.PI) * 0.62 : 0;

          ctx.globalAlpha = Math.min(1, ignite * p.baseAlpha * shimmer + flash * ignite);
          const s = p.size * (1 + flash * 0.5);
          ctx.drawImage(glowSprites[p.spriteIdx], p.x - s / 2, p.y - s / 2, s, s);
        }

        // 2. Ground reflections
        for (let i = 0; i < reflections.length; i++) {
          const r = reflections[i];
          const ignite = Math.min(1, Math.max(0, (elapsed - r.revealAt) / 1.1));
          if (ignite <= 0) continue;
          const pulse = 0.62 + 0.38 * Math.sin(elapsed * r.speed + r.phase);
          ctx.globalAlpha = ignite * pulse * 0.20;
          ctx.drawImage(glowSprites[2], r.x - r.w / 2, r.y - r.h / 2, r.w, r.h);
        }

        // 3. Traveling sparkling stars & subtle golden glitter
        const fxAlpha = Math.min(1, Math.max(0, (elapsed - 1.6) / 1.8));
        if (fxAlpha > 0 && !reducedMotion) {
          for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            const progress = ((elapsed * st.speed + st.offset) % 1 + 1) % 1;
            const x = (st.dir > 0 ? progress : 1 - progress) * (width + 80) - 40;
            const y = st.laneY + Math.sin(progress * Math.PI * st.freq) * st.amp;
            const edgeFade = Math.sin(progress * Math.PI);
            ctx.globalAlpha = fxAlpha * edgeFade * 0.78;
            ctx.drawImage(starSprite, x - st.size / 2, y - st.size / 2, st.size, st.size);
          }

          for (let i = 0; i < glitters.length; i++) {
            const g = glitters[i];
            const gx = ((g.x + g.vx * elapsed) % width + width) % width;
            const gy = ((g.y + g.vy * elapsed) % height + height) % height;
            const twinkle = Math.max(0, Math.sin(elapsed * g.speed + g.phase));
            ctx.globalAlpha = fxAlpha * twinkle * 0.58;
            ctx.drawImage(glowSprites[0], gx - g.size / 2, gy - g.size / 2, g.size, g.size);
          }
        }

        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    resize();
    rafId = requestAnimationFrame(draw);
    window.addEventListener('resize', resize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="hero-lights-canvas" aria-hidden="true" />;
}
