import { useEffect, useRef } from 'react';

// Palette: warm white, golden, sky blue, soft pink
const PALETTE = [
  [255, 243, 214], // warm white
  [255, 198, 88],  // golden
  [125, 183, 255], // blue
  [255, 142, 182]  // soft pink
];

function lerpColor(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t)
  ];
}

function samplePalette(phase) {
  const n = PALETTE.length;
  const wrapped = ((phase % n) + n) % n;
  const idx = Math.floor(wrapped);
  const next = (idx + 1) % n;
  return lerpColor(PALETTE[idx], PALETTE[next], wrapped - idx);
}

// Deterministic pseudo-random generator for stable, balanced light layout
function makeRng(seed = 303) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildScene(w, h) {
  const rand = makeRng(2026);
  const lights = [];

  // 1. Background warm-white fairy light canopy (sparse enough to never overcrowd)
  const fairyCount = Math.min(240, Math.max(110, Math.floor((w * h) / 7500)));
  for (let i = 0; i < fairyCount; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.72;
    const depth = 0.35 + rand() * 0.65;
    lights.push({
      kind: 'fairy',
      x,
      y,
      r: (0.75 + rand() * 1.6) * (0.7 + depth * 0.5),
      glow: (6 + rand() * 14) * depth,
      revealAt: 0.1 + rand() * 2.6,
      twinkleSpeed: 0.7 + rand() * 1.4,
      twinkleOffset: rand() * Math.PI * 2,
      colorShift: rand() * 0.5,
      depth
    });
  }

  // 2. Graceful wedding canopy catenary arcs across top & stage frame
  const strands = [
    { yBase: h * 0.04, sag: h * 0.13, count: 44, delay: 0.25 },
    { yBase: h * 0.08, sag: h * 0.18, count: 38, delay: 0.75 },
    { yBase: h * 0.14, sag: h * 0.14, count: 30, delay: 1.25 }
  ];

  strands.forEach((strand, sIdx) => {
    for (let i = 0; i <= strand.count; i++) {
      const u = i / strand.count;
      const x = w * (-0.02 + u * 1.04);
      const arch = Math.sin(u * Math.PI * (sIdx === 1 ? 2 : 1));
      const y = strand.yBase + Math.abs(arch) * strand.sag;
      lights.push({
        kind: 'pixel',
        x,
        y,
        u,
        r: 1.9 + (sIdx === 0 ? 0.5 : 0),
        glow: 18 + (1 - sIdx * 0.2) * 8,
        revealAt: strand.delay + u * 1.8,
        twinkleSpeed: 1.1 + rand() * 0.7,
        twinkleOffset: u * 6 + sIdx,
        colorShift: u * 2.2 + sIdx * 0.45,
        depth: 1
      });
    }
  });

  // 3. Soft ground / stage reflections at the bottom edge
  const reflCount = 32;
  for (let i = 0; i < reflCount; i++) {
    const u = i / (reflCount - 1);
    lights.push({
      kind: 'reflection',
      x: w * (0.05 + u * 0.9 + (rand() - 0.5) * 0.03),
      y: h * (0.86 + rand() * 0.11),
      u,
      rx: 18 + rand() * 28,
      ry: 3 + rand() * 4,
      revealAt: 1.4 + rand() * 1.6,
      twinkleSpeed: 0.6 + rand() * 0.6,
      twinkleOffset: u * 5,
      colorShift: u * 2.4
    });
  }

  return lights;
}

export default function HeroLightsCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let lights = [];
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
      lights = buildScene(width, height);
    };

    const draw = (now) => {
      const elapsed = reducedMotion ? 10 : (now - start) / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < lights.length; i++) {
        const p = lights[i];
        const ignite = Math.min(1, Math.max(0, (elapsed - p.revealAt) / 0.9));
        if (ignite <= 0) continue;

        const pulse = 0.62 + 0.38 * Math.sin(elapsed * p.twinkleSpeed + p.twinkleOffset);
        const alpha = ignite * pulse;

        if (p.kind === 'fairy') {
          // Mostly warm white / soft gold with subtle bokeh
          const c = samplePalette(0.25 + p.colorShift + Math.sin(elapsed * 0.18 + p.twinkleOffset) * 0.25);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.glow);
          grad.addColorStop(0, `rgba(255, 250, 238, ${(alpha * 0.85).toFixed(3)})`);
          grad.addColorStop(0.28, `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(alpha * 0.34).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.glow, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'pixel') {
          // Flowing wave across warm white -> golden -> blue -> soft pink
          const wavePhase = p.colorShift - elapsed * 0.36;
          const c = samplePalette(wavePhase);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.glow);
          grad.addColorStop(0, `rgba(255, 252, 245, ${(alpha * 0.95).toFixed(3)})`);
          grad.addColorStop(0.22, `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${c[0]}, ${c[1]}, ${c[2]}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.glow, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft reflections on dark ground
          const wavePhase = p.colorShift - elapsed * 0.32;
          const c = samplePalette(wavePhase);
          ctx.fillStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(alpha * 0.085).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalCompositeOperation = 'source-over';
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
