import { useContext, useEffect, useRef } from "react";
import { MotionSettings } from "./MotionArt";

// One continuous field behind every view. Each view has a different resting
// wave, with a crest that travels in the direction of navigation.
function ribbon(ctx: CanvasRenderingContext2D, width: number, height: number,
  time: number, scene: number, progress: number, direction: number, light: boolean) {
  const { sin, cos, min, max, exp, PI } = Math;
  const mobile = width < 750 || height < 500;
  const rows = mobile ? 22 : 42;
  const cols = min(210, Math.ceil(width / 7));
  const phase = time * .35 + scene * 1.4;
  const burst = sin(progress * PI) ** 2;
  const sweep = direction > 0 ? progress : 1 - progress;
  const home = max(0, 1 - scene);
  const center = .92 - home * (mobile ? .22 : .17);
  const amplitude = min(height, width * .98);
  const ink = ctx.createLinearGradient(0,0,width,0);
  ink.addColorStop(0, light ? "#0283af" : "#4ee1ff");
  ink.addColorStop(.42, light ? "#264cde" : "#457fff");
  ink.addColorStop(.76, light ? "#6f33d6" : "#905aff");
  ink.addColorStop(1, light ? "#8033bb" : "#cb91ff");
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.globalCompositeOperation = light ? "source-over" : "lighter";
  for (let i = 0; i <= cols; i++) {
    const u = i / cols;
    const x = u * width;
    const wave = exp(-((u - sweep) ** 2) * 7);
    const lift = burst * (.29 + .71 * wave);
    const edge = (2*u - 1) ** 2;
    const y = height * (center - .46 * lift) + amplitude * (
      .056 * sin(u * 7.3 + phase) + .04 * cos(u * 4.2 - phase * .6)
      - edge * .09 - home * .22 * u ** 4);
    const spread = amplitude * (.09 + .09 * edge + .32 * lift);
    // Keep the resting wave dim over the intro copy and the footer links.
    const shade = mobile ? .68 : 1 - home * .78 * exp(-((u - .21) ** 2) * 19);
    const glow = ((.18 + .32 * edge + home * .19) * shade + .46 * lift)
      * (1 - .52 * burst * (1 - edge)) * (light ? .6 : 1);
    const twist = u * 6.8 - time * .26 + scene;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows - .5;
      const offset = spread * (v * cos(twist) + .33 * sin(twist + v * 4.6));
      const size = .85 + (v + .5) * 1.18 + lift * .72;
      const fade = min(1, max(.15, (height - y - offset) / 120));
      ctx.globalAlpha = min(.9,glow * fade * (.55 + .4 * cos(v * 5)) * (.8 + .2*sin(i*.11 + j*.4 - time)));
      ctx.fillRect(x + v * 12, y + offset, size, size);
    }
  }
  ctx.restore();
}

export function ParticleField({ index }: { index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { paused, light } = useContext(MotionSettings);
  const time = useRef(0);
  const travel = useRef({ from: index, to: index, scene: index, start: -1000 });
  useEffect(() => {
    const motion = travel.current;
    if (motion.to === index) return;
    motion.from = motion.scene;
    motion.to = index;
    motion.start = paused ? -1000 : performance.now();
  }, [index, paused]);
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
      const motion = travel.current;
      const progress = paused ? 1 : Math.max(0, Math.min(1, (now - motion.start) / 900));
      const compact = width < 750 || height < 500;
      if (last && now - last < (progress === 1 ? (compact ? 49 : 40) : (compact ? 30 : 0))) return;
      const dt = last ? Math.min(.08, (now - last) / 1000) : 0;
      last = now;
      const t = time.current += dt;
      focus += ((inside ? 1 : 0) - focus) * (1 - Math.exp(-dt * 7));
      const count = Math.min(particles.length, Math.ceil(width * height / 8700));
      const radius = width < 600 ? 100 : 146;
      ctx.clearRect(0, 0, width, height);
      motion.scene = motion.from + (motion.to - motion.from) * progress**2 * (3 - 2 * progress);
      ribbon(ctx,width,height,t,motion.scene,progress,Math.sign(motion.to - motion.from),light);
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
        ctx.globalAlpha = .22 + .11 * Math.sin(t + i) + a.energy * .54;
        ctx.beginPath();
        ctx.arc(a.x, a.y, .8 + (i % 4) * .24 + a.energy, 0, Math.PI*2);
        ctx.fill();
        for (let j = 0; j < i; j++) {
          const b = particles[j];
          const strength = (a.energy + b.energy) * .5;
          const range = radius * (1 + .6 * strength);
          const d2 = (a.x-b.x)**2 + (a.y-b.y)**2;
          if (d2 >= range * range) continue;
          ctx.globalAlpha = (.055 + .29 * strength) * (1 - d2/(range*range));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(width < 750 || height < 500 ? 1.25 : 1.5, devicePixelRatio);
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
  }, [paused, light, paused ? index : null]);
  return <canvas ref={ref} className="particle-field" aria-hidden="true" />;
}
