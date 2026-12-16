import { useContext, useEffect, useRef } from "react";
import { MotionSettings } from "./MotionArt";

// A single layer behind the page. The links near the pointer reach farther
// than the quiet background mesh, so moving over empty space connects it.
export function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { paused, light } = useContext(MotionSettings);
  const time = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let width = 0, height = 0, frame = 0, last = 0;
    let x = -500, y = -500, focus = 0, inside = false;
    const move = (e: PointerEvent) => {
      inside = true;
      x = e.clientX;
      y = e.clientY;
    };
    const leave = () => { inside = false; };
    const particles = Array.from({ length: 170 }, (_, i) => ({
      u: (i * .7548777) % 1, v: (i * .5698403) % 1,
      phase: i * 29.13, x: 0, y: 0, energy: 0,
    }));
    const draw = (now: number) => {
      if (!paused) frame = requestAnimationFrame(draw);
      if (last && now - last < 40) return;
      const dt = last ? Math.min(.08, (now - last) / 1000) : 0;
      last = now;
      const t = time.current += dt;
      focus += ((inside ? 1 : 0) - focus) * (1 - Math.exp(-dt * 7));
      const count = Math.min(particles.length, Math.ceil(width * height / 8700));
      const radius = width < 600 ? 100 : 146;
      ctx.clearRect(0, 0, width, height);
      const colors = ctx.createLinearGradient(0, height * .65, width, 0);
      colors.addColorStop(0, light ? "#005eac" : "#54defd");
      colors.addColorStop(.55, light ? "#1646b7" : "#709eff");
      colors.addColorStop(1, light ? "#6126bb" : "#b282ff");
      ctx.strokeStyle = ctx.fillStyle = colors;
      ctx.lineWidth = .85;
      for (let i = 0; i < count; i++) {
        const a = particles[i];
        a.x = a.u * width + 38 * Math.sin(t * .13 + a.phase);
        a.y = a.v * height + 44 * Math.cos(t * .1 - a.phase * .6);
        const dx = x - a.x, dy = y - a.y;
        a.energy = focus * Math.max(0, 1 - (dx*dx + dy*dy) / 52000);
        a.x += dx * a.energy * .17;
        a.y += dy * a.energy * .17;
        ctx.globalAlpha = .28 + .11 * Math.sin(t + i) + a.energy * .54;
        ctx.beginPath();
        ctx.arc(a.x, a.y, .8 + (i % 4) * .24 + a.energy, 0, Math.PI*2);
        ctx.fill();
        for (let j = 0; j < i; j++) {
          const b = particles[j];
          const strength = (a.energy + b.energy) * .5;
          const range = radius * (1 + .6 * strength);
          const d2 = (a.x-b.x)**2 + (a.y-b.y)**2;
          if (d2 >= range * range) continue;
          ctx.globalAlpha = (.17 + .35 * strength) * (1 - d2/(range*range));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    };
    const resize = () => {
      const dpr = Math.min(1.5, devicePixelRatio);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      last = 0;
      cancelAnimationFrame(frame);
      draw(performance.now());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const controller = new AbortController();
    if (!paused) {
      const options = { signal: controller.signal };
      window.addEventListener("pointermove", move, options);
      document.addEventListener("pointerleave", leave, options);
      document.addEventListener("pointercancel", leave, options);
      window.addEventListener("blur", leave, options);
      window.addEventListener("pointerup", e => { if (e.pointerType === "touch") leave(); }, options);
    }
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [paused, light]);
  return <canvas ref={ref} className="particle-field" aria-hidden="true" />;
}
