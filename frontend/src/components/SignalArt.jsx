import { useEffect, useRef } from 'react';

// An abstract wireframe torus. Redraw only on resize; it carries no assessment data.
export function SignalArt() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const paint = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * ratio; canvas.height = h * ratio;
      const ctx = canvas.getContext('2d');
      ctx.scale(ratio, ratio);
      const scale = Math.min(w / 3.5, h / 2.65);
      for (let i = 0; i < 105; i++) {
        const u = i * Math.PI * 2 / 105;
        ctx.beginPath();
        for (let j = 0; j <= 72; j++) {
          const v = j * Math.PI / 36, r = 1 + 0.39 * Math.cos(v);
          const x = r * Math.cos(u), y = r * Math.sin(u), z = 0.39 * Math.sin(v);
          const py = y * 0.48 + z * 0.88;
          const px = x * 0.91 + py * 0.42;
          const pointY = py * 0.91 - x * 0.42;
          const cx = w * 0.51 + px * scale, cy = h * 0.49 + pointY * scale;
          if (!j) ctx.moveTo(cx,cy); else ctx.lineTo(cx,cy);
        }
        const light = (1 + Math.cos(u - 0.7)) / 2;
        ctx.strokeStyle = 'hsla(' + (157 + 112 * light) + ', 93%, ' + (56 + 24 * light) + '%, .86)';
        ctx.lineWidth = 1.05; ctx.stroke();
      }
    };
    const observer = new ResizeObserver(paint);
    observer.observe(canvas); paint();
    return () => observer.disconnect();
  }, []);
  return <canvas ref={ref} className="signal-art" aria-hidden="true"/>;
}
