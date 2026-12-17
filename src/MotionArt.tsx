import { createContext, useContext, useEffect, useRef } from "react";
import { useInView } from "motion/react";
import coastlines from "./data/coastlines.json";
import { sculpture } from "./sculpture";
import { projectScenes } from "./projectArt";

export const MotionSettings = createContext({ paused: false, light: false });

const radians = Math.PI / 180;
const tau = Math.PI * 2;

// Natural Earth land intersections at 1.5° latitude intervals. Space dots
// farther apart in longitude near the poles to keep a uniform density.
const land = coastlines.flatMap(([latitude, ...edges]) => {
  const lat = latitude * radians;
  const step = 1.5 / Math.cos(lat);
  const row = [];
  for (let i = 0; i < edges.length; i += 2) {
    for (let lon = Math.ceil(edges[i] / step) * step; lon < edges[i + 1]; lon += step) {
      const angle = lon * radians;
      row.push([Math.cos(lat)*Math.sin(angle), Math.sin(lat), Math.cos(lat)*Math.cos(angle)]);
    }
  }
  return row;
});

type Paint = (ctx: CanvasRenderingContext2D, time: number, light: boolean, pointer: number) => void;

function gradient(ctx: CanvasRenderingContext2D, light: boolean, width: number, start = 0) {
  const colors = ctx.createLinearGradient(start, 0, start + width, 0);
  colors.addColorStop(0, light ? "#007397" : "#59edff");
  colors.addColorStop(.5, light ? "#2559d4" : "#719fff");
  colors.addColorStop(1, light ? "#7a36c5" : "#c48dff");
  return colors;
}

const globe: Paint = (ctx, time, light, pointer) => {
  const angle = (74 + Math.sin(time * .26) * 26 + pointer * 17) * radians;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const tilt = .24, north = Math.cos(tilt), lean = Math.sin(tilt);
  const radius = 142;
  const ink = gradient(ctx, light, 284, -142);
  ctx.translate(180, 169);
  const glow = ctx.createRadialGradient(0, 0, 30, 0, 0, 164);
  glow.addColorStop(0, "#617dff04");
  glow.addColorStop(.84, light ? "#5995ff22" : "#528aff35");
  glow.addColorStop(.85, "#609eff17");
  glow.addColorStop(1, "#609eff00");
  ctx.fillStyle = glow;
  ctx.fillRect(-165, -165, 330, 330);

  ctx.strokeStyle = ink;
  ctx.lineWidth = .8;
  ctx.globalAlpha = .48;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, tau);
  ctx.stroke();
  // Latitude rings at the same tilt as the land and the city marker.
  ctx.globalAlpha = .16;
  for (let lat = -60; lat <= 60; lat += 30) {
    const r = radius * Math.cos(lat * radians);
    ctx.beginPath();
    ctx.ellipse(0, -radius * north * Math.sin(lat * radians), r, r * lean, 0, 0, tau);
    ctx.stroke();
  }
  ctx.fillStyle = ink;
  ctx.globalAlpha = .92;
  ctx.beginPath();
  for (const [x, y, z] of land) {
    const depth = x*sin + z*cos;
    const facing = y*lean + depth*north;
    if (facing < 0) continue;
    const px = (x*cos - z*sin) * radius;
    const py = (depth*lean - y*north) * radius;
    ctx.moveTo(px + 1, py);
    ctx.arc(px, py, .45 + .82*facing, 0, tau);
  }
  ctx.fill();

  // Chennai, India
  const lon = 80.27*radians - angle, lat = 13.08*radians;
  const cx = radius*Math.sin(lon)*Math.cos(lat);
  const cy = radius*(Math.cos(lon)*Math.cos(lat)*lean - Math.sin(lat)*north);
  ctx.strokeStyle = ctx.fillStyle = light ? "#002ea5" : "#87faff";
  ctx.lineWidth = 1.5;
  for (const shift of [0,.5]) {
    const pulse = (time*.42 + shift) % 1;
    ctx.globalAlpha = (1-pulse)**2;
    ctx.beginPath();
    ctx.arc(cx, cy, 5 + 29*pulse, 0, tau);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, tau);
  ctx.fill();
};

const wave: Paint = (ctx, time, light, pointer) => {
  const color = gradient(ctx, light, 440);
  ctx.strokeStyle = color;
  for (let i = 0; i < 26; i++) {
    const phase = i*.11 + time*.82;
    ctx.lineWidth = i % 7 === 0 ? 1.4 : .7;
    ctx.globalAlpha = .35 + .24*Math.cos(i*.46 + time);
    ctx.beginPath();
    for (let x = 0; x <= 440; x += 2) {
      const u = x/440;
      const envelope = Math.sin(Math.PI*u) * (42 + 13*Math.cos(time + pointer*2));
      const y = 72 + envelope*(Math.sin(10*u + phase + pointer)*.76 + Math.sin(16*u - phase*.7)*.36);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
};

const artwork = {
  ...projectScenes,
  globe: { width: 360, height: 338, paint: globe },
  sculpture: { width: 360, height: 338, paint: sculpture },
  wave: { width: 440, height: 144, paint: wave },
};

// Use one clock per visible illustration. Pausing preserves the current pose.
export function MotionArt({ kind, shape = 0 }: { kind: keyof typeof artwork; shape?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const visible = useInView(ref);
  const { paused, light } = useContext(MotionSettings);
  const state = useRef({ time: 0, pointer: 0, weights: [0,1,2].map(i => Number(i === shape)) });
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !visible) return;
    const { width, height, paint } = artwork[kind];
    const clock = state.current;
    const from = clock.weights.slice();
    const start = clock.time;
    let target = 0, frame = 0, last = 0;
    const move = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      target = (e.clientX - rect.left) / rect.width * 2 - 1;
    }
    function leave() { target = 0; }
    const tick = (now: number) => {
      if (!paused) frame = requestAnimationFrame(tick);
      if (now - last < 32 && last) return;
      const dt = paused ? 0 : Math.min(.06,(now-last)/1000);
      last = now;
      clock.time += dt;
      clock.pointer += (target - clock.pointer) * (1-Math.exp(-5*dt));
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      const t = paused ? 1 : Math.min(1, (clock.time - start) / .72);
      const mix = t * t * (3 - 2 * t);
      for (let i = 0; i < from.length; i++) {
        clock.weights[i] = from[i] * (1 - mix) + Number(i === shape) * mix;
      }
      paint(ctx, clock.time, light, clock.pointer, clock.weights);
      ctx.restore();
    }
    const resize = () => {
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
      last = 0;
      cancelAnimationFrame(frame);
      tick(performance.now());
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [visible, paused, light, kind, shape]);
  return <canvas ref={ref} className={kind} aria-hidden="true" />;
}
