import { useContext, useEffect, useRef } from "react";
import { useInView } from "motion/react";
import { Euler, Matrix4, Vector3 } from "three";
import { MotionSettings } from "./MotionArt";

const tau = Math.PI * 2;
const { sin, cos, max, min } = Math;
const clamp = (n: number, limit: number) => max(-limit, min(limit, n));

// Sample folded hemispheres, temporal lobes, cerebellum and stem in the
// same coordinate system. Looking along -Z gives the lateral view.
function createBrain() {
  const points: { position: Vector3; shade: number; size: number }[] = [];
  const neurons: Vector3[] = [];
  function lobe(center: Vector3, radius: Vector3, count: number, tilt: number, ridges = false) {
    for (let i = 0; i < count; i++) {
      // Fibonacci sphere with a little jitter to soften the sampling grid.
      const v = (i + .5) / count * 2 - 1;
      const angle = i * 2.399963 + .012 * sin(i * 23);
      const r = Math.sqrt(1 - v*v);
      const p = new Vector3(r*cos(angle), v, r*sin(angle)).multiply(radius);
      const x = p.x, y = p.y, z = p.z;
      const u = 5*x + 1.25*sin(5*y + 3*z) + .65*sin(6*z - 3*x);
      const w = 5*y + 1.36*sin(4*x - 3*z) + .61*cos(7*x + 2*y);
      const groove = ridges ? sin(53*y + 6*x + 3*z) :
        sin(2*u + z) + sin(2*w - u + 3*z) + .72*cos(1.4*u + w + 6*z);
      const crest = 1 - Math.exp(-groove*groove * (ridges ? 3 : 1.65));
      p.multiplyScalar(1 + (crest - .65) * (ridges ? .037 : .083));
      if (radius.x > 1) {
        // Fuller forehead and a softer slope at the occipital pole.
        p.y += .1*cos(2.1*x) - .08*x;
        if (y < 0) p.y *= .72 + .18*sin(4*x);
      }
      p.set(p.x*cos(tilt) - p.y*sin(tilt), p.x*sin(tilt) + p.y*cos(tilt), p.z);
      p.add(center);
      points.push({ position: p, shade: .11 + crest*.69 + .2*sin(i*34.6), size: .72 + .48*cos(i*11.4) });
      if (i % 119 === 0) neurons.push(p.clone().multiplyScalar(1.06));
    }
  }
  for (const side of [-1, 1]) {
    lobe(new Vector3(0,.14,side*.395), new Vector3(1.2,.69,.43), 9300, -.08);
    lobe(new Vector3(.03,-.236,side*.435), new Vector3(.59,.31,.355), 3200, .09);
    lobe(new Vector3(.59,-.475,side*.225), new Vector3(.415,.27,.315), 2100, .21, true);
  }
  lobe(new Vector3(.23,-.625,0), new Vector3(.118,.409,.14), 950, .26, true);
  const links: [Vector3, Vector3][] = [];
  for (const [i,a] of neurons.entries()) {
    for (const b of neurons.slice(0,i)) if (a.distanceToSquared(b) < .093) links.push([a,b]);
  }
  return { points, links };
}

const sites = [
  [-.79,.28,.65], [-.22,.65,.61], [.58,.4,.66], [.83,-.13,.57],
  [-.21,-.26,.74], [.21,.14,.85], [.39,-.49,.45],
].map(coords => new Vector3(...coords));
const layouts: Record<number,number[]> = { 3: [0,2,4], 5: [0,1,2,3,4] };

type Props = { names: string[]; active: number; select: (index: number) => void };

export default function SkillBrain({ names, active, select }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref);
  const { paused, light } = useContext(MotionSettings);
  const geometry = useRef<ReturnType<typeof createBrain> | null>(null);
  const view = useRef({ spin: 0, tilt: 0, time: 0 });
  const chosen = useRef(active);
  const refresh = useRef<(() => void) | null>(null);
  useEffect(() => {
    chosen.current = active;
    refresh.current?.();
  }, [active]);
  useEffect(() => {
    const box = ref.current;
    const canvas = box?.querySelector("canvas");
    const context = canvas?.getContext("2d");
    if (!visible || !box || !canvas || !context) return;
    const ctx = context;
    const markers = Array.from(box.querySelectorAll("button"));
    const anchors = (layouts[names.length] ?? names.map((_,i) => i)).map(i => sites[i]);
    const { points, links } = geometry.current ??= createBrain();
    const state = view.current;
    const rotation = new Matrix4();
    const angles = new Euler();
    const projected = new Vector3();
    const position = (point: Vector3) => projected.copy(point).applyMatrix4(rotation);
    const colors = light ? ["#007599","#094ed7","#6537c8"] : ["#4aeaff","#678eff","#bd88ff"];
    const ink = ctx.createLinearGradient(-170, -54, 160, 85);
    colors.forEach((c,i) => ink.addColorStop(i*.5,c));
    let target = state.spin, tilt = state.tilt, frame = 0, last = 0;
    // Cache the dense point cloud while only the signals are travelling.
    const surface = document.createElement("canvas");
    const surfaceCtx = surface.getContext("2d")!;
    let cached = "";

    function renderSurface(sx: number, sy: number) {
      const key = [state.spin.toFixed(3),state.tilt.toFixed(3),chosen.current].join("/");
      if (key === cached) return;
      cached = key;
      surfaceCtx.setTransform(surface.width/440,0,0,surface.height/344,0,0);
      surfaceCtx.clearRect(0,0,440,344);
      surfaceCtx.translate(220,163);
      surfaceCtx.fillStyle = ink;
      for (const dot of points) {
        const {x,y,z} = position(dot.position);
        if (z < -.06) continue;
        const nearby = max(0, 1 - ((sx-x)**2 + (sy-y)**2)*3.5);
        const size = dot.size + .28*z + nearby*.37;
        surfaceCtx.globalAlpha = min(1, max(0, dot.shade) * (.36 + .84*z) + nearby * .27);
        surfaceCtx.fillRect(x*155, -y*155, size, size);
      }
    }

    function draw(now: number) {
      if (!paused) frame = requestAnimationFrame(draw);
      if (last && now-last < 32) return;
      const dt = last ? min(.07,(now-last)/1000) : 0;
      last = now;
      state.time += dt;
      const follow = paused ? 1 : 1 - Math.exp(-9*dt);
      state.spin += (target-state.spin)*follow;
      state.tilt += (tilt-state.tilt)*follow;
      rotation.makeRotationFromEuler(angles.set(state.tilt + .14, state.spin - .08, 0, "YXZ"));
      const source = anchors[chosen.current] ?? anchors[0];
      const { x: sx, y: sy } = position(source);
      const t = state.time;
      ctx.clearRect(0,0,440,344);
      ctx.save();
      ctx.translate(220,163);
      const lightX = sx*155, lightY = -sy*155;
      const glow = ctx.createRadialGradient(lightX,lightY,0,lightX,lightY,115);
      glow.addColorStop(0, light ? "#3f72ee38" : "#419efe70");
      glow.addColorStop(1,"#545aff00");
      ctx.fillStyle = glow;
      ctx.fillRect(-220,-163,440,344);
      renderSurface(sx,sy);
      ctx.drawImage(surface,-220,-163,440,344);
      ctx.fillStyle = ctx.strokeStyle = ink;
      ctx.lineWidth = .78;
      for (let i = 0; i < links.length; i++) {
        const [a,b] = links[i];
        const {x,y,z} = position(a);
        if (z < .21) continue;
        const end = position(b);
        ctx.globalAlpha = .12 + .26*z;
        ctx.beginPath();
        ctx.moveTo(x*155,-y*155);
        ctx.lineTo(end.x*155,-end.y*155);
        ctx.stroke();
        ctx.globalAlpha = .76;
        ctx.fillRect(x*155-1.3,-y*155-1.3,2.6,2.6);
        if (i%5 === 0) {
          const u = (t*.54 + i*.53)%1;
          ctx.fillRect((x+(end.x-x)*u)*155,-(y+(end.y-y)*u)*155,2,2);
        }
      }
      anchors.forEach((point,i) => {
        const { x,y } = position(point);
        const px = x*155, py = -y*155;
        markers[i].style.left = (220+px)/4.4 + "%";
        markers[i].style.top = (163+py)/3.44 + "%";
        if (point === source) return;
        const cx = (px+lightX)*.5, cy = min(py,lightY)-45;
        ctx.globalAlpha = .65;
        ctx.beginPath();
        ctx.moveTo(lightX,lightY);
        ctx.quadraticCurveTo(cx,cy,px,py);
        ctx.stroke();
        const u = (t*.42 + i*.32)%1, v = 1-u;
        ctx.beginPath();
        ctx.arc(v*v*lightX+2*v*u*cx+u*u*px,v*v*lightY+2*v*u*cy+u*u*py,2,0,tau);
        ctx.fill();
      });
      ctx.restore();
    }
    const repaint = () => {
      cancelAnimationFrame(frame);
      last = 0;
      draw(performance.now());
    };
    refresh.current = repaint;
    const resize = new ResizeObserver(() => {
      if (!box.clientWidth || !box.clientHeight) return;
      const ratio = min(2,devicePixelRatio);
      surface.width = canvas.width = Math.round(box.clientWidth * ratio);
      surface.height = canvas.height = Math.round(box.clientHeight * ratio);
      cached = "";
      ctx.setTransform(canvas.width / 440,0,0,canvas.height / 344,0,0);
      repaint();
    });
    resize.observe(box);
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let drag: { id: number; x: number; angle: number } | null = null;
    canvas.addEventListener("pointerdown", e => {
      if (!e.isPrimary || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, angle: state.spin };
    }, options);
    canvas.addEventListener("lostpointercapture", () => { drag = null; }, options);
    canvas.addEventListener("pointermove", e => {
      if (drag && drag.id === e.pointerId) {
        target = clamp(drag.angle + (e.clientX - drag.x)/box.clientWidth * 2.2, .64);
        if (paused) repaint();
      } else if (!paused && e.pointerType === "mouse") {
        const bounds = box.getBoundingClientRect();
        target = (e.clientX-bounds.left)/bounds.width * .48 - .24;
        tilt = (e.clientY-bounds.top)/bounds.height * .32 - .16;
      }
    }, options);
    return () => {
      refresh.current = null;
      resize.disconnect();
      controller.abort();
      cancelAnimationFrame(frame);
    };
  }, [visible, light, paused, names.length]);

  return <div className="brain" ref={ref} role="group" aria-label="Interactive 3D skill map">
    <canvas aria-hidden="true" />
    {names.map((name, i) => <button type="button" key={name} title={name} aria-label={name}
      aria-pressed={active === i} onClick={() => select(i)} />)}
  </div>;
}
