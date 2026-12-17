// All three sculptures share the same point IDs so a tab change moves the
// existing particles, even if a second change interrupts the first one.
const { sin, cos, PI, abs, sqrt } = Math;
const tau = 2 * PI;
type Point = [number, number, number];

function hourglass(u: number, v: number, w: number): Point {
  const y = u < .2 ? (u < .1 ? -1 : 1) * (110 + 5 * w) : (v * 2 - 1) * 110;
  const r = Math.hypot(6, y * .86);
  const a = tau * w + y * .012;
  return [r * cos(a), y, r * sin(a)];
}

function cap(u: number, v: number, w: number): Point {
  // Square board turned 45 degrees, a curved skullcap and a hanging tassel.
  if (u < .58) {
    const x = u < .2 ? (u < .1 ? -1 : 1) : 2 * v - 1;
    const z = u >= .2 && u < .4 ? (u < .3 ? -1 : 1) : 2 * w - 1;
    return [74 * (x + z), -46 + 5 * (u % .1) * 10, 74 * (x - z)];
  }
  if (u < .9) {
    const a = tau * w, r = 76 - 6 * v;
    return [r * cos(a), -39 + v * (110 - 20 * Math.abs(cos(a))), r * sin(a)];
  }
  const r = v > .68 ? 3 + (v - .68) * 22 : 1.6;
  return [128 + r * cos(w * tau), v * 142 - 42, 14 + r * sin(w * tau)];
}

function medal(u: number, v: number, w: number): Point {
  if (u < .23) {
    const side = u < .115 ? -1 : 1;
    return [side * (25 + v * 39 + 51 * (w - .5)), 18 + 110 * v - 21 * Math.abs(w * 2 - 1), -15];
  }
  if (u < .7) {
    const r = u < .35 ? 96 : u < .45 ? 78 : 84 + 9 * w;
    return [r * cos(v * tau), r * sin(v * tau) - 34, 12 * w];
  }
  // Connect alternate outer and inner points of a star, lifting its center.
  const n = Math.floor(w * 10), a = n * PI / 5 - PI / 2, b = a + PI / 5;
  const r = n % 2 ? 28 : 64, t = u < .8 ? 1 : sqrt((u - .8) * 5);
  return [t * (r * cos(a) * (1-v) + (92-r) * cos(b) * v),
    t * (r * sin(a) * (1-v) + (92-r) * sin(b) * v) - 34, 10 + 33 * (1-t)];
}

function sample() {
  return Array.from({ length: 5400 }, (_, i) => {
    const u = i / 5400, v = (i * .754877666) % 1, w = (i * .569840291) % 1;
    return { poses: [hourglass(u,v,w), cap(u,v,w), medal(u,v,w)], phase: tau * v, size: .8 + w };
  });
}

let cloud: ReturnType<typeof sample> | undefined;

export function sculpture(ctx: CanvasRenderingContext2D, time: number, light: boolean,
  pointer: number, weights: number[]) {
  cloud ??= sample();
  const [work, study, award] = weights;
  const scatter = 1 - work ** 2 - study ** 2 - award ** 2;
  const yaw = pointer * .48 + .13 * sin(time * .7);
  const tilt = .27 * work + .42 * study + .05 * sin(time);
  const sy = sin(yaw), cy = cos(yaw), st = sin(tilt), ct = cos(tilt);
  ctx.translate(180, 169 + 4 * sin(time * 1.25));
  ctx.rotate(-.08 * study + .06 * sin(time * .56) + pointer * .08);
  ctx.globalCompositeOperation = light ? "source-over" : "lighter";
  const ink = ctx.createLinearGradient(-111, -44, 111, 45);
  ink.addColorStop(0, light ? "#00799d" : "#4ceaff");
  ink.addColorStop(.48, light ? "#114fd0" : "#498eff");
  ink.addColorStop(1, light ? "#7138c9" : "#bc77ff");
  ctx.fillStyle = ctx.strokeStyle = ink;

  // Two light trails in tilted orbits. The head of each trail brightens
  // as it passes in front of the sculpture.
  for (const side of [-1,1]) {
    ctx.save();
    ctx.rotate(side * (.36 + pointer * .2));
    const a = side * time * .8 + side * 1.5;
    ctx.globalAlpha = .18;
    ctx.lineWidth = .75;
    ctx.beginPath();
    ctx.ellipse(0, 0, 162, 38, 0, 0, tau);
    ctx.stroke();
    for (let i = 0; i < 72; i++) {
      const p = a - side * i * .009;
      ctx.globalAlpha = (1 - i / 72) * (.7 + .25 * sin(a));
      ctx.fillRect(162 * cos(p), 38 * sin(p), i ? 1.4 : 4, i ? 1.4 : 4);
    }
    ctx.restore();
  }
  for (const { poses: [h,c,m], phase, size } of cloud) {
    const x = work*h[0] + study*c[0] + award*m[0] + scatter * 105 * cos(phase + time * 4);
    const y = work*h[1] + study*c[1] + award*m[1] + scatter * 84 * sin(phase + time * 4);
    const z = work*h[2] + study*c[2] + award*m[2];
    const depth = z*cy - x*sy;
    const shimmer = .14 * sin(phase + time * 2) + .24 * Math.max(0, cos(y * .036 + time * 2.4)) ** 8;
    ctx.globalAlpha = Math.min(1, .5 + depth * .002 + shimmer);
    ctx.fillRect(x*cy + z*sy, y*ct + depth*st, size, size);
  }
  if (work > .01) {
    ctx.fillStyle = light ? "#005adf" : "#beedff";
    for (let i = 0; i < 430; i++) {
      const t = (i * .618034 + time * .4) % 1;
      const y = t * t * 216 - 108;
      const x = sin(i * 82.7 + time) * (3 + .46 * abs(y) * sin(i));
      ctx.globalAlpha = work * (1 - abs(y) / 135);
      ctx.fillRect(x, y, 1.8, 1.8);
    }
  }
}
