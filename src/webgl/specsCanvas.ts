// Interactive 3D Rotating Couture Atelier Dressmaker Form Wireframe
export function initSpecsCanvas(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = 0;
  const targetSpeed = 0.007;
  let hoverBoost = 0;
  let rafId = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onEnter = () => {
    hoverBoost = 0.015;
  };
  const onLeave = () => {
    hoverBoost = 0;
  };

  const parent = canvas.parentElement;
  parent?.addEventListener('pointerenter', onEnter);
  parent?.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', resize, { passive: true });
  resize();

  // Tailored dressmaker bust & draped skirt silhouette rings
  const rings = [
    { y: -0.92, rx: 0.56, rz: 0.34 },
    { y: -0.62, rx: 0.48, rz: 0.30 },
    { y: -0.25, rx: 0.38, rz: 0.24 },
    { y: 0.05, rx: 0.27, rz: 0.19 }, // waist
    { y: 0.28, rx: 0.36, rz: 0.24 },
    { y: 0.48, rx: 0.42, rz: 0.28 }, // bust
    { y: 0.68, rx: 0.39, rz: 0.23 }, // shoulders
    { y: 0.80, rx: 0.16, rz: 0.14 }, // collar
    { y: 0.94, rx: 0.14, rz: 0.13 },
  ];

  const draw = () => {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const strokeNavy = 'rgba(27, 38, 59, 0.20)';
    const strokeGold = 'rgba(176, 141, 87, 0.65)';
    const strokeLavender = 'rgba(200, 182, 226, 0.55)';

    const cx = w * 0.72;
    const cy = h * 0.5;
    const scaleY = Math.min(w, h) * 0.42;
    const scaleX = scaleY * 0.92;

    if (!prefersReduced) {
      angle += targetSpeed + hoverBoost;
    }

    ctx.lineWidth = Math.max(1.1, w / 460);
    for (let i = 0; i < rings.length; i++) {
      const { y, rx, rz } = rings[i];
      ctx.beginPath();
      ctx.strokeStyle = i === 3 || i === 6 ? strokeGold : strokeNavy;
      const radX = rx * scaleX;
      const radY = rz * scaleX * 0.24;
      const py = cy - y * scaleY;
      ctx.ellipse(cx, py, radX, radY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const meridians = 12;
    for (let m = 0; m < meridians; m++) {
      const theta = angle + (m * Math.PI * 2) / meridians;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      ctx.beginPath();
      ctx.strokeStyle = m % 4 === 0 ? strokeGold : m % 2 === 0 ? strokeLavender : strokeNavy;
      for (let i = 0; i < rings.length; i++) {
        const { y, rx, rz } = rings[i];
        const px = cx + cosT * rx * scaleX;
        const py = cy - y * scaleY + sinT * rz * scaleX * 0.24;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(draw);
    }
  };

  rafId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(rafId);
    parent?.removeEventListener('pointerenter', onEnter);
    parent?.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', resize);
  };
}
